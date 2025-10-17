import BasePage from './BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {
  // Переупорядочено: сначала наиболее специфичные селекторы для actionButton (иконка настроек),
  // затем менее надежные. Убраны или перемещены двусмысленные индексные селекторы в конец.
  actionButton: [
    // Глубокий XPath из инспектора Android 16 (самый точный)
    '//android.widget.FrameLayout[@resource-id="android:id/content"]/android.widget.FrameLayout/android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup[2]/android.view.ViewGroup/android.widget.ScrollView/android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup/android.widget.ScrollView/android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup[2]',
    // UiSelector по instance(11) для нового положения
    '-android uiautomator: new UiSelector().className("android.view.ViewGroup").instance(11)',
    // Альтернативный UiSelector: clickable viewgroup, более общий
    '-android uiautomator: new UiSelector().className("android.view.ViewGroup").clickable(true).instance(1)',
    // Дополнительный UiSelector (старое положение / возможный дрейф)
    '-android uiautomator: new UiSelector().className("android.view.ViewGroup").instance(16)',
    // Менее надёжные XPath с индексами (используются только если все выше не сработали)
    '(//android.widget.FrameLayout[@resource-id="android:id/content"]//android.widget.ScrollView[1]//android.view.ViewGroup[@clickable="true"])[1]',
    '//android.widget.ScrollView[1]//android.view.ViewGroup[@index="1" and @clickable="true"]',
  ],
  productionServerEnvironment: '//android.view.ViewGroup[@content-desc="Окружение"]',
  testServer: '~Тестовый сервер',
  complexButton:
    '(//android.widget.ScrollView)[2]//android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup[2]',
  registrationButton: '~Регистрация',
  emailInput: '~Введите Email',
  passwordInput: '~Пароль',
  confirmPasswordInput: '~Подтвердите пароль',
  submitRegistrationButton: '~Зарегистрироваться',
  confirmationCodeInput: '~Введите код',
  confirmButton: '~Подтвердить',
  emailInputField:
    '//android.view.ViewGroup[@content-desc="Введите Email"]/android.widget.EditText',
  passwordInputLogin: '//android.view.ViewGroup[@content-desc="Пароль"]/android.widget.EditText',
  loginButton: '//android.view.ViewGroup[@content-desc="Войти"]',
  forgotPasswordLink: '-android uiautomator: new UiSelector().text("Забыли пароль?")',
  emailInputFieldForgot:
    '//android.view.ViewGroup[@content-desc="Введите Email"]/android.widget.EditText',
  sendCodeButton: '~Отправить код',
  verificationCodeInput:
    '//android.view.ViewGroup[@content-desc="Введите код"]/android.widget.EditText',
  newPasswordInput:
    '//android.view.ViewGroup[@content-desc="Новый пароль"]/android.widget.EditText',
  confirmNewPasswordInput:
    '//android.view.ViewGroup[@content-desc="Подтвердите новый пароль"]/android.widget.EditText',
  saveButtonNext: '~Сохранить',
  backButtonIcon: 'android=new UiSelector().className("android.view.ViewGroup").instance(18)',
  logoutButton: '~Выйти',
  startButton: '//android.view.ViewGroup[@content-desc="Начать"]',
};

class LoginPage extends BasePage {
  /**
   * Поиск actionButton с учётом общего таймаута. Перебирает селекторы пока не истечёт timeout.
   * Возвращает первый отображаемый элемент.
   */
  async findActionButton(timeout = 8000) {
    const candidates = Array.isArray(selectors.actionButton) ? selectors.actionButton : [selectors.actionButton];
    const start = Date.now();
    const pollInterval = 400; // Интервал между циклами
    let lastError;
    // Region heuristic: ожидаем, что иконка настроек находится в верхней правой трети экрана.
    // Можно настроить через ENV: ACTION_BTN_TOP_MAX_RATIO, ACTION_BTN_LEFT_MIN_RATIO.
    const windowSize = await browser.getWindowSize();
    const topMaxRatio = Number(process.env.ACTION_BTN_TOP_MAX_RATIO || 0.45); // верхняя зона (45% высоты)
    const leftMinRatio = Number(process.env.ACTION_BTN_LEFT_MIN_RATIO || 0.55); // правая зона (элемент X > 55% ширины)
    const expectedRegion = {
      top: Math.round(windowSize.height * topMaxRatio),
      left: Math.round(windowSize.width * leftMinRatio),
    };
    const allowRegionSkip = process.env.ACTION_BTN_REGION_STRICT === 'true';
    const logRegion = process.env.ACTION_BTN_REGION_LOG !== 'false';
    if (logRegion) {
      console.log(`[LoginPage] Region heuristic: top<=${expectedRegion.top}, x>=${expectedRegion.left} (screen w=${windowSize.width}, h=${windowSize.height}) strict=${allowRegionSkip}`);
    }
    while (Date.now() - start < timeout) {
      for (const selector of candidates) {
        try {
          const element = await $(selector);
          // Небольшой индивидуальный wait — не превышающий оставшееся время
          const remaining = Math.max(500, timeout - (Date.now() - start));
          await element.waitForDisplayed({ timeout: Math.min(1500, remaining) });
          if (await element.isDisplayed()) {
            // Region filter
            let passedRegion = true;
            try {
              const loc = await element.getLocation();
              const size = await element.getSize();
              const centerX = loc.x + size.width / 2;
              const centerY = loc.y + size.height / 2;
              passedRegion = centerY <= expectedRegion.top && centerX >= expectedRegion.left;
              if (logRegion) {
                console.log(`[LoginPage] Candidate selector=${selector} bounds={x:${loc.x},y:${loc.y},w:${size.width},h:${size.height},cx:${centerX.toFixed(0)},cy:${centerY.toFixed(0)}} regionPass=${passedRegion}`);
              }
            } catch (geoErr) {
              console.warn('[LoginPage] Не удалось получить геометрию элемента для region heuristic:', geoErr.message);
            }
            if (!passedRegion && allowRegionSkip) {
              console.log(`[LoginPage] Пропускаем элемент по селектору ${selector} — вышел за пределы ожидаемой области`);
              continue;
            }
            console.log(`[LoginPage] actionButton найдена селектором: ${selector} (regionPass=${passedRegion})`);
            return { found: true, selector, element, regionPass: passedRegion };
          }
        } catch (e) {
          lastError = e;
        }
      }
      await browser.pause(pollInterval);
    }
    if (lastError) {
      console.log('[LoginPage] Последняя ошибка поиска actionButton:', lastError.message);
    }
    return { found: false, selector: null, element: null };
  }

  /**
   * Кликает по actionButton и валидирует, что меню настроек открылось (появилось окружение).
   * Если меню не открылось, пробует альтернативные сценарии (повторный клик, клик по координатам).
   */
  async tapActionButton(options = {}) {
    const {
      verifyEnvironment = true,
      postClickWait = process.env.CI ? 2500 : 1500,
      maxAttempts = 2,
      regionStrictRetryRelax = true, // если строгость региона мешает найти — ослабим на повторе
    } = options;

    let attempt = 0;
    while (attempt < maxAttempts) {
      attempt++;
      const result = await this.findActionButton();
      if (!result.found) {
        throw new Error('actionButton not found with any selector');
      }
      console.log(`[LoginPage] Кликаем actionButton (attempt=${attempt})...`);
      try {
        await result.element.click();
      } catch (e) {
        console.warn('[LoginPage] Обычный click не удался, пробуем tap через координаты:', e.message);
        await this.clickByCenter(result.element);
      }
      await browser.pause(postClickWait);
      if (!verifyEnvironment) return;
      const opened = await this.isEnvironmentMenuVisible();
      if (opened) {
        console.log('[LoginPage] Меню настроек успешно открыто');
        return;
      } else {
        console.warn(`[LoginPage] Меню не открылось после attempt=${attempt}.`);
        if (attempt < maxAttempts) {
          console.log('[LoginPage] Пытаемся найти и кликнуть actionButton ещё раз...');
          // Если регион был strict и элемент не прошёл — отключим строгий пропуск на следующем поиске.
          if (regionStrictRetryRelax && process.env.ACTION_BTN_REGION_STRICT === 'true') {
            console.log('[LoginPage] Ослабляем region strict (ACTION_BTN_REGION_STRICT=false) для следующей попытки');
            process.env.ACTION_BTN_REGION_STRICT = 'false';
          }
        } else {
          // Завершающий дамп
          await this.debugDumpAfterFailedActionButton();
        }
      }
    }
    throw new Error('Меню настроек не открылось после клика actionButton');
  }

  async clickByCenter(element) {
    try {
      const location = await element.getLocation();
      const size = await element.getSize();
      const x = Math.round(location.x + size.width / 2);
      const y = Math.round(location.y + size.height / 2);
      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x, y },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 120 },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ]);
      await browser.releaseActions();
    } catch (e) {
      console.warn('[LoginPage] Ошибка при клике по координатам actionButton:', e.message);
    }
  }

  async isEnvironmentMenuVisible(timeout = 1500) {
    try {
      const el = await $(selectors.productionServerEnvironment);
      await el.waitForDisplayed({ timeout });
      return await el.isDisplayed();
    } catch {
      return false;
    }
  }

  async debugDumpAfterFailedActionButton() {
    try {
      if (process.env.CI) {
        console.log('[LoginPage] DEBUG: Делаем pageSource и screenshot после неудачного открытия меню настроек');
        const xml = await browser.getPageSource();
        if (!process.env.QUIET_UI_XML) console.log(xml);
        const png = await browser.takeScreenshot();
        console.log(`[LoginPage] DEBUG: Скриншот (base64 длина=${png.length})`);
      }
    } catch (e) {
      console.warn('[LoginPage] Не удалось выполнить debugDumpAfterFailedActionButton:', e.message);
    }
  }
  async tapProductionServerEnvironment() {
    await this.click(this.productionServerEnvironment);
  }
  async tapTestServer() {
    await this.click(this.testServer);
  }
  async tapComplexButton() {
    await this.click(this.complexButton);
  }
  async tapRegistrationButton() {
    await this.click(this.registrationButton);
  }
  async tapSubmitRegistrationButton() {
    await this.click(this.submitRegistrationButton);
  }
  async tapConfirmButton() {
    await this.click(this.confirmButton);
  }
  async tapBackButton() {
    await this.click(this.backButtonIcon);
  }
  async tapLogoutButton() {
    await this.click(this.logoutButton);
  }
  async tapStartButton() {
    const candidates = [
      '//android.view.ViewGroup[@content-desc="Начать"]',
      '~Начать',
      '-android uiautomator: new UiSelector().description("Начать")',
    ];
    let buttonElement = null;
    for (const sel of candidates) {
      try {
        const el = $(sel);
        await el.waitForDisplayed({ timeout: 3000 });
        if (await el.isDisplayed()) {
          buttonElement = el;
          console.log(`[LoginPage] Используем селектор для кнопки "Начать": ${sel}`);
          break;
        }
      } catch {}
    }
    if (buttonElement) {
      // Сначала делаем свайпы пока кнопка не станет clickable
      await this.performOnboardingSwipesUntilEnabled(buttonElement);
      
      // Увеличенный timeout для CI
      const clickableTimeout = process.env.CI ? 20000 : 10000;
      console.log(`[LoginPage] Ждём пока кнопка станет clickable (timeout: ${clickableTimeout}ms)...`);
      
      try {
        await browser.waitUntil(
          async () => {
            const clickableAttr = await buttonElement.getAttribute('clickable');
            const clickable = clickableAttr === 'true';
            if (!clickable) console.log('[LoginPage] Кнопка еще не кликабельна, ждём...');
            return clickable;
          },
          {
            timeout: clickableTimeout,
            interval: 500,
            timeoutMsg: `Кнопка "Начать" не стала clickable за ${clickableTimeout}ms после свайпов`,
          },
        );
        console.log('[LoginPage] Кнопка стала clickable, кликаем...');
        await buttonElement.click();
      } catch (timeoutError) {
        console.warn('[LoginPage] Timeout при ожидании clickable, пробуем клик по координатам...');
        const location = await buttonElement.getLocation();
        const size = await buttonElement.getSize();
        const x = location.x + size.width / 2;
        const y = location.y + size.height / 2;
        console.log(`[LoginPage] Координаты клика: x=${x}, y=${y}`);
        // Используем performActions вместо устаревшего touchAction
        await browser.performActions([
          {
            type: 'pointer',
            id: 'finger1',
            parameters: { pointerType: 'touch' },
            actions: [
              { type: 'pointerMove', duration: 0, x, y },
              { type: 'pointerDown', button: 0 },
              { type: 'pause', duration: 100 },
              { type: 'pointerUp', button: 0 },
            ],
          },
        ]);
        await browser.releaseActions();
      }
    } else {
      throw new Error('Кнопка "Начать" не найдена');
    }
  }
  async tapForgotPasswordLink() {
    await this.click(this.forgotPasswordLink);
  }
  async tapSendCodeButton() {
    await this.click(this.sendCodeButton);
  }
  async tapSaveButton() {
    await this.click(this.saveButtonNext);
  }

  async performOnboardingSwipesUntilEnabled(buttonElement) {
    try {
      const { width, height } = await browser.getWindowSize();
      const startX = Math.round(width * 0.8);
      const endX = Math.round(width * 0.2);
      const centerY = Math.round(height * 0.5);
      const maxSwipes = 10; // Увеличено для CI
      const pauseBetweenSwipes = process.env.CI ? 1500 : 800; // Больше времени в CI
      
      console.log(`[LoginPage] Начинаем свайпы онбординга (макс: ${maxSwipes}, пауза: ${pauseBetweenSwipes}ms)`);
      
      for (let i = 1; i <= maxSwipes; i++) {
        // Проверяем clickable через getAttribute (isClickable() не работает на Android/RN!)
        const clickableAttr = await buttonElement.getAttribute('clickable');
        const isClickable = clickableAttr === 'true';
        console.log(`[LoginPage] Свайп ${i}/${maxSwipes}: кнопка clickable=${isClickable}`);
        
        if (isClickable) {
          console.log('[LoginPage] Кнопка стала кликабельной, прекращаем свайпы');
          break;
        }
        
        // Делаем свайп
        await browser.performActions([
          {
            type: 'pointer',
            id: 'finger1',
            parameters: { pointerType: 'touch' },
            actions: [
              { type: 'pointerMove', duration: 0, x: startX, y: centerY },
              { type: 'pointerDown', button: 0 },
              { type: 'pause', duration: 100 },
              { type: 'pointerMove', duration: 500, x: endX, y: centerY },
              { type: 'pointerUp', button: 0 },
            ],
          },
        ]);
        await browser.releaseActions();
        
        // Пауза для отрисовки следующего слайда
        await browser.pause(pauseBetweenSwipes);
      }
      
      // Дополнительная пауза для стабилизации после последнего свайпа
      const stabilizationPause = process.env.CI ? 2000 : 1000;
      console.log(`[LoginPage] Стабилизация после свайпов: ${stabilizationPause}ms`);
      await browser.pause(stabilizationPause);
      
      // Финальная проверка
      const finalClickableAttr = await buttonElement.getAttribute('clickable');
      const finalClickable = finalClickableAttr === 'true';
      console.log(`[LoginPage] Финальное состояние кнопки: clickable=${finalClickable}`);
      
    } catch (error) {
      console.warn('[LoginPage] Ошибка при выполнении свайпов онбординга:', error);
    }
  }
  async setEmail(email) {
    await this.setValue(this.emailInput, email);
  }
  async setPassword(password) {
    await this.setValue(this.passwordInput, password);
  }
  async setConfirmPassword(password) {
    await this.setValue(this.confirmPasswordInput, password);
  }
  async setConfirmationCode(code) {
    await this.setValue(this.confirmationCodeInput, code);
  }
  async setEmailForgot(email) {
    await this.setValue(this.emailInputFieldForgot, email);
  }
  async setVerificationCode(code) {
    await this.setValue(this.verificationCodeInput, code);
  }
  async setNewPassword(password) {
    await this.setValue(this.newPasswordInput, password);
  }
  async setConfirmNewPassword(password) {
    await this.setValue(this.confirmNewPasswordInput, password);
  }
  async loginWithCredentials(email, password) {
    await this.setValue(this.emailInputField, email);
    await this.setValue(this.passwordInputLogin, password);
    await this.click(this.loginButton);
    await browser.pause(5000);
  }
  async findStartButton(timeout = 5000) {
    const candidates = [
      '//android.view.ViewGroup[@content-desc="Начать"]',
      '~Начать',
      '-android uiautomator: new UiSelector().description("Начать")',
    ];
    for (const sel of candidates) {
      try {
        const visible = await this.isElementDisplayed(sel, timeout / candidates.length);
        if (visible) {
          console.log(`[LoginPage] Кнопка "Начать" найдена селектором: ${sel}`);
          return true;
        }
      } catch {}
    }
    return false;
  }
  async scrollAndTapLogout(direction = 'up') {
    const logoutFound = await this.scrollAndClick('~Выйти', direction, true);
    if (logoutFound) {
      try {
        await browser.waitUntil(
          async () => {
            try {
              const regBtn = await $('~Регистрация');
              const loginBtn = await $('//android.view.ViewGroup[@content-desc="Войти"]');
              return (await regBtn.isDisplayed()) || (await loginBtn.isDisplayed());
            } catch {
              return false;
            }
          },
          { timeout: 8000, interval: 400, timeoutMsg: 'Не удалось подтвердить выход из системы' },
        );
      } catch (error) {
        console.log('[LoginPage] Предупреждение: не удалось подтвердить выход:', error.message);
      }
    } else {
      throw new Error('[LoginPage] Не удалось найти кнопку Выйти');
    }
  }
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(LoginPage.prototype, name, {
    get() {
      if (
        ['emailInput', 'passwordInput', 'confirmPasswordInput', 'confirmationCodeInput'].includes(
          name,
        )
      ) {
        return $(selector).$('android.widget.EditText');
      }
      return $(selector);
    },
  });
}

export default new LoginPage();
