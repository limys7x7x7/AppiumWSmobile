/**
 * SupportWebHelper - Помощник для работы с веб-интерфейсом поддержки
 * Используется для проверки получения сообщений от пользователей в мобильном приложении
 */

import fs from 'fs';
import allure from '@wdio/allure-reporter';

class SupportWebHelper {
  constructor() {
    this.baseUrl = 'https://support.testing.whiteswan.finance';
    this.page = null;
    this.context = null;
    this.videoPath = null;
  }

  /**
   * Инициализация браузера с записью видео
   * @param {Object} browser - Playwright browser instance
   */
  async initBrowser(browser) {
    console.log('[SupportWebHelper] Инициализация браузера с записью...');
    
    // Создаем контекст с записью видео
    this.context = await browser.newContext({
      recordVideo: {
        dir: './allure-results/videos/',
        size: { width: 1280, height: 720 }
      },
      viewport: { width: 1280, height: 720 }
    });
    
    // Создаем новую страницу
    this.page = await this.context.newPage();
    
    console.log('[SupportWebHelper] ✅ Браузер инициализирован');
  }

  /**
   * Авторизация на сайте поддержки
   * @param {Object} browser - Playwright browser instance
   * @param {string} email - Email для входа
   * @param {string} password - Пароль для входа
   */
  async login(browser, email, password) {
    console.log('[SupportWebHelper] Открытие страницы поддержки...');
    
    // Инициализируем браузер с записью
    await this.initBrowser(browser);
    
    try {
      // Переходим на сайт
      await this.page.goto(this.baseUrl, { waitUntil: 'networkidle', timeout: 30000 });
      console.log('[SupportWebHelper] Страница загружена');
      await this.takeScreenshot('01-homepage.png');
      
      // Нажимаем кнопку "Войти"
      await this.page.click('#login-button');
      console.log('[SupportWebHelper] Клик по кнопке "Войти"');
      
      // Ждем появления модального окна
      await this.page.waitForSelector('#login-email', { timeout: 5000 });
      console.log('[SupportWebHelper] Модальное окно входа открыто');
      await this.takeScreenshot('02-login-modal.png');
      
      // Заполняем email
      await this.page.fill('#login-email', email);
      console.log(`[SupportWebHelper] Email введен: ${email}`);
      
      // Заполняем пароль
      await this.page.fill('#login-password', password);
      console.log('[SupportWebHelper] Пароль введен');
      await this.takeScreenshot('03-credentials-filled.png');
      
      // Нажимаем кнопку "Войти"
      await this.page.click('#login-submit');
      console.log('[SupportWebHelper] Отправка формы входа...');
      
      // Ждем загрузки после входа
      await this.page.waitForLoadState('networkidle', { timeout: 30000 });
      console.log('[SupportWebHelper] Ожидание полной загрузки интерфейса...');
      await this.page.waitForTimeout(5000); // Пауза 5 секунд для полной загрузки
      console.log('[SupportWebHelper] ✅ Авторизация выполнена успешно');
      await this.takeScreenshot('04-logged-in.png');
      
    } catch (error) {
      console.error(`[SupportWebHelper] ❌ Ошибка авторизации: ${error.message}`);
      await this.takeScreenshot('error-login.png');
      throw error;
    }
  }

  /**
   * Проверка наличия непривязанных контактов (новых сообщений)
   * @returns {Promise<number>} Количество непривязанных контактов
   */
  async getUnassignedChatsCount() {
    console.log('[SupportWebHelper] Проверка непривязанных контактов...');
    
    try {
      // Ищем кнопку "Контакты без привязки"
      const unassignedButton = await this.page.waitForSelector(
        '.style-module__header__unassigned-button--BO5mC',
        { timeout: 10000 }
      );
      
      await this.page.waitForTimeout(1000); // Пауза после загрузки
      await this.takeScreenshot('05-unassigned-button.png');
      
      // Получаем счетчик сообщений
      const countElement = await unassignedButton.$('.style-module__unassigned-button__chats-count--TB3pf');
      
      if (!countElement) {
        console.log('[SupportWebHelper] Счетчик не найден - нет новых сообщений');
        return 0;
      }
      
      const countText = await countElement.textContent();
      const count = parseInt(countText, 10);
      
      console.log(`[SupportWebHelper] ✅ Найдено непривязанных контактов: ${count}`);
      return count;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка при проверке контактов: ${error.message}`);
      await this.takeScreenshot('error-check-contacts.png');
      return 0;
    }
  }

  /**
   * Открывает окно непривязанных чатов
   * @returns {Promise<boolean>} true если окно открыто успешно
   */
  async openUnassignedChatsWindow() {
    console.log('[SupportWebHelper] Открытие окна непривязанных чатов...');
    
    try {
      // Нажимаем на кнопку "Контакты без привязки"
      await this.page.click('.style-module__header__unassigned-button--BO5mC');
      console.log('[SupportWebHelper] Клик по кнопке "Контакты без привязки"');
      
      await this.page.waitForTimeout(1000); // Пауза после клика
      
      // Ждем появления окна со списком сообщений
      await this.page.waitForSelector('.style-module__requestWindowWrapper--sJ1lt', { timeout: 10000 });
      await this.page.waitForTimeout(1000); // Пауза после загрузки окна
      await this.takeScreenshot('06-unassigned-chats-window.png');
      
      console.log('[SupportWebHelper] ✅ Окно непривязанных чатов открыто');
      return true;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка открытия окна: ${error.message}`);
      await this.takeScreenshot('error-open-window.png');
      return false;
    }
  }

  /**
   * Находит сообщение пользователя по email
   * @param {string} userEmail - Email пользователя
   * @param {string} messageText - Текст сообщения (опционально, не используется для поиска)
   * @returns {Promise<Object|null>} Объект с найденным элементом или null
   */
  async findUserMessage(userEmail, messageText) {
    console.log(`[SupportWebHelper] Поиск сообщения от ${userEmail}`);
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед поиском
      await this.takeScreenshot('07-searching-message.png');
      
      // Ищем все записи в окне непривязанных чатов
      const entries = await this.page.$$('.style-module__requestWindowEntry--QQ0LY');
      console.log(`[SupportWebHelper] Найдено записей: ${entries.length}`);
      
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        
        // Получаем email из заголовка
        const emailElement = await entry.$('.style-module__requestWindowHeader--F3dwc');
        const emailRaw = emailElement ? await emailElement.textContent() : '';
        const email = emailRaw.trim(); // Убираем пробелы
        
        // Получаем текст сообщения (может быть пустым для картинок)
        const messageElement = await entry.$('.style-module__requestWindowText--kt88z');
        const message = messageElement ? await messageElement.textContent() : '';
        
        console.log(`[SupportWebHelper] Проверка записи #${i + 1}: email="${email}", message="${message}"`);
        console.log(`[SupportWebHelper] Ищем: "${userEmail}", найден: "${email}", совпадение: ${email === userEmail}`);
        
        // Ищем только по email (текст может отсутствовать если отправлена картинка)
        if (email === userEmail) {
          console.log('[SupportWebHelper] ✅ Сообщение найдено!');
          await this.page.waitForTimeout(1000); // Пауза после нахождения
          await this.takeScreenshot('08-message-found.png');
          return { entry, email, message };
        }
      }
      
      console.log('[SupportWebHelper] ❌ Сообщение не найдено');
      await this.takeScreenshot('09-message-not-found.png');
      return null;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка поиска сообщения: ${error.message}`);
      await this.takeScreenshot('error-find-message.png');
      return null;
    }
  }

  /**
   * Принимает сообщение (нажимает кнопку "Принять")
   * @param {Object} messageEntry - Элемент записи с сообщением
   * @returns {Promise<boolean>} true если сообщение принято успешно
   */
  async acceptMessage(messageEntry) {
    console.log('[SupportWebHelper] Принятие сообщения...');
    
    try {
      // Находим кнопку "Принять" внутри записи
      const acceptButton = await messageEntry.entry.$('.style-module__submit--OhX0B');
      
      if (!acceptButton) {
        console.log('[SupportWebHelper] ❌ Кнопка "Принять" не найдена');
        await this.takeScreenshot('error-accept-button.png');
        return false;
      }
      
      await this.page.waitForTimeout(1000); // Пауза перед кликом
      
      // Нажимаем кнопку
      await acceptButton.click();
      console.log('[SupportWebHelper] Клик по кнопке "Принять"');
      
      // Ждем обработки
      await this.page.waitForTimeout(2000); // Пауза после клика для обработки
      await this.takeScreenshot('10-message-accepted.png');
      
      console.log('[SupportWebHelper] ✅ Сообщение принято');
      return true;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка принятия сообщения: ${error.message}`);
      await this.takeScreenshot('error-accept-message.png');
      return false;
    }
  }

  /**
   * Принимает запрос технической поддержки (нажимает кнопку "Принять" в окне запроса)
   * @returns {Promise<boolean>} true если запрос принят успешно
   */
  async acceptRequest() {
    console.log('[SupportWebHelper] Принятие запроса технической поддержки...');

    try {
      await this.page.waitForTimeout(1000); // Пауза перед действием

      // ✅ Ждем появления текста "Запрос технической поддержки" (стабильный селектор)
      await this.page.waitForSelector('text=Запрос технической поддержки', { timeout: 10000 });
      console.log('[SupportWebHelper] Окно запроса появилось');
      await this.takeScreenshot('08-request-window.png');

      // ✅ Находим кнопку "Принять" по тексту (стабильный селектор)
      const acceptButton = await this.page.getByRole('button', { name: 'Принять' });

      if (!acceptButton) {
        console.log('[SupportWebHelper] ❌ Кнопка "Принять" не найдена');
        await this.takeScreenshot('error-accept-button.png');
        return false;
      }

      // Нажимаем кнопку
      await acceptButton.click();
      console.log('[SupportWebHelper] Клик по кнопке "Принять"');

      // Ждем обработки запроса
      await this.page.waitForTimeout(2000); // Пауза после клика для обработки
      await this.takeScreenshot('09-request-accepted.png');

      console.log('[SupportWebHelper] ✅ Запрос принят');
      return true;

    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка принятия запроса: ${error.message}`);
      await this.takeScreenshot('error-accept-request.png');
      return false;
    }
  }

  /**
   * Закрывает окно непривязанных чатов
   * @returns {Promise<boolean>} true если окно закрыто успешно
   */
  async closeUnassignedChatsWindow() {
    console.log('[SupportWebHelper] Закрытие окна непривязанных чатов...');
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед закрытием
      
      // Находим кнопку "Закрыть" (может отсутствовать)
      const closeButton = await this.page.$('.style-module__requestWindowCloseButton--_MgNf button');
      
      if (!closeButton) {
        console.log('[SupportWebHelper] ⚠️ Кнопка "Закрыть" не найдена, пропускаем');
        await this.takeScreenshot('11-no-close-button.png');
        return true; // Не ошибка, просто кнопки нет
      }
      
      await closeButton.click();
      console.log('[SupportWebHelper] Клик по кнопке "Закрыть"');
      
      // Ждем закрытия окна
      await this.page.waitForTimeout(1000);
      await this.takeScreenshot('11-window-closed.png');
      
      console.log('[SupportWebHelper] ✅ Окно закрыто');
      return true;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка закрытия окна: ${error.message}`);
      await this.takeScreenshot('error-close-window.png');
      return false;
    }
  }

  /**
   * Находит пользователя в списке контактов по email
   * @param {string} userEmail - Email пользователя для поиска
   * @returns {Promise<Object|null>} Объект с найденным элементом или null
   */
  async findUserInContactList(userEmail) {
    console.log(`[SupportWebHelper] Поиск пользователя в списке контактов: ${userEmail}`);
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед поиском
      await this.takeScreenshot('13-contact-list.png');
      
      // Ждем появления списка контактов
      await this.page.waitForSelector('.style-module__scroll-contacts--mcNU9', { timeout: 10000 });
      
      // Получаем все контакты из списка
      const contacts = await this.page.$$('.style-module__contact--plD9n');
      console.log(`[SupportWebHelper] Найдено контактов в списке: ${contacts.length}`);
      
      for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        
        // Получаем текст контакта (содержит имя и email)
        const nameElement = await contact.$('.style-module__name--q745I');
        const nameText = nameElement ? await nameElement.textContent() : '';
        
        console.log(`[SupportWebHelper] Проверка контакта #${i + 1}: "${nameText}"`);
        
        // Проверяем, содержит ли текст искомый email
        if (nameText.includes(userEmail)) {
          console.log('[SupportWebHelper] ✅ Пользователь найден в списке!');
          await this.page.waitForTimeout(1000); // Пауза после нахождения
          await this.takeScreenshot('14-user-found-in-list.png');
          return { contact, email: userEmail };
        }
      }
      
      console.log('[SupportWebHelper] ❌ Пользователь не найден в списке');
      await this.takeScreenshot('15-user-not-found-in-list.png');
      return null;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка поиска пользователя: ${error.message}`);
      await this.takeScreenshot('error-find-user.png');
      return null;
    }
  }

  /**
   * Открывает чат с пользователем (клик по контакту)
   * @param {Object} contactEntry - Элемент контакта из списка
   * @returns {Promise<boolean>} true если чат открыт успешно
   */
  async openUserChat(contactEntry) {
    console.log('[SupportWebHelper] Открытие чата с пользователем...');
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед кликом
      
      // Кликаем по элементу контакта (li)
      await contactEntry.contact.click();
      console.log('[SupportWebHelper] Клик по контакту');
      
      // Ждем открытия чата
      await this.page.waitForTimeout(2000); // Пауза для загрузки чата
      await this.takeScreenshot('16-chat-opened.png');
      
      console.log('[SupportWebHelper] ✅ Чат открыт');
      return true;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка открытия чата: ${error.message}`);
      await this.takeScreenshot('error-open-user-chat.png');
      return false;
    }
  }

  /**
   * Проверяет наличие сообщения от пользователя в открытом чате
   * @param {string} expectedMessage - Ожидаемый текст сообщения
   * @returns {Promise<boolean>} true если сообщение найдено
   */
  async verifyUserMessageInChat(expectedMessage) {
    console.log(`[SupportWebHelper] Проверка сообщения в чате: "${expectedMessage}"`);
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед проверкой
      await this.takeScreenshot('17-checking-message.png');
      
      // Ищем сообщения пользователя (класс not-my означает "не мои", т.е. от пользователя)
      const userMessages = await this.page.$$('li.sc-bFQvPF.not-my .text');
      console.log(`[SupportWebHelper] Найдено сообщений от пользователя: ${userMessages.length}`);
      
      for (let i = 0; i < userMessages.length; i++) {
        const messageText = await userMessages[i].textContent();
        console.log(`[SupportWebHelper] Сообщение #${i + 1}: "${messageText}"`);
        
        if (messageText === expectedMessage) {
          console.log('[SupportWebHelper] ✅ Сообщение найдено в чате!');
          await this.takeScreenshot('18-message-verified.png');
          return true;
        }
      }
      
      console.log('[SupportWebHelper] ❌ Сообщение не найдено в чате');
      await this.takeScreenshot('19-message-not-found.png');
      return false;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка проверки сообщения: ${error.message}`);
      await this.takeScreenshot('error-verify-chat-message.png');
      return false;
    }
  }

  /**
   * Отправляет ответное сообщение в чат
   * @param {string} replyMessage - Текст ответного сообщения
   * @returns {Promise<boolean>} true если сообщение отправлено успешно
   */
  async sendReplyMessage(replyMessage) {
    console.log(`[SupportWebHelper] Отправка ответа в чат: "${replyMessage}"`);
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед вводом
      
      // Находим поле ввода сообщения
      const messageInput = await this.page.$('#chat-textarea');
      
      if (!messageInput) {
        console.log('[SupportWebHelper] ❌ Поле ввода сообщения не найдено');
        await this.takeScreenshot('error-message-input.png');
        return false;
      }
      
      // Вводим текст сообщения
      await messageInput.fill(replyMessage);
      console.log('[SupportWebHelper] Текст введен');
      await this.page.waitForTimeout(1000); // Пауза после ввода
      await this.takeScreenshot('20-reply-typed.png');
      
      // Находим и нажимаем кнопку отправки
      const sendButton = await this.page.$('button[type="submit"].sc-kyPHdB');
      
      if (!sendButton) {
        console.log('[SupportWebHelper] ❌ Кнопка отправки не найдена');
        await this.takeScreenshot('error-send-button.png');
        return false;
      }
      
      await sendButton.click();
      console.log('[SupportWebHelper] Клик по кнопке отправки');
      
      // Ждем отправки сообщения
      await this.page.waitForTimeout(2000); // Пауза для отправки
      await this.takeScreenshot('21-reply-sent.png');
      
      console.log('[SupportWebHelper] ✅ Ответ отправлен');
      return true;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка отправки ответа: ${error.message}`);
      await this.takeScreenshot('error-send-reply.png');
      return false;
    }
  }

  /**
   * Проверяет наличие ответного сообщения от саппорта в чате
   * @param {string} expectedReply - Ожидаемый текст ответа
   * @returns {Promise<boolean>} true если ответ найден
   */
  async verifySupportReplyInChat(expectedReply) {
    console.log(`[SupportWebHelper] Проверка ответа саппорта в чате: "${expectedReply}"`);
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед проверкой
      await this.takeScreenshot('22-checking-reply.png');
      
      // Ищем сообщения от саппорта (класс my означает "мои", т.е. от саппорта)
      const supportMessages = await this.page.$$('li.sc-bFQvPF.my .text');
      console.log(`[SupportWebHelper] Найдено сообщений от саппорта: ${supportMessages.length}`);
      
      for (let i = 0; i < supportMessages.length; i++) {
        const messageText = await supportMessages[i].textContent();
        console.log(`[SupportWebHelper] Сообщение саппорта #${i + 1}: "${messageText}"`);
        
        if (messageText === expectedReply) {
          console.log('[SupportWebHelper] ✅ Ответ саппорта найден в чате!');
          await this.takeScreenshot('23-reply-verified.png');
          return true;
        }
      }
      
      console.log('[SupportWebHelper] ❌ Ответ саппорта не найден в чате');
      await this.takeScreenshot('24-reply-not-found.png');
      return false;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка проверки ответа: ${error.message}`);
      await this.takeScreenshot('error-verify-reply.png');
      return false;
    }
  }

  /**
   * Выходит из чата (нажимает кнопку "Выйти из чата")
   * @returns {Promise<boolean>} true если вышли успешно
   */
  async exitChat() {
    console.log('[SupportWebHelper] Выход из чата...');
    
    try {
      await this.page.waitForTimeout(1000); // Пауза перед выходом
      
      // Находим кнопку "Выйти из чата" (класс sc-dlqFnW hfLaxY)
      const exitButton = await this.page.$('button.sc-dlqFnW.hfLaxY');
      
      if (!exitButton) {
        console.log('[SupportWebHelper] ❌ Кнопка "Выйти из чата" не найдена');
        await this.takeScreenshot('error-exit-button.png');
        return false;
      }
      
      // Нажимаем кнопку
      await exitButton.click();
      console.log('[SupportWebHelper] Клик по кнопке "Выйти из чата"');
      
      await this.page.waitForTimeout(1500); // Пауза после выхода
      await this.takeScreenshot('24-chat-exited.png');
      
      console.log('[SupportWebHelper] ✅ Вышли из чата');
      return true;
      
    } catch (error) {
      console.log(`[SupportWebHelper] ❌ Ошибка выхода из чата: ${error.message}`);
      await this.takeScreenshot('error-exit-chat.png');
      return false;
    }
  }

  /**
   * Закрывает страницу и сохраняет видео
   */
  async close() {
    try {
      if (this.page) {
        await this.takeScreenshot('25-final-state.png');
        
        // Сохраняем путь к видео перед закрытием страницы
        this.videoPath = await this.page.video()?.path();
        
        await this.page.close();
        console.log('[SupportWebHelper] Страница закрыта');
      }
      
      if (this.context) {
        // Закрываем контекст - это автоматически сохранит видео
        await this.context.close();
        console.log('[SupportWebHelper] Контекст закрыт, видео сохранено');
        
        // Прикрепляем видео к Allure отчету
        if (this.videoPath && fs.existsSync(this.videoPath)) {
          const videoBuffer = fs.readFileSync(this.videoPath);
          allure.addAttachment(
            'Видео работы с сайтом поддержки',
            videoBuffer,
            'video/webm'
          );
          console.log('[SupportWebHelper] ✅ Видео прикреплено к отчету');
        }
      }
    } catch (error) {
      console.error(`[SupportWebHelper] Ошибка при закрытии: ${error.message}`);
    }
  }

  /**
   * Делает скриншот текущей страницы и сохраняет в allure-results
   * @param {string} filename - Имя файла для сохранения
   */
  async takeScreenshot(filename) {
    if (this.page) {
      try {
        const screenshotPath = `./allure-results/attachments/${filename}`;
        const screenshot = await this.page.screenshot({ fullPage: true });
        
        // Сохраняем в файл
        fs.writeFileSync(screenshotPath, screenshot);
        
        // Прикрепляем к Allure отчету
        allure.addAttachment(
          `Скриншот: ${filename}`,
          screenshot,
          'image/png'
        );
        
        console.log(`[SupportWebHelper] Скриншот сохранен и прикреплен: ${filename}`);
      } catch (error) {
        console.error(`[SupportWebHelper] Ошибка создания скриншота: ${error.message}`);
      }
    }
  }
}

export default new SupportWebHelper();
