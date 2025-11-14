import BasePage from './BasePage.js';
import { $ } from '@wdio/globals';

// Глобальная переменная для отслеживания состояния полей авторизации
let credentialsFilledFromPreviousTest = false;

const selectors = {
  actionButton: 'android=new UiSelector().resourceId("gear-env")',
  productionServerEnvironment: 'android=new UiSelector().resourceId("container-env_id")',
  testServer: '~Тестовый сервер',
  complexButton: 'android=new UiSelector().resourceId("back-button")',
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
  forgotPasswordLink: '~Забыли пароль?',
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
  profileButton: 'android=new UiSelector().className("android.view.ViewGroup").instance(18)',
  editProfileButton: 'android=new UiSelector().descriptionContains("").index(2).className("android.view.ViewGroup")',
  logoutButton: '~Выйти',
  startButton: '//android.view.ViewGroup[@content-desc="Начать"]',
  
  // ===== ЭКРАН "ПРИДУМАЙТЕ КОД ДОСТУПА" =====
  accessCodeTitle: 'android=new UiSelector().text("Придумайте код доступа")',
  pinDigit1: 'android=new UiSelector().description("1")',
  pinDigit2: 'android=new UiSelector().description("2")',
  pinDigit3: 'android=new UiSelector().description("3")',
  pinDigit4: 'android=new UiSelector().description("4")',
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
    // ✅ Проверяем что форма регистрации открылась
    await this.waitForElement(this.emailInput, 5000);
    console.log('[LoginPage.tapRegistrationButton] ✅ Форма регистрации открыта');
  }
  async tapSubmitRegistrationButton() {
    await this.click(this.submitRegistrationButton);
    // ✅ Проверяем что экран ввода кода подтверждения открылся
    await this.waitForElement(this.confirmationCodeInput, 10000);
    console.log('[LoginPage.tapSubmitRegistrationButton] ✅ Экран ввода кода открыт');
  }
  async tapConfirmButton() {
    await this.click(this.confirmButton);
  }
  async tapProfileButton() {
    await this.click(this.profileButton);
    // ✅ Проверяем что профиль открылся (кнопка редактирования видна сразу)
    await this.waitForElement(this.editProfileButton, 5000);
    console.log('[LoginPage.tapProfileButton] ✅ Профиль открыт');
  }
  async tapEditProfileButton() {
    await this.click(this.editProfileButton);
  }
  async tapLogoutButton() {
    await this.click(this.logoutButton);
  }
  async tapStartButton() {
    const buttonElement = await this.getStartButtonElement();
    if (buttonElement) {
      await buttonElement.click();
      return true;
    }
    return false;
  }

  async getStartButtonElement() {
    // Ищем только кнопку с content-desc "Начать"
    const selector = '//android.view.ViewGroup[@content-desc="Начать"]';
    try {
      const el = $(selector);
      // Не используем waitForDisplayed - проверяем сразу
      const exists = await el.isExisting();
      if (exists) {
        const displayed = await el.isDisplayed();
        if (displayed) {
          // Проверяем, что это не кнопка "Далее"
          const desc = await el.getAttribute('content-desc');
          if (desc === 'Начать') {
            return el;
          }
        }
      }
    } catch {}
    return null;
  }

  async isStartButtonActive() {
    const buttonElement = await this.getStartButtonElement();
    if (!buttonElement) return false;
    const clickableAttr = await buttonElement.getAttribute('clickable');
    return clickableAttr === 'true';
  }

  async performOnboardingWaitForStartButton(timeout = 30000, interval = 200) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        // Ищем кнопку напрямую без дополнительных ожиданий
        const selector = '//android.view.ViewGroup[@content-desc="Начать"]';
        const el = await $(selector);
        
        // Проверяем существование и видимость
        const exists = await el.isExisting();
        if (exists) {
          const displayed = await el.isDisplayed();
          if (displayed) {
            // Пытаемся кликнуть СРАЗУ, пока элемент не стал stale
            try {
              await el.click();
              console.log('[LoginPage] Кнопка "Начать" найдена и нажата');
              return true;
            } catch (clickErr) {
              // Если stale element или элемент исчез - просто продолжаем цикл
              if (clickErr.message.includes('stale element') || clickErr.message.includes('not found')) {
                console.log('[LoginPage] Элемент стал stale или исчез, повторяем попытку...');
              } else {
                throw clickErr;
              }
            }
          }
        }
      } catch (err) {
        // Логируем только неожиданные ошибки
        if (!err.message.includes('not found') && !err.message.includes('stale element')) {
          console.log(`[LoginPage] Ошибка при поиске/клике кнопки "Начать": ${err.message}`);
        }
      }
      await browser.pause(interval);
    }
    return false;
  }

  async getNextButtonElement() {
    const selector = '//android.view.ViewGroup[@content-desc="Далее"]';
    try {
      const el = $(selector);
      await el.waitForDisplayed({ timeout: 1000 });
      if (await el.isDisplayed()) {
        const desc = await el.getAttribute('content-desc');
        if (desc === 'Далее') {
          return el;
        }
      }
    } catch {}
    return null;
  }

  async swipeOnboarding() {
    const { width, height } = await browser.getWindowSize();
    const startX = Math.round(width * 0.8);
    const endX = Math.round(width * 0.2);
    const centerY = Math.round(height * 0.5);
    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: startX, y: centerY },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 100 },
          { type: 'pointerMove', duration: 250, x: endX, y: centerY }, // Быстрее
          { type: 'pointerUp', button: 0 },
        ],
      },
    ]);
    await browser.releaseActions();
    await browser.pause(200); // ОПТИМИЗИРОВАНО: 200ms вместо 300ms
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
      const maxSwipes = 5; // ОПТИМИЗИРОВАНО: 5 вместо 10 свайпов (обычно хватает 3-4)
      const pauseBetweenSwipes = process.env.CI ? 1000 : 500; // Уменьшено для быстрого прохода
      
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
              { type: 'pointerMove', duration: 300, x: endX, y: centerY }, // Быстрый свайп
              { type: 'pointerUp', button: 0 },
            ],
          },
        ]);
        await browser.releaseActions();
        
        // Пауза для отрисовки следующего слайда
        await browser.pause(pauseBetweenSwipes);
      }
      
      // Дополнительная пауза для стабилизации после последнего свайпа
      const stabilizationPause = process.env.CI ? 1500 : 700; // Уменьшено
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
  async tapLoginButton() {
    await this.click(this.loginButton);
  }
  async loginWithCredentials(email, password, options = {}) {
    const { forceInput = false } = options;
    
    // Вводим данные только если:
    // 1. forceInput = true (принудительный ввод для первого теста авторизации или после смены пароля)
    // 2. credentialsFilledFromPreviousTest = false (предыдущий тест не был успешен)
    if (forceInput || !credentialsFilledFromPreviousTest) {
      console.log('[LoginPage] Ввод email и пароля (поля пустые или требуется обновление)');
      await this.setValue(this.emailInputField, email);
      await this.setValue(this.passwordInputLogin, password);
      credentialsFilledFromPreviousTest = true; // Помечаем что заполнили
    } else {
      console.log('[LoginPage] Пропуск ввода email/password (данные остались с предыдущего теста)');
    }
    
    await this.click(this.loginButton);
    await driver.pause(2000);
  }
  
  // Метод для сброса состояния (вызывать когда нужен принудительный ввод)
  resetCredentialsState() {
    credentialsFilledFromPreviousTest = false;
    console.log('[LoginPage] Сброс состояния полей авторизации');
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

  // ===== МЕТОДЫ ДЛЯ ЭКРАНА "ПРИДУМАЙТЕ КОД ДОСТУПА" =====
  
  async isAccessCodeScreenDisplayed() {
    try {
      await this.accessCodeTitle.waitForDisplayed({ timeout: 5000 });
      return await this.accessCodeTitle.isDisplayed();
    } catch {
      return false;
    }
  }

  async enterPinCode(pin = '1234') {
    console.log(`[LoginPage] Вводим PIN-код: ${pin}`);
    
    // Вводим каждую цифру с паузой
    for (let i = 0; i < pin.length; i++) {
      const digit = pin[i];
      const digitSelector = `pinDigit${digit}`;
      
      if (this[digitSelector]) {
        await this.click(this[digitSelector]);
        console.log(`[LoginPage] Нажата цифра: ${digit}`);
        await driver.pause(200); // ОПТИМИЗИРОВАНО: 200ms между цифрами (было 500ms)
      } else {
        throw new Error(`[LoginPage] Селектор для цифры ${digit} не найден`);
      }
    }
  }

  async setupAccessCode(pin = '1234') {
    // Проверяем что мы на экране создания кода доступа
    const isAccessCodeScreen = await this.isAccessCodeScreenDisplayed();
    if (!isAccessCodeScreen) {
      throw new Error('[LoginPage] Экран "Придумайте код доступа" не найден');
    }

    console.log('[LoginPage] Настройка кода доступа...');
    
    // Первый ввод PIN-кода
    console.log('[LoginPage] Первый ввод PIN-кода');
    await this.enterPinCode(pin);
    
    // Пауза между первым и вторым вводом
    await driver.pause(1000);  // ОПТИМИЗИРОВАНО: 1000ms вместо 2000ms
    
    // Второй ввод PIN-кода (подтверждение)
    console.log('[LoginPage] Подтверждение PIN-кода');
    await this.enterPinCode(pin);
    
    console.log('[LoginPage] Код доступа установлен успешно');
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
