import BasePage from './BasePage.js';
import { $ } from '@wdio/globals';
import IndexationCalculator from '../helpers/calculations/IndexationCalculator.js';

const selectors = {
  addButton: 'android=new UiSelector().resourceId("balance-button")',
  wealthSection: 'android=new UiSelector().resourceId("balance-section")',
  incomeRectView: '//android.view.ViewGroup[contains(@content-desc, "Доходы и расходы")]/android.view.ViewGroup[1]',
  incomeExpenseSection: 'android=new UiSelector().descriptionStartsWith("Доходы и расходы")',
  previousMonthButton: '~Previous month',
  createPlanGoalsButton: 'android=new UiSelector().description("Создать план и цели")',
  goalsButton: 'android=new UiSelector().description("Цели")',
  supportChatItem: 'android=new UiSelector().descriptionContains("Служба поддержки")',
  
  // === СЕЛЕКТОРЫ ДЛЯ ВЕРИФИКАЦИИ И СПЕЦИАЛЬНЫХ ДЕЙСТВИЙ ===
  incomeExpenseBlock: 'android=new UiSelector().descriptionContains("Доходы и расходы")',
  wealthBlock: 'android=new UiSelector().descriptionStartsWith("Благосостояние")',
  previousMonthChartButton: 'android=new UiSelector().resourceId("income-arrow-left")',
  nextMonthChartButton: 'android=new UiSelector().resourceId("income-arrow-right")',
  textView: 'android.widget.TextView',
};

class DashboardPage extends BasePage {
  async tapAddButton() {
    await this.click(this.addButton);
  }
  async tapIncomeRectView() {
    await this.click(this.incomeRectView);
  }
  async tapIncomeExpenseSection() {
    await this.click(this.incomeExpenseSection);
  }
  async tapWealthSection() {
    await this.click(this.wealthSection);
  }
  async tapPreviousMonthThreeTimes() {
    for (let i = 0; i < 3; i++) {
      await this.click(this.previousMonthButton);
      await browser.pause(1000);
    }
  }
  async tapCreatePlanGoalsButton() {
    await this.click(this.createPlanGoalsButton);
  }

  async tapGoalsButton() {
    await this.click(this.goalsButton);
  }

  // === МЕТОД: КЛИК ПО КНОПКЕ ЧАТ (ПО КООРДИНАТАМ) ===
  // Клик по кнопке "Чат" в нижнем баре по координатам
  // Используется когда элемент не доступен в DOM дереве
  // @param {number} x - координата X (по умолчанию рассчитывается как 65% ширины экрана)
  // @param {number} y - координата Y (по умолчанию рассчитывается как 96% высоты экрана)
  async tapChatButton(x = null, y = null) {
    // Если координаты не переданы, рассчитываем автоматически
    if (x === null || y === null) {
      const { width, height } = await driver.getWindowRect();
      x = x === null ? Math.floor(width * 0.65) : x;
      y = y === null ? Math.floor(height * 0.96) : y;
      console.log(`[DashboardPage.tapChatButton] Автоматический расчет координат: x=${x}, y=${y} (экран: ${width}x${height})`);
    } else {
      console.log(`[DashboardPage.tapChatButton] Используются переданные координаты: x=${x}, y=${y}`);
    }
    
    await this.tapByCoordinates(x, y);
  }

  // === МЕТОД: КЛИК ПО ЧАТУ СЛУЖБЫ ПОДДЕРЖКИ ===
  async tapSupportChatItem() {
    await this.click(this.supportChatItem);
  }

  // === ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ДЛЯ ВЕРИФИКАЦИИ ===
  
  /**
   * Универсальный метод поиска пары "лейбл-значение" в блоке
   * @param {string} blockSelector - селектор блока для поиска
   * @param {string} expectedLabel - ожидаемый лейбл (например, "Дох.", "Расх.")
   * @param {string} expectedValue - ожидаемое значение (уже отформатированное)
   * @param {string} blockName - название блока для ошибки
   * @param {number} timeout - таймаут ожидания (по умолчанию 5000)
   */
  async _findLabelValuePair(blockSelector, expectedLabel, expectedValue, blockName, timeout = 5000) {
    const block = $(blockSelector);
    await block.waitForExist({ timeout });
    await block.waitForDisplayed({ timeout });
    
    const textViews = await block.$$(selectors.textView);
    
    for (let i = 0; i < textViews.length - 1; i++) {
      const label = await textViews[i].getText();
      const value = await textViews[i + 1].getText();
      
      if (
        label.trim() === expectedLabel &&
        value.replace(/\s|\u00A0/g, '') === expectedValue.replace(/\s/g, '')
      ) {
        return true;
      }
    }
    
    throw new Error(`Значение "${expectedValue}" с лейблом "${expectedLabel}" не найдено в блоке ${blockName}`);
  }

  /**
   * Универсальный метод поиска точного значения в блоке
   * @param {string} blockSelector - селектор блока для поиска
   * @param {string} expectedValue - ожидаемое значение (уже отформатированное)
   * @param {string} blockName - название блока для ошибки
   * @param {number} timeout - таймаут ожидания (по умолчанию 5000)
   */
  async _findExactValue(blockSelector, expectedValue, blockName, timeout = 5000) {
    const block = $(blockSelector);
    await block.waitForExist({ timeout });
    await block.waitForDisplayed({ timeout });
    
    const textViews = await block.$$(selectors.textView);
    
    for (const textView of textViews) {
      const text = await textView.getText();
      if (text.replace(/\s|\u00A0/g, '') === expectedValue.replace(/\s/g, '')) {
        return true;
      }
    }
    
    throw new Error(`Значение "${expectedValue}" не найдено в блоке ${blockName}`);
  }

  // === УПРОЩЕННЫЕ МЕТОДЫ ВЕРИФИКАЦИИ ===

  async verifyIncomeBlockHasAmount(expectedAmount) {
    const formattedAmount = `+ ${expectedAmount.toLocaleString('ru-RU')} ₽`;
    return this._findLabelValuePair(
      selectors.incomeExpenseBlock,
      'Дох.',
      formattedAmount,
      'Доходы и расходы'
    );
  }

  async verifyExpenseBlockHasAmount(expectedAmount) {
    const formattedAmount = `- ${expectedAmount.toLocaleString('ru-RU')} ₽`;
    return this._findLabelValuePair(
      selectors.incomeExpenseBlock,
      'Расх.',
      formattedAmount,
      'Доходы и расходы'
    );
  }

  async verifyWealthBlockHasAmount(expectedAmount) {
    const formattedAmount = `${expectedAmount.toLocaleString('ru-RU')} ₽`;
    return this._findExactValue(
      selectors.wealthBlock,
      formattedAmount,
      'Благосостояние'
    );
  }

  async tapPreviousMonthOnChart() {
    await this.click(selectors.previousMonthChartButton);
    await browser.pause(3000);  // ОПТИМИЗИРОВАНО: 3000ms вместо 10000ms - ждем обновления данных чарта
  }

  async tapNextMonthOnChart() {
    await this.click(selectors.nextMonthChartButton);
    await browser.pause(3000);  // Ждем обновления данных чарта
  }

  async verifyChartExpenseHasAmount(expectedAmount) {
    const formattedAmount = `- ${expectedAmount.toLocaleString('ru-RU')} ₽`;
    return this._findLabelValuePair(
      selectors.incomeExpenseBlock,
      'Расх.',
      formattedAmount,
      'Доходы и расходы (чарт)',
      15000  // Увеличенный таймаут для чарта
    );
  }

  /**
   * Проверка плановых доходов в колонке "Плановые"
   * @param {number} expectedAmount - Ожидаемая сумма дохода
   */
  async verifyPlanIncomeHasAmount(expectedAmount) {
    const formattedAmount = `+ ${expectedAmount.toLocaleString('ru-RU')} ₽`;
    
    const block = $(selectors.incomeExpenseBlock);
    await block.waitForExist({ timeout: 5000 });
    await block.waitForDisplayed({ timeout: 5000 });
    
    const textViews = await block.$$(selectors.textView);
    
    let foundPlannedSection = false;
    
    for (let i = 0; i < textViews.length; i++) {
      const text = await textViews[i].getText();
      
      // Ищем секцию "Плановые"
      if (text.trim() === 'Плановые') {
        foundPlannedSection = true;
        continue;
      }
      
      // Если нашли "Плановые", ищем "Дох." и значение в следующих элементах
      if (foundPlannedSection && text.trim() === 'Дох.') {
        if (i + 1 < textViews.length) {
          const value = await textViews[i + 1].getText();
          if (value.replace(/\s|\u00A0/g, '') === formattedAmount.replace(/\s/g, '')) {
            console.log(`[DashboardPage] ✅ Плановый доход найден: ${value}`);
            return true;
          }
        }
      }
    }
    
    throw new Error(`Плановый доход "${formattedAmount}" не найден в блоке Доходы и расходы`);
  }

  /**
   * Проверка плановых расходов в колонке "Плановые"
   * @param {number} expectedAmount - Ожидаемая сумма расхода
   */
  async verifyPlanExpenseHasAmount(expectedAmount) {
    const formattedAmount = `- ${expectedAmount.toLocaleString('ru-RU')} ₽`;
    
    const block = $(selectors.incomeExpenseBlock);
    await block.waitForExist({ timeout: 5000 });
    await block.waitForDisplayed({ timeout: 5000 });
    
    const textViews = await block.$$(selectors.textView);
    
    let foundPlannedSection = false;
    
    for (let i = 0; i < textViews.length; i++) {
      const text = await textViews[i].getText();
      
      // Ищем секцию "Плановые"
      if (text.trim() === 'Плановые') {
        foundPlannedSection = true;
        continue;
      }
      
      // Если нашли "Плановые", ищем "Расх." и значение в следующих элементах
      if (foundPlannedSection && text.trim() === 'Расх.') {
        if (i + 1 < textViews.length) {
          const value = await textViews[i + 1].getText();
          if (value.replace(/\s|\u00A0/g, '') === formattedAmount.replace(/\s/g, '')) {
            console.log(`[DashboardPage] ✅ Плановый расход найден: ${value}`);
            return true;
          }
        }
      }
    }
    
    throw new Error(`Плановый расход "${formattedAmount}" не найден в блоке Доходы и расходы`);
  }

  /**
   * Получение текущего месяца и года из блока Доходы и расходы
   * @returns {string} Название месяца и год
   */
  async getCurrentMonthYear() {
    const block = $(selectors.incomeExpenseBlock);
    await block.waitForExist({ timeout: 5000 });
    await block.waitForDisplayed({ timeout: 5000 });
    
    const textViews = await block.$$(selectors.textView);
    
    // Ищем элемент с названием месяца и года (обычно внизу блока)
    for (const textView of textViews) {
      const text = await textView.getText();
      // Проверяем формат "Месяц Год" или просто "Месяц"
      if (/^(Январь|Февраль|Март|Апрель|Май|Июнь|Июль|Август|Сентябрь|Октябрь|Ноябрь|Декабрь)(\s+\d{4})?$/.test(text.trim())) {
        console.log(`[DashboardPage] Текущий месяц: ${text.trim()}`);
        return text.trim();
      }
    }
    
    throw new Error('Не удалось определить текущий месяц');
  }

  /**
   * Проверка плановых доходов и расходов с учетом индексации
   * @param {number} baseIncome - Базовая сумма дохода
   * @param {number} baseExpense - Базовая сумма расхода
   * @param {number} incomeIndexation - Процент индексации дохода (годовой)
   * @param {number} expenseIndexation - Процент индексации расхода (годовой)
   * @param {number} monthsCount - Количество месяцев от базового периода
   */
  async verifyPlanAmountsWithIndexation(baseIncome, baseExpense, incomeIndexation, expenseIndexation, monthsCount) {
    // Используем IndexationCalculator для расчета индексированных значений
    const { expectedIncome, expectedExpense } = IndexationCalculator.calculateIndexedAmounts(
      baseIncome, 
      baseExpense, 
      incomeIndexation, 
      expenseIndexation, 
      monthsCount
    );
    
    console.log(`[DashboardPage] Проверка плановых значений за ${monthsCount} месяцев:`);
    console.log(`[DashboardPage] Ожидаемый доход: ${expectedIncome.toLocaleString('ru-RU')} ₽`);
    console.log(`[DashboardPage] Ожидаемый расход: ${expectedExpense.toLocaleString('ru-RU')} ₽`);
    
    await this.verifyPlanIncomeHasAmount(expectedIncome);
    await this.verifyPlanExpenseHasAmount(expectedExpense);
    
    return { expectedIncome, expectedExpense };
  }

  /**
   * Полная проверка плановых доходов и расходов для текущего и следующего месяца
   * @param {number} incomeAmount - Базовая сумма дохода
   * @param {number} expenseAmount - Базовая сумма расхода
   * @param {Object} indexationSettings - Настройки индексации {income: {neutral: number}, expense: number}
   * @param {Object} LoginPage - Страница логина для скроллинга
   */
  async verifyPlanIncomeExpenseFlow(incomeAmount, expenseAmount, indexationSettings, LoginPage) {
    // Прокручиваем вниз, чтобы увидеть блок "Доходы и расходы"
    await LoginPage.scrollBySteps('down', 3);
    
    // Получаем текущий месяц
    const currentMonth = await this.getCurrentMonthYear();
    console.log(`[DashboardPage] Текущий месяц в чарте: ${currentMonth}`);
    
    // Проверяем плановые значения для текущего месяца
    // Используем введенные значения без индексации
    await this.verifyPlanIncomeHasAmount(incomeAmount);
    await this.verifyPlanExpenseHasAmount(expenseAmount);
    console.log(`[DashboardPage] ✅ Плановые значения для текущего месяца проверены`);
    
    // Листаем на следующий месяц и проверяем БЕЗ индексации (индексация применяется в год, а не каждый месяц)
    await this.tapNextMonthOnChart();
    const nextMonth = await this.getCurrentMonthYear();
    console.log(`[DashboardPage] Следующий месяц в чарте: ${nextMonth}`);
    
    // TODO: ПРОВЕРКА СЛЕДУЮЩЕГО ГОДА С ИНДЕКСАЦИЕЙ
    // TODO: Индексация доходов и расходов применяется в год, а не каждый месяц
    // TODO: Поэтому сейчас проверяем следующий месяц (того же года) с теми же суммами
    // TODO: Когда функционал переключения года будет реализован:
    // TODO: 1. Добавить переключение на следующий год (tapNextYearOnChart или аналог)
    // TODO: 2. Проверить доход с индексацией indexationSettings.income.neutral (например 15%)
    // TODO: 3. Проверить расход с индексацией indexationSettings.expense (дефолтное значение из UI, например 7.98%)
    // TODO: 4. Использовать verifyPlanAmountsWithIndexation() с monthsCount = 12 (год)
    
    // Проверяем следующий месяц того же года - те же суммы без индексации
    await this.verifyPlanIncomeHasAmount(incomeAmount);
    await this.verifyPlanExpenseHasAmount(expenseAmount);
    console.log(`[DashboardPage] ✅ Плановые значения для следующего месяца проверены (без индексации)`);
    
    return { 
      currentMonthIncome: incomeAmount, 
      currentMonthExpense: expenseAmount,
      nextMonthIncome: incomeAmount,
      nextMonthExpense: expenseAmount
    };
  }
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(DashboardPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new DashboardPage();
