import { execSync } from 'child_process';

export function preSessionUninstallIfPresent(capabilities, { timeout = 8000 } = {}) {
  if (process.env.SKIP_PRE_UNINSTALL === 'true' || process.env.KEEP_APP === 'true') {
    console.log('[preSessionUninstall][esm] SKIP_PRE_UNINSTALL/KEEP_APP=true — пропуск');
    return;
  }
  let appPackage =
    process.env.APP_PACKAGE || capabilities['appium:appPackage'] || capabilities.appPackage;
  if (!appPackage) return;
  const udid = capabilities['appium:udid'] || capabilities.udid || '';
  const adb = `adb${udid ? ' -s ' + udid : ''}`;
  try {
    const listOut = execSync(`${adb} shell pm list packages ${appPackage}`, {
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout,
    })
      .toString()
      .trim();
    if (!listOut.includes(appPackage)) return;
  } catch (e) {
    console.warn('[preSessionUninstall][esm] Проверка наличия пакета не удалась:', e.message);
    return;
  }
  try {
    execSync(`${adb} shell am force-stop ${appPackage}`, {
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout,
    });
  } catch {}
  try {
    execSync(`${adb} shell pm clear ${appPackage}`, { stdio: ['pipe', 'pipe', 'ignore'], timeout });
  } catch {}

  try {
    const out = execSync(`${adb} uninstall ${appPackage}`, {
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout,
    })
      .toString()
      .trim();
    console.log('[preSessionUninstall][esm] adb uninstall:', out || '(пусто)');
    if (/success/i.test(out)) return;
  } catch (e) {
    console.warn('[preSessionUninstall][esm] adb uninstall ошибка:', e.message);
  }
  try {
    const out2 = execSync(`${adb} shell pm uninstall ${appPackage}`, {
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout,
    })
      .toString()
      .trim();
    console.log('[preSessionUninstall][esm] pm uninstall:', out2 || '(пусто)');
  } catch (e) {
    console.warn('[preSessionUninstall][esm] pm uninstall ошибка:', e.message);
  }
}
