import BasePage from './BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {
  addButton: '~Добавить',
  wealthSection: 'android=new UiSelector().descriptionStartsWith("Благосостояние")',
  incomeRectView:
    '//android.view.ViewGroup[contains(@content-desc, "Доходы и расходы")]/android.view.ViewGroup[1]/com.horcrux.svg.SvgView',
  incomeExpenseSection: 'android=new UiSelector().descriptionStartsWith("Доходы и расходы")',
  previousMonthButton: '~Previous month',
  
  // === СЕЛЕКТОРЫ ДЛЯ ВЕРИФИКАЦИИ И СПЕЦИАЛЬНЫХ ДЕЙСТВИЙ ===
  incomeExpenseBlock: 'android=new UiSelector().descriptionContains("Доходы и расходы")',
  wealthBlock: 'android=new UiSelector().descriptionStartsWith("Благосостояние")',
  previousMonthChartButton: '//android.view.ViewGroup[contains(@content-desc, "Доходы и расходы")]/android.view.ViewGroup[2]',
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
    await browser.pause(10000);  // Ждем обновления данных чарта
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
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(DashboardPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new DashboardPage();
