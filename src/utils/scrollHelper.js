// ESM версия ScrollHelper
import { browser } from '@wdio/globals';

const DEFAULT_OPTIONS = {
  maxAttempts: 3,          // ОПТИМИЗИРОВАНО: 3 вместо 10 попыток прокрутки
  pauseBetween: 300,        // ОПТИМИЗИРОВАНО: 300ms вместо 500ms между свайпами
  debug: false,             // Режим отладки
  timeout: 3000,            // Таймаут для waitForExist/waitForDisplayed
  quickCheckTimeout: 300,   // ОПТИМИЗИРОВАНО: 300ms вместо 500ms для быстрой проверки
};

class ScrollHelper {
  static async getScreenSize() {
    return await browser.getWindowSize();
  }

  static log(message, debug = false) {
    if (debug) console.log(`[ScrollHelper] ${message}`);
  }

  static async performSwipe(direction, debug = false) {
    try {
      const { width, height } = await this.getScreenSize();
      const centerX = Math.round(width * 0.5);
      const startY = direction === 'up' ? Math.round(height * 0.7) : Math.round(height * 0.3);
      const endY = direction === 'up' ? Math.round(height * 0.3) : Math.round(height * 0.7);

      this.log(`Performing swipe ${direction}: ${centerX},${startY} -> ${centerX},${endY}`, debug);

      // ✅ ПРОВЕРКА: реальное устройство или эмулятор
      if (global.isRealDevice) {
        // === ДЛЯ РЕАЛЬНОГО УСТРОЙСТВА: используем ADB команду ===
        this.log(`Using ADB shell input swipe for real device`, debug);
        await driver.execute('mobile: shell', {
          command: 'input',
          args: ['swipe', centerX.toString(), startY.toString(), centerX.toString(), endY.toString(), '600']
        });
        this.log(`Swipe ${direction} completed via ADB`, debug);
      } else {
        // === ДЛЯ ЭМУЛЯТОРА: используем W3C Actions API ===
        await browser.performActions([
          {
            type: 'pointer',
            id: 'finger1',
            parameters: { pointerType: 'touch' },
            actions: [
              { type: 'pointerMove', duration: 0, x: centerX, y: startY },
              { type: 'pointerDown', button: 0 },
              { type: 'pause', duration: 100 },
              { type: 'pointerMove', duration: 600, x: centerX, y: endY },
              { type: 'pointerUp', button: 0 },
            ],
          },
        ]);
        await browser.releaseActions();
        this.log(`Swipe ${direction} completed via performActions`, debug);
      }
    } catch (error) {
      this.log(`Swipe ${direction} failed: ${error && error.message}`, debug);
      throw error;
    }
  }

  static async scrollToTop(options = {}) {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    this.log('Starting scroll to top', opts.debug);
    let previousSource = null;
    for (let i = 0; i < opts.maxAttempts; i++) {
      try {
        await this.performSwipe('up', opts.debug);
        await browser.pause(opts.pauseBetween);
        const currentSource = await browser.getPageSource();
        if (previousSource === currentSource) {
          // ОПТИМИЗИРОВАНО: достаточно 1 совпадения вместо 2
          this.log(`Reached top after ${i + 1} swipes (stable)`, opts.debug);
          return;
        }
        previousSource = currentSource;
      } catch (error) {
        this.log(`Scroll to top attempt ${i + 1} failed: ${error && error.message}`, opts.debug);
      }
    }
    this.log(`Scroll to top completed after ${opts.maxAttempts} attempts`, opts.debug);
  }

  static async scrollToBottom(options = {}) {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    this.log('Starting scroll to bottom', opts.debug);
    let previousSource = null;
    for (let i = 0; i < opts.maxAttempts; i++) {
      try {
        await this.performSwipe('down', opts.debug);
        await browser.pause(opts.pauseBetween);
        const currentSource = await browser.getPageSource();
        if (previousSource === currentSource) {
          // ОПТИМИЗИРОВАНО: достаточно 1 совпадения вместо 2
          this.log(`Reached bottom after ${i + 1} swipes (stable)`, opts.debug);
          return;
        }
        previousSource = currentSource;
      } catch (error) {
        this.log(`Scroll to bottom attempt ${i + 1} failed: ${error && error.message}`, opts.debug);
      }
    }
    this.log(`Scroll to bottom completed after ${opts.maxAttempts} attempts`, opts.debug);
  }

  static async scrollBySteps(direction, steps, options = {}) {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    this.log(`Starting scroll ${direction} for ${steps} steps`, opts.debug);
    for (let i = 0; i < steps; i++) {
      try {
        await this.performSwipe(direction, opts.debug);
        await browser.pause(opts.pauseBetween);
        this.log(`Completed step ${i + 1}/${steps}`, opts.debug);
      } catch (error) {
        this.log(`Scroll step ${i + 1} failed: ${error && error.message}`, opts.debug);
        throw error;
      }
    }
    this.log(`Scroll by steps completed: ${steps} ${direction}`, opts.debug);
  }

  static async scrollToElement(selector, direction = 'down', options = {}) {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    this.log(`Starting scroll to element: ${selector} in direction ${direction}`, opts.debug);
    
    // 🔧 Быстрая проверка: элемент уже на экране?
    try {
      const element = await $(selector);
      // Используем короткий timeout для быстрой проверки
      await element.waitForExist({ timeout: opts.quickCheckTimeout, interval: opts.quickCheckTimeout });
      if (await element.isDisplayed()) {
        this.log(`Element already visible: ${selector}`, opts.debug);
        return true;
      }
    } catch {}
    
    // Прокручиваем экран до maxAttempts раз
    for (let i = 0; i < opts.maxAttempts; i++) {
      try {
        await this.performSwipe(direction, opts.debug);
        await browser.pause(opts.pauseBetween);
        
        // 🔧 Быстрая проверка после каждого свайпа
        try {
          const element = await $(selector);
          await element.waitForExist({ timeout: opts.quickCheckTimeout, interval: opts.quickCheckTimeout });
          if (await element.isDisplayed()) {
            this.log(`Element found after ${i + 1} swipes: ${selector}`, opts.debug);
            return true;
          }
        } catch {
          this.log(`Element not found on attempt ${i + 1}: ${selector}`, opts.debug);
        }
      } catch (error) {
        this.log(`Scroll attempt ${i + 1} failed: ${error && error.message}`, opts.debug);
      }
    }
    this.log(`Element not found after ${opts.maxAttempts} attempts: ${selector}`, opts.debug);
    return false;
  }

  static async scrollAndClick(selector, direction = 'down', options = {}) {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    this.log(`Starting scroll and click: ${selector}`, opts.debug);
    
    // Сначала пытаемся найти элемент с прокруткой
    const found = await this.scrollToElement(selector, direction, opts);
    if (!found) {
      this.log(`Cannot click - element not found: ${selector}`, opts.debug);
      return false;
    }
    
    // 🔧 Элемент найден, кликаем с коротким timeout
    try {
      const element = await $(selector);
      // Используем короткий timeout т.к. элемент уже найден выше
      await element.waitForExist({ timeout: 1000, interval: 300 });  // ОПТИМИЗИРОВАНО: 300ms вместо 500ms
      await element.waitForDisplayed({ timeout: 1000, interval: 300 });  // ОПТИМИЗИРОВАНО: 300ms вместо 500ms
      await element.click();
      this.log(`Successfully clicked element: ${selector}`, opts.debug);
      return true;
    } catch (error) {
      this.log(`Click failed for element ${selector}: ${error && error.message}`, opts.debug);
      return false;
    }
  }
}

export { ScrollHelper };
export default ScrollHelper;
