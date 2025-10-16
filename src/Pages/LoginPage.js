import BasePage from './BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {
  actionButton:
    '-android uiautomator: new UiSelector().className("com.horcrux.svg.SvgView").instance(0)',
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
  backButtonIcon: 'android=new UiSelector().className("android.view.ViewGroup").instance(13)',
  logoutButton: '~Выйти',
  startButton: '//android.view.ViewGroup[@content-desc="Начать"]',
};

class LoginPage extends BasePage {
  async tapActionButton() {
    await this.click(this.actionButton);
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
      await this.performOnboardingSwipesUntilEnabled(buttonElement);
      try {
        await browser.waitUntil(
          async () => {
            const enabled = await buttonElement.isEnabled();
            if (!enabled) console.log('[LoginPage] Кнопка еще не активна...');
            return enabled;
          },
          {
            timeout: 10000,
            interval: 500,
            timeoutMsg: 'Кнопка "Начать" не стала активной за 10 секунд после свайпов',
          },
        );
        await buttonElement.click();
      } catch (timeoutError) {
        const location = await buttonElement.getLocation();
        const size = await buttonElement.getSize();
        const x = location.x + size.width / 2;
        const y = location.y + size.height / 2;
        await browser.touchAction([{ action: 'tap', x, y }]);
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
      const maxSwipes = 5;
      for (let i = 1; i <= maxSwipes; i++) {
        const isEnabled = await buttonElement.isEnabled();
        if (isEnabled) break;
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
        await browser.pause(800);
      }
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
          // Проверяем, что кнопка не только видна, но и активна (enabled)
          const element = await $(sel);
          const enabled = await element.isEnabled();
          console.log(`[LoginPage] Кнопка "Начать" найдена селектором: ${sel}, enabled=${enabled}`);
          if (enabled) {
            return true;
          } else {
            console.log(`[LoginPage] Кнопка "Начать" найдена, но disabled - ждем активации (онбординг не завершен)`);
            // Продолжаем поиск - может быть другой селектор вернет enabled элемент
          }
        }
      } catch {}
    }
    return false;
  }
  
  async swipeOnboardingSlides(maxSwipes = 5) {
    console.log('[LoginPage] Свайпаем онбординг слайды...');
    const { width, height } = await driver.getWindowRect();
    const startX = Math.floor(width * 0.8);
    const endX = Math.floor(width * 0.2);
    const y = Math.floor(height * 0.5);
    
    for (let i = 0; i < maxSwipes; i++) {
      console.log(`[LoginPage] Свайп ${i + 1}/${maxSwipes}`);
      await driver.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x: startX, y: y },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 100 },
            { type: 'pointerMove', duration: 300, x: endX, y: y },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ]);
      await driver.pause(500);
      
      // Проверяем, активна ли кнопка после свайпа
      try {
        const startBtn = await $('~Начать');
        if (await startBtn.isDisplayed() && await startBtn.isEnabled()) {
          console.log(`[LoginPage] Кнопка "Начать" стала активной после ${i + 1} свайпов`);
          return true;
        }
      } catch {}
    }
    console.log('[LoginPage] Завершили свайпы, кнопка все еще не активна');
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
