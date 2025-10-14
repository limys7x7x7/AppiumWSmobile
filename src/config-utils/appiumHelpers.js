import fs from 'fs';
import path from 'path';

const LOCAL_APPIUM_CANDIDATE = (() => {
  const binName = process.platform === 'win32' ? 'appium.cmd' : 'appium';
  const candidate = path.join(process.cwd(), 'node_modules', '.bin', binName);
  return fs.existsSync(candidate) ? candidate : null;
})();

export const getAppPackage = (fallback = 'com.fin.whiteswan') =>
  process.env.APP_PACKAGE || fallback;

export const getAppiumPort = (defaultPort = 4724) => Number(process.env.APPIUM_PORT || defaultPort);

export const getAppiumProbeHost = (defaultHost = 'localhost') =>
  process.env.APPIUM_HOST || defaultHost;

export function createAppiumService(options = {}) {
  const {
    command = LOCAL_APPIUM_CANDIDATE || 'appium',
    port = getAppiumPort(),
    basePath = '/',
    allowInsecure = '*:chromedriver_autodownload',
    logPath,
  } = options;

  const args = {
    port,
    basePath,
    allowInsecure,
  };

  // Дополнительные флаги для CI и медленных эмуляторов
  const isCI = !!process.env.CI || !!process.env.JENKINS_URL;
  if (isCI) {
    args.relaxedSecurity = true;
    args.sessionOverride = true;
    args.localTimezone = true;
    // 🔍 DEBUG: Включаем детальные логи для диагностики timeout
    args.logLevel = 'debug';
    args.logTimestamp = true;
    args.debugLogSpacing = true;
    console.log('🔍 [DEBUG] Appium будет запущен с --log-level debug --log-timestamp --debug-log-spacing!');
  }

  return [
    'appium',
    {
      command,
      args,
      logPath,
    },
  ];
}

export default {
  getAppPackage,
  getAppiumPort,
  getAppiumProbeHost,
  createAppiumService,
};
