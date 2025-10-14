import fs from 'fs';
import path from 'path';

export function installSignalTraps(resultsDir, consoleEvery = 3, fileEvery = 6) {
  if (global.__WDIO_SIGNAL_TRAPS_INSTALLED__) return;
  global.__WDIO_SIGNAL_TRAPS_INSTALLED__ = true;
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
  for (const sig of signals) {
    try {
      process.on(sig, () => {
        const msg = `[signal][esm] ${sig} ${new Date().toISOString()}`;
        console.log(msg);
        try {
          fs.appendFileSync(path.join(resultsDir, 'signals.log'), msg + '\n');
        } catch {}
      });
    } catch {}
  }
  let hbCounter = 0;
  const intervalMs = Number(process.env.HEARTBEAT_INTERVAL_MS || 10000);
  setInterval(() => {
    hbCounter += 1;
    const line = `[hb][esm] ${hbCounter} ${new Date().toISOString()} rss=${Math.round(
      process.memoryUsage().rss / 1024 / 1024,
    )}MB`;
    if (hbCounter % consoleEvery === 0) console.log(line);
    if (hbCounter % fileEvery === 0) {
      try {
        fs.appendFileSync(path.join(resultsDir, 'heartbeat.log'), line + '\n');
      } catch {}
    }
  }, intervalMs).unref();
}

export async function probeAppiumStatus(host, port) {
  const http = await import('http');
  return new Promise((resolve) => {
    try {
      const req = http.request(
        { host, port, path: '/status', method: 'GET', timeout: 3000 },
        (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => {
            try {
              resolve(JSON.parse(data));
            } catch {
              resolve(null);
            }
          });
        },
      );
      req.on('error', () => resolve(null));
      req.on('timeout', () => {
        req.destroy();
        resolve(null);
      });
      req.end();
    } catch {
      resolve(null);
    }
  });
}

export function summarizeCapabilities(caps) {
  try {
    return JSON.stringify(caps, null, 2);
  } catch {
    return String(caps);
  }
}
