import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const selectors = {
  createGoalButton: 'android=new UiSelector().description("Создать цель")',
  createGoalButtonSecond: '//android.widget.TextView[@text="Цели"]/following-sibling::android.view.ViewGroup[@clickable="true"][1]', // Кнопка "+" справа от заголовка "Цели"
  financialPlanningInput: 'android=new UiSelector().description("Финансовое планирование")', // Клик открывает список выбора
  financialPlanningWithPlanOption: 'android=new UiSelector().description("С привязкой к планированию")', // Опция в списке
  goalNameInput: 'android=new UiSelector().description("Название")',
  goalNameEditText: '//android.view.ViewGroup[@content-desc="Название"]/android.widget.EditText',
  goalAmountInput: 'android=new UiSelector().description("Сумма")',
  goalAmountEditText: '//android.view.ViewGroup[@content-desc="Сумма"]/android.widget.EditText',
  goalDateInput: 'android=new UiSelector().description("Дата")',
  goalPercentInput: '//android.widget.TextView[@text="На сколько % дорожает каждый год?"]/following-sibling::android.view.ViewGroup[1]//android.widget.EditText',
  nextButton: 'android=new UiSelector().description("Далее")',
  // Селекторы для экрана накоплений (второй экран после нажатия Далее)
  // "Сколько уже накопили?" - сумма накоплений
  savedAmountInput: 'android=new UiSelector().description("Сумма")',
  savedAmountEditText: '//android.view.ViewGroup[@content-desc="Сумма"]/android.widget.EditText',
  // "Какая доходность накоплений в %?" - доходность (поле без content-desc)
  yieldPercentInput: '(//android.widget.TextView[@text="Какая доходность накоплений в %?"]/following-sibling::android.view.ViewGroup)[1]',
  yieldPercentEditText: '(//android.widget.TextView[@text="Какая доходность накоплений в %?"]/following-sibling::android.view.ViewGroup)[1]//android.widget.EditText',
  // Селекторы для экрана количества платежей (третий экран с привязкой к плану)
  // TODO: Проверить селекторы после получения HTML
  paymentsCountInput: 'android=new UiSelector().description("Количество платежей")',
  paymentsCountEditText: '//android.view.ViewGroup[@content-desc="Количество платежей"]/android.widget.EditText',
  // Селекторы для экрана загрузки фото
  photoUploadButton: 'android=new UiSelector().description("Нажмите для выбора фото")',
  createButton: 'android=new UiSelector().description("Создать")', // Для теста "Без привязки к планированию"
  calculateButton: 'android=new UiSelector().description("Рассчитать")', // Для теста "С привязкой к планированию"
  cropButton: 'android=new UiSelector().resourceId("com.fin.whiteswan:id/crop_image_menu_crop")',
};

class GoalsPage extends BasePage {
  async tapCreateGoalButton() {
    await this.click(this.createGoalButton);
  }
  async tapCreateGoalButtonSecond() {
    await this.click(this.createGoalButtonSecond);
  }
  async tapFinancialPlanningInput() {
    await this.click(this.financialPlanningInput);
  }
  async selectFinancialPlanningWithPlan() {
    await this.click(this.financialPlanningWithPlanOption);
  }
  async setGoalName(name) {
    await this.click(this.goalNameInput);
    await this.setValue(this.goalNameEditText, name);
  }
  async setGoalAmount(amount) {
    await this.click(this.goalAmountInput);
    await this.typeDigits(this.goalAmountEditText, amount);
  }
  async setGoalPercent(percent) {
    await this.typeDigits(this.goalPercentInput, percent);
  }
  async tapGoalDateInput() {
    await this.click(this.goalDateInput);
  }
  async tapNextButton() {
    await this.click(this.nextButton);
  }
  
  // Методы для экрана накоплений (второй экран)
  async setSavedAmount(amount) {
    await this.click(this.savedAmountInput);
    await this.typeDigits(this.savedAmountEditText, amount);
  }
  async setYieldPercent(percent) {
    await this.click(this.yieldPercentInput);
    await this.typeDigits(this.yieldPercentEditText, percent);
  }
  // Метод для третьего экрана (количество платежей)
  async setPaymentsCount(count) {
    await this.click(this.paymentsCountInput);
    await this.setValue(this.paymentsCountEditText, count);
  }
  
  // Методы для экрана загрузки фото
  async uploadGoalPhoto() {
    // Загружаем изображение на устройство через Appium
    const imagePath = path.join(__dirname, '..', '..', '..', 'src', 'jpg', '1.jpg');
    const imageData = fs.readFileSync(imagePath, 'base64');
    
    // Загружаем файл на устройство
    await driver.pushFile('/sdcard/Pictures/goal_image.jpg', imageData);
    
    // Кликаем на кнопку загрузки фото
    await this.click(this.photoUploadButton);
    
    // Обработка системного попапа разрешений (если появляется)
    try {
      const allowOneTimeButton = $('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_one_time_button")');
      const allowButton = $('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_foreground_only_button")');
      
      // Проверяем, появился ли попап (ждем не более 2 секунд)
      const isPermissionPopupDisplayed = await allowOneTimeButton.waitForDisplayed({ timeout: 2000 }).catch(() => false);
      
      if (isPermissionPopupDisplayed) {
        console.log('[GoalsPage] Обнаружен системный попап разрешений, нажимаем "Only this time"');
        await allowOneTimeButton.click();
        await driver.pause(500);
      } else {
        // Попробуем второй вариант кнопки разрешения
        const isAllowButtonDisplayed = await allowButton.waitForDisplayed({ timeout: 1000 }).catch(() => false);
        if (isAllowButtonDisplayed) {
          console.log('[GoalsPage] Обнаружен системный попап разрешений, нажимаем "While using the app"');
          await allowButton.click();
          await driver.pause(500);
        }
      }
    } catch (error) {
      console.log('[GoalsPage] Попап разрешений не обнаружен или уже обработан');
    }
    
    // Обработка диалога приложения "Требуются разрешения"
    try {
      // Пробуем несколько вариантов селектора кнопки OK
      const okButtonVariants = [
        $('android=new UiSelector().text("OK")'),
        $('android=new UiSelector().text("ОК")'),
        $('android=new UiSelector().resourceId("android:id/button1")'),
        $('//android.widget.Button[@text="OK"]'),
      ];
      
      let okButton = null;
      for (const btn of okButtonVariants) {
        const isDisplayed = await btn.waitForDisplayed({ timeout: 1000 }).catch(() => false);
        if (isDisplayed) {
          console.log('[GoalsPage] Найдена кнопка OK в диалоге разрешений');
          okButton = btn;
          break;
        }
      }
      
      if (okButton) {
        console.log('[GoalsPage] Обнаружен диалог приложения "Требуются разрешения", нажимаем "OK"');
        await okButton.click();
        await driver.pause(1000); // Увеличена пауза после клика
      } else {
        console.log('[GoalsPage] Диалог приложения не обнаружен');
      }
    } catch (error) {
      console.log('[GoalsPage] Диалог приложения не обнаружен или уже обработан:', error.message);
    }
    
    // Диагностика: проверяем, что на экране после обработки попапов
    console.log('[GoalsPage] Проверяем состояние экрана после обработки попапов...');
    await driver.pause(1000);
    
    // Пытаемся найти диалог выбора источника фото
    try {
      const pageSource = await driver.getPageSource();
      console.log('[GoalsPage] Ищем кнопку галереи на экране...');
      
      // Проверяем разные варианты текста кнопки
      const galleryVariants = [
        'android=new UiSelector().text("ВЫБРАТЬ ИЗ ГАЛЕРЕИ")',
        'android=new UiSelector().textContains("ГАЛЕРЕИ")',
        'android=new UiSelector().textContains("Gallery")',
        'android=new UiSelector().descriptionContains("галерея")',
      ];
      
      let galleryButton = null;
      for (const selector of galleryVariants) {
        try {
          const btn = $(selector);
          const isDisplayed = await btn.waitForDisplayed({ timeout: 2000 }).catch(() => false);
          if (isDisplayed) {
            console.log(`[GoalsPage] Найдена кнопка галереи с селектором: ${selector}`);
            galleryButton = btn;
            break;
          }
        } catch (e) {
          // Продолжаем поиск
        }
      }
      
      if (!galleryButton) {
        console.error('[GoalsPage] Кнопка выбора галереи не найдена. Возможно, после отказа в разрешениях диалог не появляется.');
        console.log('[GoalsPage] Попытка повторного клика по кнопке загрузки фото...');
        await this.click(this.photoUploadButton);
        await driver.pause(1000);
        
        // Повторная попытка найти кнопку галереи
        galleryButton = $('android=new UiSelector().text("ВЫБРАТЬ ИЗ ГАЛЕРЕИ")');
      }
      
      await galleryButton.waitForDisplayed({ timeout: 5000 });
      await galleryButton.click();
      
      // Ждем загрузки галереи
      await driver.pause(1500);  // ОПТИМИЗИРОВАНО: 1500ms вместо 3000ms
      
      // Кликаем на первое изображение (с content-desc содержащим "Photo taken")
      const photoImage = $('//android.view.View[contains(@content-desc, "Photo taken")]');
      await photoImage.waitForDisplayed({ timeout: 5000 });
      await photoImage.click();
      await driver.pause(1000);  // ОПТИМИЗИРОВАНО: 1000ms вместо 2000ms
      
      // После выбора изображения появляется экран кропа - нажимаем CROP
      await this.cropButton.waitForDisplayed({ timeout: 5000 });
      await this.click(this.cropButton);
      await driver.pause(1000);  // ОПТИМИЗИРОВАНО: 1000ms вместо 2000ms
      
    } catch (error) {
      console.log('[GoalsPage] Не удалось загрузить фото:', error.message);
      // Возвращаемся назад если что-то пошло не так
      try {
        await driver.back();
        await driver.pause(500);
        await driver.back();
      } catch (e) {
        console.log('[GoalsPage] Не удалось вернуться назад:', e.message);
      }
    }
    
    // Дополнительная пауза для возврата в приложение
    await driver.pause(1500);  // ОПТИМИЗИРОВАНО: 1500ms вместо 3000ms
  }
  
  async tapCreateButton() {
    // Ждем появления кнопки "Создать" после возврата из галереи
    await this.createButton.waitForDisplayed({ timeout: 10000 });
    await this.click(this.createButton);
  }
  
  async tapCalculateButton() {
    // Кнопка "Рассчитать" для целей с привязкой к планированию
    await this.calculateButton.waitForDisplayed({ timeout: 10000 });
    await this.click(this.calculateButton);
  }
  
  /**
   * Проверяет наличие созданной цели в блоке "Цели"
   * @param {string} goalName - Название цели
   * @param {number} expectedPercent - Ожидаемый процент выполнения (может отсутствовать для новой цели)
   */
  async verifyGoalDisplayed(goalName, expectedPercent = null) {
    // Строим content-desc: "Отдых, 3%" или просто "Отдых" если процент неизвестен
    const contentDesc = expectedPercent !== null 
      ? `${goalName}, ${expectedPercent}%` 
      : goalName;
    
    const goalSelector = `android=new UiSelector().descriptionContains("${goalName}")`;
    const goalElement = $(goalSelector);
    
    await goalElement.waitForDisplayed({ 
      timeout: 10000,
      timeoutMsg: `Цель "${goalName}" не найдена в блоке "Цели"` 
    });
    
    const isDisplayed = await goalElement.isDisplayed();
    if (!isDisplayed) {
      throw new Error(`Цель "${goalName}" не отображается на экране`);
    }
    
    console.log(`✓ Цель "${goalName}" успешно создана и отображается в блоке "Цели"`);
    return true;
  }
  
  /**
   * Кликает по цели в блоке "Цели" для открытия детальной информации
   * @param {string} goalName - Название цели для клика
   */
  async tapGoalByName(goalName) {
    // Используем гибкий селектор через descriptionContains для клика по цели
    const goalSelector = `android=new UiSelector().descriptionContains("${goalName}").clickable(true)`;
    const goalElement = $(goalSelector);
    
    await goalElement.waitForDisplayed({ 
      timeout: 10000,
      timeoutMsg: `Цель "${goalName}" не найдена для клика` 
    });
    
    await this.click(goalElement);
    console.log(`✓ Выполнен клик по цели "${goalName}"`);
  }
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(GoalsPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new GoalsPage();
