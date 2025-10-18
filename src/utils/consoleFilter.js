// ESM версия consoleFilter (side-effect модуль)
const ENABLED = process.env.QUIET_UI_XML !== '0';
if (ENABLED) {
  const origLog = console.log;
  const origWarn = console.warn;
  const origError = console.error;
  const origStdoutWrite = process.stdout.write.bind(process.stdout);
  const origStderrWrite = process.stderr.write.bind(process.stderr);
  let suppressedBlocks = 0;
  let notified = false;
  function shouldSuppressText(text) {
    if (!text) return false;
    if (text.length < 2000) return false;
    if (text.includes('<hierarchy') || text.includes('</hierarchy>')) return true;
    const svgCount = (text.match(/com\.horcrux\.svg/gi) || []).length;
    if (svgCount > 50) return true;
    return false;
  }
  function notifyOnce() {
    if (!notified) {
      notified = true;
      origLog('[consoleFilter] Включено QUIET_UI_XML=1 — большие XML (pageSource) подавляются.');
    }
  }
  function onSuppress() {
    suppressedBlocks++;
  }
  function wrapConsole(fn) {
    return (...args) => {
      if (args.length === 1 && typeof args[0] === 'string' && shouldSuppressText(args[0])) {
        notifyOnce();
        onSuppress();
        return;
      }
      fn(...args);
    };
  }
  console.log = wrapConsole(origLog);
  console.warn = wrapConsole(origWarn);
  console.error = wrapConsole(origError);
  let stdoutBuffer = '';
  let stderrBuffer = '';
  function flushStd(buffer, writeFn) {
    if (!buffer) return;
    if (shouldSuppressText(buffer)) {
      notifyOnce();
      onSuppress();
      return;
    }
    writeFn(buffer);
  }
  function handleChunk(kind, chunk, encoding, cb) {
    try {
      const text = typeof chunk === 'string' ? chunk : chunk?.toString?.(encoding || 'utf8');
      if (typeof text !== 'string')
        return (kind === 'out' ? origStdoutWrite : origStderrWrite)(chunk, encoding, cb);
      if (kind === 'out') stdoutBuffer += text;
      else stderrBuffer += text;
      const bufferRef = kind === 'out' ? stdoutBuffer : stderrBuffer;
      if (bufferRef.includes('</hierarchy>') || bufferRef.length > 500000) {
        if (kind === 'out') {
          const toFlush = stdoutBuffer;
          stdoutBuffer = '';
          flushStd(toFlush, origStdoutWrite);
        } else {
          const toFlush = stderrBuffer;
          stderrBuffer = '';
          flushStd(toFlush, origStderrWrite);
        }
      } else if (bufferRef.includes('\n') && !bufferRef.includes('<hierarchy')) {
        if (kind === 'out') {
          const toFlush = stdoutBuffer;
          stdoutBuffer = '';
          origStdoutWrite(toFlush);
        } else {
          const toFlush = stderrBuffer;
          stderrBuffer = '';
          origStderrWrite(toFlush);
        }
      }
    } catch (e) {
      return (kind === 'out' ? origStdoutWrite : origStderrWrite)(chunk, encoding, cb);
    }
  }
  process.stdout.write = (chunk, encoding, cb) => handleChunk('out', chunk, encoding, cb);
  process.stderr.write = (chunk, encoding, cb) => handleChunk('err', chunk, encoding, cb);
  process.on('exit', () => {
    if (notified) {
      origLog(`[consoleFilter] Подавлено больших XML блоков: ${suppressedBlocks}.`);
    }
  });
}

export {}; // пустой экспорт чтобы ESM корректно трактовал модуль
