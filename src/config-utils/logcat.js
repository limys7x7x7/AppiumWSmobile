import { execSync } from 'child_process';

export const tryGetAdbDevicesOutput = () => {
  try {
    return execSync('adb devices', { stdio: ['pipe', 'pipe', 'pipe'] })
      .toString()
      .trim();
  } catch {
    console.warn('[beforeTest][esm] adb не найден');
    return '';
  }
};

export const hasConnectedDevice = (devicesOutput) =>
  Boolean(devicesOutput && /\bdevice$/m.test(devicesOutput));

export const clearLogcatIfNeeded = (mode, targetDeviceUdid) => {
  if (mode !== 'per-test') return;
  try {
    const devicesOutput = tryGetAdbDevicesOutput();
    if (!hasConnectedDevice(devicesOutput)) return;
    try {
      const adbCommand = targetDeviceUdid
        ? `adb -s ${targetDeviceUdid} logcat -c`
        : 'adb logcat -c';
      execSync(adbCommand, { stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (error) {
      console.warn('[beforeTest][esm] logcat clear:', error.message);
    }
  } catch (error) {
    console.warn('[beforeTest][esm] Подготовка logcat:', error.message);
  }
};

export default {
  tryGetAdbDevicesOutput,
  hasConnectedDevice,
  clearLogcatIfNeeded,
};
