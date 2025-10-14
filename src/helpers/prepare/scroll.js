/*
 * JS версия (миграция с TypeScript) универсальных утилит скролла для мобильных тестов.
 * Стратегия:
 * 1. Стараемся вызвать mobile: scrollGesture (nativeScrollGesture)
 * 2. Fallback: W3C pointer свайп (performActions)
 * 3. Обнаружение края через сравнение SHA1(pageSource) с доп. счётчиком стабильности
 * 4. scrollUntilVisible(selector) с таймаутом и защитой от зависания
 *
 * Отличия от исходного TS:
 * - Удалены типы / интерфейсы
 * - CommonJS export (module.exports)
 */
import crypto from 'crypto';
import { browser } from '@wdio/globals';

// Значения по умолчанию (были в DEFAULT_OPTS)
const DEFAULT_OPTS = {
  maxSwipes: 12,
  pauseAfterSwipeMs: 550,
  edgeStabilityRepeats: 2,
  startRatioYDown: 0.75,
  endRatioYDown: 0.25,
  startRatioYUp: 0.25,
  endRatioYUp: 0.75,
};

function sha1(text) {
  return crypto.createHash('sha1').update(text).digest('hex');
}

async function tryNativeScroll(direction) {
  try {
    let rect = null;
    try {
      const scrollableEl = await $('-android uiautomator: new UiSelector().scrollable(true)');
      if (await scrollableEl.isExisting()) {
        const r = await scrollableEl.getRect();
        if (r && r.width > 0 && r.height > 0) {
          rect = { left: r.x, top: r.y, width: r.width, height: r.height };
        }
      }
    } catch (_) {
      // игнорируем — fallback к окну
    }

    if (!rect) {
      const { width, height } = await browser.getWindowSize();
      rect = {
        left: Math.round(width * 0.05),
        top: Math.round(height * 0.12),
        width: Math.round(width * 0.9),
        height: Math.round(height * 0.76),
      };
    }

    const scrolled = await browser.execute('mobile: scrollGesture', {
      ...rect,
      direction: direction === 'up' ? 'up' : 'down',
      percent: 0.85,
    });
    return { attempted: true, moved: !!scrolled, rectUsed: rect };
  } catch (e) {
    return { attempted: false, moved: false, error: e && e.message };
  }
}

async function w3cSwipe(direction, opts) {
  const { width, height } = await browser.getWindowSize();
  const actions =
    direction === 'up'
      ? { startY: height * opts.startRatioYDown, endY: height * opts.endRatioYDown }
      : { startY: height * opts.startRatioYUp, endY: height * opts.endRatioYUp };

  await browser.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        {
          type: 'pointerMove',
          duration: 0,
          x: Math.round(width * 0.5),
          y: Math.round(actions.startY),
        },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 80 },
        {
          type: 'pointerMove',
          duration: 600,
          x: Math.round(width * 0.5),
          y: Math.round(actions.endY),
        },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
  await browser.releaseActions();
}

async function swipe(direction, options) {
  const opts = { ...DEFAULT_OPTS, ...(options || {}) };
  const nativeResult = await tryNativeScroll(direction);
  if (opts.debug) {
    console.log(
      `[scroll][swipe] direction=${direction} native.attempted=${nativeResult.attempted} native.moved=${nativeResult.moved}` +
        (nativeResult.rectUsed ? ` rect=${JSON.stringify(nativeResult.rectUsed)}` : '') +
        (nativeResult.error ? ` error=${nativeResult.error}` : ''),
    );
  }
  if (!nativeResult.attempted) {
    await w3cSwipe(direction, opts);
    if (opts.debug) console.log('[scroll][swipe] fallback=w3cSwipe');
  }
  // Если attempted=true и moved=false — у края; ничего не делаем дополнительно
}

async function scrollToEdge(direction, options) {
  const opts = { ...DEFAULT_OPTS, ...(options || {}) };
  let stableRepeats = 0;
  for (let i = 0; i < opts.maxSwipes; i++) {
    const before = await browser.getPageSource();
    await swipe(direction, opts);
    await browser.pause(opts.pauseAfterSwipeMs);
    const after = await browser.getPageSource();
    const hashBefore = sha1(before);
    const hashAfter = sha1(after);
    if (hashAfter === hashBefore) {
      stableRepeats += 1;
    } else {
      stableRepeats = 0;
    }
    if (stableRepeats >= opts.edgeStabilityRepeats) return; // край
  }
}

async function scrollUntilVisible(selector, direction, options) {
  const opts = { ...DEFAULT_OPTS, ...(options || {}) };
  const timeout = (options && options.timeoutMs) != null ? options.timeoutMs : 10000;
  const startTime = Date.now();

  async function resolveElement(sel) {
    if (typeof sel === 'string') return $(sel);
    return sel;
  }

  for (let i = 0; i < opts.maxSwipes && Date.now() - startTime < timeout; i++) {
    const el = await resolveElement(selector);
    try {
      if (await el.isExisting()) {
        const displayed = await el.isDisplayed();
        if (displayed) return true;
      }
    } catch (_) {
      // игнорируем
    }
    await swipe(direction, opts);
    await browser.pause(opts.pauseAfterSwipeMs);
  }
  return false;
}

async function scrollAndTap(selector, direction = 'up', options) {
  const visible = await scrollUntilVisible(selector, direction, options);
  if (!visible) return false;
  const el = await $(selector);
  try {
    const inViewport = el.isDisplayedInViewport
      ? await el.isDisplayedInViewport()
      : await el.isDisplayed();
    if (!inViewport) return false;
    await el.click();
    return true;
  } catch (e) {
    if (options && options.debug)
      console.log('[scroll][scrollAndTap] click failed:', e && e.message);
    return false;
  }
}

export { swipe, scrollToEdge, scrollUntilVisible, scrollAndTap };
export default { swipe, scrollToEdge, scrollUntilVisible, scrollAndTap };
