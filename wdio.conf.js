import path from 'path';
import os from 'os';
import fs from 'fs';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

// Side-effect фильтр консоли
import './src/utils/consoleFilter.js';
import allure from '@wdio/allure-reporter';

// Локальные утилиты (уже ESM) — импортируем напрямую с расширениями .js
import {
  ensureCleanStateIfPreviousFailed,
  markTestResult,
  wasPreviousTestFailed,
} from './src/utils/testRecovery.js';
import { TraceEnhancer } from './src/utils/traceEnhancer.js';

// Новые утилиты (рефактор)
import { buildCapabilities, getReportedEnvVars } from './src/config-utils/runtimeEnv.js';
import { installSignalTraps, probeAppiumStatus } from './src/config-utils/diagnostics.js';
import { preSessionUninstallIfPresent } from './src/config-utils/uninstall.js';
import { ensureDirectories, writeEnvironmentProperties } from './src/config-utils/fsUtils.js';
import { buildEnvironmentProperties } from './src/config-utils/envProperties.js';
import { shouldRecordVideo, shouldAlwaysAttachVideo } from './src/config-utils/video.js';
import {
  createAppiumService,
  getAppPackage,
  getAppiumPort,
  getAppiumProbeHost,
} from './src/config-utils/appiumHelpers.js';
import { clearLogcatIfNeeded } from './src/config-utils/logcat.js';
import { createReporters } from './src/config-utils/reporters.js';

// __dirname эмуляция для ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// -----------------------------
// Параметры окружения и вспомогательные утилиты
// -----------------------------
const PATHS = {
  projectRoot: __dirname,
  allureResults: path.join(__dirname, 'allure-results'),
};
PATHS.attachments = path.join(PATHS.allureResults, 'attachments');
PATHS.videos = path.join(PATHS.allureResults, 'videos');
PATHS.environmentFile = path.join(PATHS.allureResults, 'environment.properties');
PATHS.appiumLogs = path.join(PATHS.allureResults, 'appium-logs');
const defaultAppiumHome = process.env.APPIUM_HOME || path.join(os.homedir(), '.appium-home');
PATHS.appiumHome = defaultAppiumHome;
process.env.APPIUM_HOME = PATHS.appiumHome;

// EARLY создание директорий для логов Appium и allure (сервис Appium стартует ДО onPrepare конфига)
try {
  if (!fs.existsSync(PATHS.allureResults)) fs.mkdirSync(PATHS.allureResults, { recursive: true });
  if (!fs.existsSync(PATHS.appiumLogs)) fs.mkdirSync(PATHS.appiumLogs, { recursive: true });
} catch (e) {
  // Не фейлим запуск — просто предупредим
  // (если директория не создалась, позже onPrepare попробует снова)
  console.warn('[early-dir][esm] Не удалось создать директории для логов:', e.message);
}

const ENV_FLAGS = {
  execTimeoutMs: Number(process.env.EXEC_TIMEOUT_MS || 8000),
  logcatMode: process.env.LOGCAT_MODE || 'per-test',
  recordVideo: process.env.RECORD_VIDEO || 'fail',
  probeAppium: process.env.APPIUM_PROBE === 'true',
  verboseCmds: process.env.VERBOSE_CMDS === 'true',
};

const isCI = !!process.env.CI || !!process.env.JENKINS_URL;
const { execTimeoutMs, logcatMode, recordVideo, probeAppium, verboseCmds } = ENV_FLAGS;

const { caps: generatedCaps, meta } = buildCapabilities({ execTimeout: execTimeoutMs });
const isRealDevice = meta?.isReal || false;  // Определяем реальное устройство или эмулятор

const reporterEnvVars = getReportedEnvVars({ ...meta, isCi: isCI });

// Appium теперь может быть внешним только если явно указано WDIO_APPIUM_SERVICE=true
const useExternalAppium = process.env.WDIO_APPIUM_SERVICE === 'true';
const resolvedAppiumPort = getAppiumPort();
const resolvedHostname = process.env.APPIUM_HOST || (isCI ? 'localhost' : 'localhost');
const probeHost = getAppiumProbeHost(resolvedHostname);
// Appium 3.x использует новый W3C стандарт без /wd/hub
const externalBasePath = '/';  // Изменено для Appium 3.x
const internalBasePath = '/';

const LOGCAT_TAIL_LINES = 200;

console.log(
  '[capabilities][esm]',
  JSON.stringify({ isReal: meta.isReal, reason: meta.deviceReason, udid: meta.udid }),
);

console.log(
  '[appium-mode][esm]', 
  JSON.stringify({ 
    useExternal: useExternalAppium, 
    host: resolvedHostname, 
    port: resolvedAppiumPort,
    path: useExternalAppium ? externalBasePath : internalBasePath,
    reason: useExternalAppium ? 'CI/External' : 'Local/Service'
  })
);

export const config = {
  specs: ['./tests/**/*.js'],
  exclude: [],
  maxInstances: 1,
  capabilities: [generatedCaps],
  
  // 🔧 УМЕНЬШЕНИЕ ЛОГОВ: 'warn' скрывает COMMAND/RESULT логи (было 'info')
  // Доступные уровни: trace | debug | info | warn | error | silent
  logLevel: process.env.LOG_LEVEL || 'warn',
  
  // 🔧 Настройки для уменьшения количества повторных попыток поиска элементов
  waitforTimeout: 7000,    // ОПТИМИЗИРОВАНО: 7 сек вместо 10 - глобальный таймаут для waitFor* методов
  waitforInterval: 300,    // ОПТИМИЗИРОВАНО: 300ms вместо 1000ms - быстрая проверка элементов
  
  framework: 'mocha',
  services: useExternalAppium ? [] : [
    [
      'appium',
      {
        command: process.cwd() + (process.platform === 'win32' ? '\\node_modules\\.bin\\appium.cmd' : '/node_modules/.bin/appium'),
        args: {
          relaxedSecurity: true,
          allowInsecure: ['chromedriver_autodownload'],
          basePath: '/',
          port: resolvedAppiumPort,
          useDrivers: 'uiautomator2',
          logLevel: 'info',  // 🔧 Изменено с 'debug' на 'info' для уменьшения логов
          logTimestamp: true,
          debugLogSpacing: true
        }
      }
    ]
  ],
  reporters: createReporters({
    outputDir: PATHS.allureResults,
    videosDir: PATHS.videos,
    verboseCmds,
    reporterEnvVars,
  }),
  mochaOpts: { ui: 'bdd', timeout: 600000, retries: 0 }, // Отключены retry для отладки
  connectionRetryTimeout: 600000, // 🔍 DEBUG: 10 минут для диагностики
  connectionRetryCount: 1, // 🔍 DEBUG: Только одна попытка для более быстрой диагностики
  hostname: resolvedHostname,
  port: resolvedAppiumPort,
  path: useExternalAppium ? externalBasePath : internalBasePath,
  onPrepare() {
    installSignalTraps(PATHS.allureResults);
    try {
      ensureDirectories(PATHS.allureResults, PATHS.attachments, PATHS.videos, PATHS.appiumHome, PATHS.appiumLogs);
      const environmentProps = buildEnvironmentProperties(reporterEnvVars);
      writeEnvironmentProperties(PATHS.environmentFile, environmentProps);
    } catch (error) {
      throw error;
    }
  },
  beforeSession(_config, capabilities) {
    try {
      console.log('[capabilities][esm]', JSON.stringify(capabilities, null, 2));
      allure.addAttachment(
        'Runtime Capabilities',
        JSON.stringify(capabilities, null, 2),
        'application/json',
      );
    } catch (error) {
      console.warn('[beforeSession][esm] Не удалось залогировать capabilities:', error);
    }
    return preSessionUninstallIfPresent(capabilities);
  },
  async before() {
    // Устанавливаем глобальную переменную для определения типа устройства
    global.isRealDevice = isRealDevice;
    
    if (!probeAppium) return;
    const appiumPort = resolvedAppiumPort;
    const appiumHost = probeHost;
    try {
      const status = await probeAppiumStatus(appiumHost, appiumPort);
      if (status) {
        console.log('[appium.status][esm]', JSON.stringify(status, null, 2));
        try {
          allure.addAttachment(
            'Appium Status',
            JSON.stringify(status, null, 2),
            'application/json',
          );
        } catch {}
      }
    } catch (error) {
      console.warn('[before][esm] probe status error:', error.message);
    }
  },
  async beforeTest() {
    try {
      const appPackage = getAppPackage();
      const targetUdid = generatedCaps['appium:udid'] || generatedCaps.udid;
      console.log('[recovery][beforeTest][esm] previousTestFailed=', wasPreviousTestFailed());
      await ensureCleanStateIfPreviousFailed(appPackage, targetUdid);
    } catch (error) {
      console.warn('[beforeTest][esm] ensureCleanStateIfPreviousFailed:', error.message);
    }

    clearLogcatIfNeeded(logcatMode, generatedCaps['appium:udid']);

    if (shouldRecordVideo(recordVideo, isRealDevice)) {
      try {
        await driver.startRecordingScreen();
      } catch (error) {
        console.warn('[beforeTest][esm] startRecordingScreen:', error);
      }
    }
  },
  async afterTest(test, _context, resultObj) {
    const error = resultObj?.error;
    const passed = typeof resultObj?.passed === 'boolean' ? resultObj.passed : !error;

    try {
      markTestResult(passed);
    } catch (err) {
      console.warn('[afterTest][esm] markTestResult:', err.message);
    }

    try {
      allure.addAttachment(
        'Raw afterTest payload (esm)',
        JSON.stringify(
          {
            title: test.title,
            fullName: test.fullName,
            passed,
            hasError: !!error,
            errorMessage: error?.message,
          },
          null,
          2,
        ),
        'application/json',
      );
    } catch {}

    console.log(
      `[afterTest][esm] test="${test.title}" passed=${passed} error=${error?.message || 'none'}`,
    );

    const recordVideoPlanned = shouldRecordVideo(recordVideo, isRealDevice);
    const alwaysVideo = shouldAlwaysAttachVideo(recordVideo);
    let videoBase64 = null;
    if (recordVideoPlanned) {
      try {
        videoBase64 = await driver.stopRecordingScreen();
      } catch (err) {
        console.warn('[afterTest][esm] stopRecordingScreen:', err);
      }
    }

    const failed = !!error;
    const attachOnPassScreenshot = process.env.SCREENSHOT_ON_PASS === 'true';
    const attachLogsOnPass = process.env.LOGS_ON_PASS === 'true';

    if (failed || attachOnPassScreenshot) {
      try {
        // Проверяем что сессия активна
        const sessionId = await browser.getSessionId();
        if (sessionId) {
          const screenshot = await browser.takeScreenshot();
          const buf = Buffer.from(screenshot, 'base64');
          console.log(`[afterTest] Оригинальный размер скриншота: ${(buf.length / 1024).toFixed(0)}KB`);
          
          // Сжимаем скриншот для удобного просмотра в Allure
          const compressed = await sharp(buf)
            .resize(480, null, {
              fit: 'inside',
              withoutEnlargement: true,
            })
            .jpeg({ quality: 75 })
            .toBuffer();
          
          console.log(`[afterTest] Сжатый размер: ${(compressed.length / 1024).toFixed(0)}KB`);
          allure.addAttachment('Скриншот', compressed, 'image/jpeg');
        } else {
          console.warn('[afterTest][esm] Сессия не активна, скриншот пропущен');
        }
      } catch (err) {
        if (err.message && (err.message.includes('session') || err.message.includes('terminated'))) {
          console.warn('[afterTest][esm] Сессия завершена, скриншот невозможен');
        } else {
          console.warn('[afterTest][esm] screenshot:', err.message);
        }
      }
    }

    if (failed) {
      try {
        allure.addAttachment(
          'Failure meta',
          `Тест упал: ${test.title}\nОшибка: ${error?.message}`,
          'text/plain',
        );
      } catch {}

      const enableEnhancedDebug = process.env.ENHANCED_DEBUG !== 'false';
      if (enableEnhancedDebug) {
        try {
          // Проверяем что сессия активна
          const sessionId = await browser.getSessionId();
          if (!sessionId) {
            console.warn('[afterTest][esm] Сессия не активна, debug info пропущен');
          } else {
            console.log('[afterTest][esm] Collecting debug info...');
            const debugInfo = await TraceEnhancer.collectFullDebugInfo(
              browser,
              test.title || 'Unknown Test',
              error || new Error('Unknown error'),
            );
            const debugReport = TraceEnhancer.formatDebugReport(debugInfo);
            allure.addAttachment('🔍 Debug Info', debugReport, 'text/plain');
            if (debugInfo.uiHierarchy) {
              allure.addAttachment('📱 UI Hierarchy (XML)', debugInfo.uiHierarchy, 'text/xml');
            }
            if (debugInfo.filteredLogs) {
              allure.addAttachment('📋 Filtered Logs', debugInfo.filteredLogs, 'text/plain');
            }
          }
        } catch (err) {
          if (err.message && (err.message.includes('session') || err.message.includes('terminated'))) {
            console.warn('[afterTest][esm] Сессия завершена, debug info невозможен');
          } else {
            console.warn('[afterTest][esm] debug info error:', err.message);
          }
        }
      }

      // Видео обрабатывается wdio-video-reporter, не нужно дублировать
      if (videoBase64) {
        console.log(`[afterTest][esm] Видео записано (${videoBase64.length} символов base64)`);
      }
    } else if (alwaysVideo && videoBase64) {
      // Видео обрабатывается wdio-video-reporter, не нужно дублировать
      console.log(`[afterTest][esm] Видео (passed) записано (${videoBase64.length} символов base64)`);
    }

    if (!failed && attachLogsOnPass) {
      try {
        const appPackage = getAppPackage();
        const targetDevice = generatedCaps['appium:udid'];
        let adbCommand = targetDevice
          ? `adb -s ${targetDevice} logcat -d -t ${LOGCAT_TAIL_LINES}`
          : `adb logcat -d -t ${LOGCAT_TAIL_LINES}`;
        try {
          const pidCommand = targetDevice
            ? `adb -s ${targetDevice} shell pidof ${appPackage}`
            : `adb shell pidof ${appPackage}`;
          const pidOut = execSync(pidCommand, { stdio: ['pipe', 'pipe', 'pipe'] })
            .toString()
            .trim();
          if (pidOut) {
            const pid = pidOut.split(/\s+/)[0];
            adbCommand = targetDevice
              ? `adb -s ${targetDevice} logcat -d --pid=${pid} -t ${LOGCAT_TAIL_LINES}`
              : `adb logcat -d --pid=${pid} -t ${LOGCAT_TAIL_LINES}`;
          }
        } catch {}
        const logcat = execSync(adbCommand, { stdio: ['pipe', 'pipe', 'ignore'] }).toString();
        allure.addAttachment('logcat (pass tail 200)', logcat, 'text/plain');
      } catch {}
    }
  },
  async afterSession() {
    if (process.env.KEEP_APP === 'true') {
      console.log('[afterSession][esm] KEEP_APP=true');
      return;
    }
    try {
      const appPackage = getAppPackage();
      if (browser.sessionId) {
        await browser.terminateApp(appPackage);
        if (process.env.FULL_RESET !== 'true') {
          await browser.removeApp(appPackage);
        }
      }
    } catch (error) {
      console.warn('[afterSession][esm] remove app:', error);
    }
  },
  async onComplete() {
    console.log('[onComplete][esm] Тесты завершены');
  },
};
