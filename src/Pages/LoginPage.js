import BasePage from './BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {
  actionButton: [
    '(//android.widget.FrameLayout[@resource-id="android:id/content"]//android.widget.ScrollView[1]//android.view.ViewGroup[@clickable="true"])[1]',
    '//android.widget.ScrollView[1]//android.view.ViewGroup[@index="1" and @clickable="true"]',
    '-android uiautomator: new UiSelector().className("android.view.ViewGroup").instance(11)',
    '//android.widget.FrameLayout[@resource-id="android:id/content"]/android.widget.FrameLayout/android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup[2]/android.view.ViewGroup/android.widget.ScrollView/android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup/android.widget.ScrollView/android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup[2]',
    '-android uiautomator: new UiSelector().className("android.view.ViewGroup").clickable(true).instance(1)',
    '-android uiautomator: new UiSelector().className("android.view.ViewGroup").instance(16)',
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
  async findActionButton(timeout = 8000) {
    const candidates = Array.isArray(selectors.actionButton)
      ? selectors.actionButton
      : [selectors.actionButton];
    
    for (const selector of candidates) {
      try {
        const element = await $(selector);
        await element.waitForDisplayed({ timeout: 2000 });
        if (await element.isDisplayed()) {
          console.log(`[LoginPage] actionButton найдена селектором: ${selector}`);
          return { found: true, selector, element };
        }
      } catch {}
    }
    return { found: false, selector: null, element: null };
  }

  async tapActionButton() {
    const result = await this.findActionButton();
    if (result.found) {
      await result.element.click();
    } else {
      throw new Error('actionButton not found with any selector');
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
