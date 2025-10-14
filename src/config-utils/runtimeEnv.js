import path from 'path';
import fs from 'fs';
import os from 'os';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedApkInfo = null;
export function getLatestApkInfo(rootDir = path.join(__dirname, '..', '..')) {
  if (process.env.APPIUM_APP) {
    const direct = process.env.APPIUM_APP;
    cachedApkInfo = { apkPath: direct, buildNumber: path.basename(direct).replace(/\.apk$/i, '') };
    return cachedApkInfo;
  }
  if (cachedApkInfo) return cachedApkInfo;
  const primaryDir = path.join(rootDir, 'apps');
  const altDir = path.join(rootDir, 'src', 'apps');
  let searchDirs = [primaryDir];
  if (!fs.existsSync(primaryDir) && fs.existsSync(altDir)) searchDirs = [altDir];
  else if (fs.existsSync(primaryDir) && fs.existsSync(altDir)) searchDirs = [primaryDir, altDir];
  const apkCandidates = [];
  for (const dir of searchDirs) {
    try {
      const files = fs.readdirSync(dir);
      for (const f of files) {
        if (/(build-|app-|release|debug).*\.apk$/i.test(f)) {
          const stat = fs.statSync(path.join(dir, f));
          apkCandidates.push({
            full: path.join(dir, f),
            time: stat.mtimeMs,
            num: Number(f.match(/(\d{4,}|\d+)/)?.[0] || 0),
          });
        }
      }
    } catch {}
  }
  if (!apkCandidates.length) {
    const fallback = path.join(primaryDir, 'my-app.apk');
    cachedApkInfo = { apkPath: fallback, buildNumber: 'N/A' };
    return cachedApkInfo;
  }
  apkCandidates.sort((a, b) => b.time - a.time || b.num - a.num);
  const chosen = apkCandidates[0];
  cachedApkInfo = {
    apkPath: chosen.full,
    buildNumber: path.basename(chosen.full).replace(/\.apk$/i, ''),
  };
  return cachedApkInfo;
}

export function resolvePlatformVersion(execTimeout = 5000) {
  if (process.env.PLATFORM_VERSION) return process.env.PLATFORM_VERSION;
  try {
    const value = execSync('adb shell getprop ro.build.version.release', {
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: execTimeout,
    })
      .toString()
      .trim();
    return value || 'auto';
  } catch {
    return 'auto';
  }
}

export function autoDetectRealDevice(execTimeout = 5000) {
  const explicit = process.env.REAL_DEVICE;
  const isCi = !!process.env.CI || !!process.env.JENKINS_URL;
  if (explicit) return { isReal: explicit === 'true', reason: 'explicit_env' };
  if (isCi) return { isReal: false, reason: 'ci_default' };
  try {
    const out = execSync('adb devices', { stdio: ['pipe', 'pipe', 'ignore'], timeout: execTimeout })
      .toString()
      .trim();
    const lines = out
      .split(/\r?\n/)
      .slice(1)
      .map(l => l.trim())
      .filter(Boolean);
    const deviceLines = lines.filter(l => /\bdevice$/.test(l));
    const physical = deviceLines.filter(l => !/^emulator-/.test(l));
    const emulators = deviceLines.filter(l => /^emulator-/.test(l));
    if (physical.length && !emulators.length)
      return { isReal: true, reason: 'only_physical_present' };
    if (physical.length && emulators.length)
      return { isReal: true, reason: 'both_present_pref_physical' };
    return { isReal: false, reason: 'no_physical' };
  } catch {
    return { isReal: false, reason: 'adb_error' };
  }
}

// Helper: safely parse integer environment variables with fallback
function readIntEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

// Attempt to detect the fully-qualified launchable activity for a given package
// Uses: adb shell cmd package resolve-activity --brief <package>
// Output example (line we care): com.fin.whiteswan/.MainActivity
function detectLaunchableActivity(appPackage, execTimeout = 5000) {
  if (!appPackage) return null;
  try {
    const cmd = `adb shell cmd package resolve-activity --brief ${appPackage} | tail -n 1`;
    const out = execSync(cmd, { stdio: ['pipe', 'pipe', 'ignore'], timeout: execTimeout })
      .toString()
      .trim();
    if (!out) return null;
    // Take last whitespace-delimited token (handles cases with extra logging)
    let token = out.split(/\s+/).pop();
    if (!token) return null;
    // Expect component form pkg/Activity or pkg/.Activity
    if (token.includes('/')) {
      const parts = token.split('/');
      if (parts.length === 2) {
        let activityPart = parts[1];
        if (activityPart.startsWith('.')) activityPart = appPackage + activityPart; // .MainActivity => pkg.MainActivity
        if (activityPart.startsWith(appPackage)) return activityPart;
        // If the resolved activity is somehow not fully qualified, prefix with package
        return `${appPackage}.${activityPart.replace(/^\./, '')}`;
      }
    }
    // If single token maybe already fully-qualified or begins with dot
    if (token.startsWith('.')) return appPackage + token;
    if (token.includes('.')) return token; // likely fully qualified
    return `${appPackage}.${token}`; // last fallback
  } catch {
    return null;
  }
}

export function getDeviceUdid(execTimeout = 5000) {
  try {
    const output = execSync('adb devices', { timeout: execTimeout }).toString().trim();
    const lines = output.split('\n').slice(1);
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      const udid = parts[0];
      const status = parts[1];
      if (status === 'device' && !/^emulator-/.test(udid)) return udid;
    }
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      const udid = parts[0];
      const status = parts[1];
      if (status === 'device') return udid;
    }
    throw new Error('Не найдено Android-устройство');
  } catch (e) {
    throw new Error(`Ошибка при поиске устройства: ${e.message || e}`);
  }
}

export function buildCapabilities({ execTimeout = 5000 } = {}) {
  const deviceDetection = autoDetectRealDevice(execTimeout);
  const isReal = deviceDetection.isReal;
  const isCi = !!process.env.CI || !!process.env.JENKINS_URL;
  let udid = '';
  if (isReal) {
    try {
      udid = getDeviceUdid(execTimeout);
    } catch (e) {
      udid = process.env.UDID || '';
    }
  } else udid = process.env.UDID || 'emulator-5554';

  const fullResetFlag = process.env.FULL_RESET === 'true';
  const { apkPath, buildNumber } = getLatestApkInfo(path.join(__dirname, '..', '..'));
  const platformVersion = resolvePlatformVersion(execTimeout);

  // Timeouts (env-overridable)
  const newCommandTimeout = readIntEnv('NEW_COMMAND_TIMEOUT_SEC', 120);
  const adbExecTimeout = readIntEnv(
    'ADB_EXEC_TIMEOUT_MS',
    // Provide larger default in CI because cold start is slower without KVM
    isCi ? 120000 : 90000,
  );
  const appWaitDuration = readIntEnv('APP_WAIT_DURATION_MS', 60000);

  const baseCaps = {
    platformName: 'Android',
    'appium:platformVersion': platformVersion,
    // 🔥 РАДИКАЛЬНОЕ РЕШЕНИЕ: Переходим на Espresso в CI 
    // Espresso не зависит от cmd package как UiAutomator2
    'appium:automationName': isCi ? 'Espresso' : 'UiAutomator2',
    'appium:autoGrantPermissions': true,
    'appium:ignoreHiddenApiPolicyError': true,
    'appium:disableWindowAnimation': true,
    'appium:deviceName': process.env.DEVICE_NAME || (isReal ? 'real_device' : 'emulator-5554'),
    'appium:udid': udid,
    'appium:newCommandTimeout': newCommandTimeout,
    'appium:adbExecTimeout': adbExecTimeout,
    // Отключаем keyboard capabilities - сервис settings не работает в CI эмуляторе
    // 'appium:unicodeKeyboard': process.env.FORCED_UNICODE_IME === 'true' ? true : !isReal,
    // 'appium:resetKeyboard': !isReal,
  };

  if (isCi || !isReal) {
    baseCaps['appium:app'] = process.env.APK_PATH || apkPath;
    baseCaps['appium:noReset'] = !fullResetFlag;
    baseCaps['appium:fullReset'] = fullResetFlag;
    baseCaps['appium:appPackage'] = process.env.APP_PACKAGE || 'com.fin.whiteswan';
    baseCaps['appium:appActivity'] = process.env.APP_ACTIVITY || 'com.fin.whiteswan.MainActivity';
    // Разрешаем более гибкое ожидание (wildcard + MainActivity), если пользователь не переопределил
    baseCaps['appium:appWaitActivity'] =
      process.env.APP_WAIT_ACTIVITY || 'com.fin.whiteswan.*,*.MainActivity';
    baseCaps['appium:appWaitDuration'] = appWaitDuration;
    // РАНЬШЕ: любое наличие ANDROID_AVD добавляло capability avd.
    // ПРОБЛЕМА: когда эмулятор уже запущен (udid=emulator-5554), UiAutomator2 пытается отдельно управлять AVD → таймаут "Error getting AVD with retry".
    // РЕШЕНИЕ: игнорировать ANDROID_AVD если уже указан UDID (или явно отключено) — чтобы подключаться к уже готовому эмулятору.
    // Можно принудительно вернуть старое поведение, установив USE_APPIUM_AVD=true и НЕ задавая UDID.
    if (process.env.ANDROID_AVD && !process.env.UDID && process.env.USE_APPIUM_AVD !== 'false') {
      baseCaps['appium:avd'] = process.env.ANDROID_AVD;
    }
  } else if (isReal) {
    baseCaps['appium:appPackage'] = process.env.APP_PACKAGE || 'com.fin.whiteswan';
    baseCaps['appium:appActivity'] = process.env.APP_ACTIVITY || 'com.fin.whiteswan.MainActivity';
    baseCaps['appium:noReset'] = !fullResetFlag;
    baseCaps['appium:fullReset'] = fullResetFlag;
    if (fs.existsSync(apkPath)) baseCaps['appium:app'] = process.env.APK_PATH || apkPath;
  }

  // Optional: Override appActivity via auto-detection if enabled and user did not explicitly set APP_ACTIVITY
  if (process.env.AUTO_DETECT_ACTIVITY === 'true' && !process.env.APP_ACTIVITY) {
    const detected = detectLaunchableActivity(baseCaps['appium:appPackage'], execTimeout);
    if (detected) {
      baseCaps['appium:appActivity'] = detected;
      if (!process.env.APP_WAIT_ACTIVITY) {
        const simple = detected.split('.').pop();
        const pkg = baseCaps['appium:appPackage'];
        baseCaps['appium:appWaitActivity'] = `${pkg}.*,*.${simple}`;
      }
    }
  }

  // Optional extended timeouts (only attach if defined)
  const androidInstallTimeout = process.env.ANDROID_INSTALL_TIMEOUT_MS;
  if (androidInstallTimeout && Number(androidInstallTimeout) > 0)
    baseCaps['appium:androidInstallTimeout'] = Number(androidInstallTimeout);
  const uia2ServerInstallTimeout = process.env.UIA2_SERVER_INSTALL_TIMEOUT_MS;
  if (uia2ServerInstallTimeout && Number(uia2ServerInstallTimeout) > 0)
    baseCaps['appium:uiautomator2ServerInstallTimeout'] = Number(uia2ServerInstallTimeout);
  const uia2ServerLaunchTimeout = process.env.UIA2_SERVER_LAUNCH_TIMEOUT_MS;
  if (uia2ServerLaunchTimeout && Number(uia2ServerLaunchTimeout) > 0)
    baseCaps['appium:uiautomator2ServerLaunchTimeout'] = Number(uia2ServerLaunchTimeout);

  // Дополнительные настройки для работы с медленным эмулятором
  if (process.env.SKIP_DEVICE_INITIALIZATION === 'true') {
    baseCaps['appium:skipDeviceInitialization'] = true;
  }
  if (process.env.USE_SYSTEM_PORT) {
    baseCaps['appium:systemPort'] = Number(process.env.USE_SYSTEM_PORT);
  }
  // Отключаем проверку логов и другие необязательные проверки для CI
  if (isCi) {
    baseCaps['appium:skipLogcatCapture'] = true;
    baseCaps['appium:suppressKillServer'] = true;
    // ГЛАВНОЕ: отключаем проверки IME и настроек (сервис settings не работает)
    baseCaps['appium:skipDeviceInitialization'] = true;
    baseCaps['appium:skipServerInstallation'] = true; // 🔍 DEBUG: Пропускаем установку UiAutomator2 сервера
    baseCaps['appium:ignoreUnimportantViews'] = true;
    // 🎯 КОРНЕВАЯ ПРОБЛЕМА: cmd package НЕ РАБОТАЕТ, но pm РАБОТАЕТ! 
    // Отключаем ВСЕ проверки связанные с package manager
    baseCaps['appium:skipUnlock'] = true;
    baseCaps['appium:noSign'] = true; 
    baseCaps['appium:skipLogCapture'] = true;
    baseCaps['appium:relaxedSecurityEnabled'] = true;
    baseCaps['appium:ignorePermissions'] = true;
    // 🎯 ESPRESSO FIX: ОТКЛЮЧАЕМ ANIMATION CHECKS - НЕ ОБРАЩАЕМСЯ К SETTINGS!
    baseCaps['appium:disableWindowAnimation'] = false; // Парадокс - отключаем отключение!
    baseCaps['appium:skipDeviceInitialization'] = true;
    baseCaps['appium:espressoServerLaunchTimeout'] = 30000;
    // 🔥 ГЛАВНОЕ: Заставляем использовать старый pm вместо cmd package
    baseCaps['appium:useKeystore'] = false;
    baseCaps['appium:allowTestPackages'] = true;
    
    // 🎯 ESPRESSO FIX: Отключаем все проверки settings service
    baseCaps['appium:skipServerInstallation'] = true;
    baseCaps['appium:disableIdLocatorAutocompletion'] = true;
    baseCaps['appium:espressoBuildConfig'] = JSON.stringify({
      skipRInstallation: true,
      skipServerInstallation: true
    });
    
    // Отключаем клавиатурные настройки полностью
    baseCaps['appium:dontStopAppOnReset'] = true;
  }

  return {
    caps: baseCaps,
    meta: {
      isReal,
      buildNumber,
      platformVersion,
      udid,
      deviceReason: deviceDetection.reason,
      isCi,
      timeouts: {
        adbExecTimeout,
        newCommandTimeout,
        appWaitDuration,
        androidInstallTimeout: androidInstallTimeout ? Number(androidInstallTimeout) : undefined,
        uia2ServerInstallTimeout: uia2ServerInstallTimeout
          ? Number(uia2ServerInstallTimeout)
          : undefined,
        uia2ServerLaunchTimeout: uia2ServerLaunchTimeout
          ? Number(uia2ServerLaunchTimeout)
          : undefined,
      },
    },
  };
}

export function getReportedEnvVars(meta) {
  return {
    OS: os.platform(),
    'OS Version': os.release(),
    Device: process.env.DEVICE_NAME || (meta.isReal ? 'Real Device' : 'Emulator'),
    'App Version': process.env.APP_VERSION || '1.0.0',
    'Node.js': process.version,
    Platform: 'Android',
    'Browser/App': 'Mobile App',
    Environment: meta.isCi
      ? 'CI (Jenkins)'
      : meta.isReal
      ? 'Local (Real Device)'
      : 'Local (Emulator)',
    UDID: meta.udid || 'N/A',
    'Build Number': meta.buildNumber,
    'Full Reset': process.env.FULL_RESET === 'true',
    'Platform Version': process.env.PLATFORM_VERSION || 'auto',
  };
}
