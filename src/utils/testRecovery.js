/**
 * Упрощённая логика восстановления: только clear-data после упавшего теста.
 * Цель: минимальный и предсказуемый reset чтобы повторно пройти онбординг.
 */
import { resetAppStateFlags } from './appState.js';
import { normalizeActivity } from '../config-utils/activity.js';

let previousTestFailed = false;

export function wasPreviousTestFailed() {
  return previousTestFailed;
}

export function markTestResult(passed) {
  if (!passed) {
    previousTestFailed = true;
    console.warn('[recovery] Тест упал -> помечаем флаг очищения на следующий beforeTest');
  }
}

export async function ensureCleanStateIfPreviousFailed(appPackage, preferredUdid) {
  if (!previousTestFailed) return;
  previousTestFailed = false; // сбрасываем сразу, чтобы не зациклиться
  console.warn('[recovery] Выполняю clear-data после упавшего теста');
  const adbCandidate = await resolveAdb(preferredUdid);
  const { adb, online } = await ensureDeviceOnline(adbCandidate, preferredUdid);
  if (!online) {
    console.warn('[recovery] Устройство отсутствует даже после перезапуска ADB — пропускаю очистку.');
    return;
  }
  const forceStopResult = await execCmd(`${adb} shell am force-stop ${appPackage}`);
  if (!forceStopResult.ok) {
    console.warn('[recovery] force-stop fail:', forceStopResult.error?.message ?? 'unknown error');
  }
  const pmClearResult = await execCmd(`${adb} shell pm clear ${appPackage}`);
  if (!pmClearResult.ok) {
    console.warn('[recovery] pm clear fail:', pmClearResult.error?.message ?? 'unknown error');
  }
  // Определяем activity из переменной или дефолта, собираем корректно компонент
  const rawActivity = process.env.APP_ACTIVITY || 'com.fin.whiteswan.MainActivity';
  let fqActivity;
  try {
    fqActivity = normalizeActivity(appPackage, rawActivity);
  } catch (e) {
    console.warn('[recovery] normalizeActivity error, fallback to raw:', e?.message);
    fqActivity = rawActivity;
  }
  const component = `${appPackage}/${fqActivity}`;
  console.warn('[recovery] Стартуем activity:', component);
  const startResult = await execCmd(`${adb} shell am start -n ${component}`);
  if (!startResult.ok) {
    console.warn('[recovery] am start fail:', startResult.error?.message ?? 'unknown error');
  }
  // Небольшое ожидание чтобы UI успел подняться
  const waitMsEnv = process.env.RECOVER_WAIT_MS ?? process.env.RECOVERY_WAIT_MS;
  const waitMs = Number(waitMsEnv ?? 1500);
  await sleep(Number.isFinite(waitMs) ? waitMs : 1500);
  resetAppStateFlags();
  console.warn('[recovery] Сброшены флаги состояния (онбординг потребуется заново)');
}

async function resolveAdb(preferredUdid) {
  if (preferredUdid) return `adb -s ${preferredUdid}`;
  if (process.env.UDID) return `adb -s ${process.env.UDID}`;
  try {
    const { execSync } = await import('child_process');
    const out = execSync('adb devices', { stdio: ['pipe', 'pipe', 'ignore'] }).toString();
    const line = out
      .split(/\r?\n/)
      .slice(1)
      .find(l => /\bdevice$/.test(l));
    if (line) return `adb -s ${line.split(/\s+/)[0]}`;
  } catch {}
  return 'adb';
}

function execCmd(cmd, options = {}) {
  const { ignoreErrors = true, timeoutMs } = options;
  return new Promise(async resolve => {
    try {
      const { exec } = await import('child_process');
      exec(cmd, { timeout: timeoutMs }, (error, stdout, stderr) => {
        if (stdout) console.warn('[recovery][stdout]', stdout.trim());
        if (stderr) console.warn('[recovery][stderr]', stderr.trim());
        if (error && !ignoreErrors) {
          console.warn('[recovery] execCmd error:', error.message);
        }
        resolve({ ok: !error, error, stdout, stderr });
      });
    } catch (e) {
      console.warn('[recovery] execCmd import fail:', e?.message);
      resolve({ ok: false, error: e });
    }
  });
}

// Для тестов
export const _internals = { resolveAdb, execCmd, ensureDeviceOnline, extractUdid };

async function ensureDeviceOnline(adbCmd, preferredUdid) {
  const udid = preferredUdid || process.env.UDID || extractUdid(adbCmd);
  const target = udid ? `adb -s ${udid}` : (adbCmd || 'adb');

  const initial = await execCmd(`${target} get-state`, { timeoutMs: 5000 });
  if (initial.ok && /device/.test((initial.stdout || '').trim())) {
    return { adb: target, online: true };
  }

  console.warn('[recovery] ADB устройство не найдено, перезапускаю сервер.');
  await execCmd('adb kill-server');
  await sleep(250);
  await execCmd('adb start-server', { ignoreErrors: false, timeoutMs: 10000 });

  const waitCmd = udid ? `adb -s ${udid} wait-for-device` : 'adb wait-for-device';
  const waitResult = await execCmd(waitCmd, { ignoreErrors: false, timeoutMs: 20000 });
  if (!waitResult.ok) {
    console.warn('[recovery] wait-for-device не помог — устройство всё ещё оффлайн.');
    return { adb: target, online: false };
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const state = await execCmd(`${target} get-state`, { timeoutMs: 5000 });
    const online = state.ok && /device/.test((state.stdout || '').trim());
    if (online) {
      await execCmd('adb devices');
      return { adb: target, online: true };
    }
    await sleep(1000 * (attempt + 1));
  }

  console.warn('[recovery] Устройство не появилось после перезапуска ADB.');
  return { adb: target, online: false };
}

function extractUdid(adbCmd = '') {
  const match = /\badb(?:\.exe)?\s+-s\s+([^\s]+)/i.exec(adbCmd);
  return match?.[1];
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}
