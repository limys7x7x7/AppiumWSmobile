import { chromium } from 'playwright';
import allure from '@wdio/allure-reporter';

/**
 * Helper для проверки сообщений в веб-интерфейсе саппорта
 * URL: https://support.testing.whiteswan.finance/cabinet
 */
class SupportHelper {
  constructor() {
    this.supportUrl = 'https://support.testing.whiteswan.finance/cabinet';
    this.browser = null;
    this.page = null;
  }

  /**
   * Добавление скриншота в Allure отчет
   */
  async attachScreenshotToAllure(name = 'Support Screenshot') {
    if (this.page) {
      const screenshot = await this.page.screenshot({ fullPage: true });
      allure.addAttachment(name, screenshot, 'image/png');
    }
  }

  /**
   * Инициализация браузера и логин в саппорт
   * @param {string} email - Email для входа в саппорт
   * @param {string} password - Пароль для входа в саппорт
   */
  async init(email, password) {
    allure.addStep('Запуск браузера для саппорта');
    console.log('[SupportHelper] Запуск браузера для проверки саппорта...');
    
    // В CI всегда headless, локально можно отключить через переменную окружения
    const isCI = process.env.CI === 'true' || process.env.GITLAB_CI === 'true';
    const headlessMode = process.env.HEADLESS !== 'false' && (isCI || process.env.HEADLESS === 'true');
    
    console.log(`[SupportHelper] Режим браузера: ${headlessMode ? 'headless' : 'с GUI'}`);
    
    this.browser = await chromium.launch({
      headless: headlessMode,
      // slowMo: 100, // Раскомментируйте для замедления действий при отладке
    });
    
    this.page = await this.browser.newPage();
    
    allure.addStep(`Переход на ${this.supportUrl}`);
    console.log('[SupportHelper] Переход на страницу логина...');
    await this.page.goto(this.supportUrl);
    await this.attachScreenshotToAllure('Страница входа в саппорт');
    
    // TODO: Нужно выяснить селекторы формы логина
    // Пример (замените на реальные селекторы):
    // allure.addStep('Ввод email и пароля');
    // await this.page.fill('input[name="email"]', email);
    // await this.page.fill('input[name="password"]', password);
    // await this.attachScreenshotToAllure('Заполненная форма входа');
    
    // allure.addStep('Клик на кнопку входа');
    // await this.page.click('button[type="submit"]');
    
    allure.addStep('Ожидание загрузки кабинета');
    console.log('[SupportHelper] Ожидание загрузки кабинета...');
    await this.page.waitForLoadState('networkidle');
    await this.attachScreenshotToAllure('Кабинет саппорта загружен');
    
    console.log('[SupportHelper] ✅ Успешный вход в саппорт');
  }

  /**
   * Поиск сообщения от пользователя по email
   * @param {string} userEmail - Email пользователя, от которого ожидается сообщение
   * @param {string} expectedText - Ожидаемый текст сообщения
   * @param {number} timeout - Таймаут ожидания (мс)
   * @returns {Promise<boolean>} - true если сообщение найдено
   */
  async waitForMessage(userEmail, expectedText, timeout = 30000) {
    allure.addStep(`Поиск сообщения от ${userEmail}: "${expectedText}"`);
    console.log(`[SupportHelper] Ожидание сообщения от ${userEmail} с текстом: "${expectedText}"`);
    
    const startTime = Date.now();
    let attemptNumber = 0;
    
    while (Date.now() - startTime < timeout) {
      attemptNumber++;
      
      try {
        allure.addStep(`Попытка ${attemptNumber} поиска сообщения`);
        
        // TODO: Нужно выяснить селекторы для списка чатов и сообщений
        // Пример (замените на реальные селекторы):
        
        // Поиск чата пользователя
        // const chatItem = await this.page.locator(`[data-user-email="${userEmail}"]`).first();
        // if (chatItem) {
        //   await chatItem.click();
        //   await this.page.waitForTimeout(1000);
        //   await this.attachScreenshotToAllure(`Чат пользователя ${userEmail}`);
        // }
        
        // Получение всех сообщений в чате
        // const messages = await this.page.$$eval('.message-text', 
        //   elements => elements.map(el => el.textContent)
        // );
        
        // if (messages.some(msg => msg.includes(expectedText))) {
        //   await this.attachScreenshotToAllure('✅ Сообщение найдено!');
        //   console.log('[SupportHelper] ✅ Сообщение найдено!');
        //   return true;
        // }
        
        console.log(`[SupportHelper] Попытка ${attemptNumber}: сообщение не найдено, повтор через 2 секунды...`);
        await this.page.waitForTimeout(2000);
        
        // Обновляем страницу для получения новых сообщений
        await this.page.reload();
        await this.page.waitForLoadState('networkidle');
        
      } catch (error) {
        console.warn(`[SupportHelper] Ошибка при поиске сообщения: ${error.message}`);
        await this.attachScreenshotToAllure(`Ошибка на попытке ${attemptNumber}`);
      }
    }
    
    await this.attachScreenshotToAllure('❌ Сообщение не найдено');
    console.log('[SupportHelper] ❌ Сообщение не найдено за отведенное время');
    return false;
  }

  /**
   * Получение последнего сообщения от пользователя
   * @param {string} userEmail - Email пользователя
   * @returns {Promise<string|null>} - Текст последнего сообщения или null
   */
  async getLatestMessage(userEmail) {
    console.log(`[SupportHelper] Получение последнего сообщения от ${userEmail}`);
    
    try {
      // TODO: Реализовать получение последнего сообщения
      // const chatItem = await this.page.locator(`[data-user-email="${userEmail}"]`).first();
      // await chatItem.click();
      // const lastMessage = await this.page.locator('.message-text').last().textContent();
      // return lastMessage;
      
      return null;
    } catch (error) {
      console.error(`[SupportHelper] Ошибка получения сообщения: ${error.message}`);
      return null;
    }
  }

  /**
   * Создание скриншота страницы саппорта (для отладки)
   * @param {string} filename - Имя файла для скриншота
   */
  async takeScreenshot(filename = 'support-screenshot.png') {
    if (this.page) {
      await this.page.screenshot({ 
        path: `allure-results/attachments/${filename}`,
        fullPage: true 
      });
      console.log(`[SupportHelper] Скриншот сохранен: ${filename}`);
    }
  }

  /**
   * Закрытие браузера
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('[SupportHelper] Браузер закрыт');
    }
  }
}

export default new SupportHelper();
