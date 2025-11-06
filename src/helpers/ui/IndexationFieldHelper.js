import { $ } from '@wdio/globals';

/**
 * Хелпер для работы с полями индексации в UI
 */
export default class IndexationFieldHelper {
  
  /**
   * Извлечение значения индексации из поля ввода
   * @param {number} instanceIndex - Индекс поля (0, 2, 4, 6)
   * @returns {number} Значение индексации в процентах
   */
  static async getIndexationValue(instanceIndex) {
    const selector = `android=new UiSelector().className("android.widget.EditText").instance(${instanceIndex})`;
    const element = await $(selector);
    const value = await element.getText();
    return parseFloat(value);
  }

  /**
   * Установка значения индексации в поле ввода
   * @param {number} instanceIndex - Индекс поля (0, 2, 4, 6)
   * @param {number} value - Значение в процентах
   */
  static async setIndexationValue(instanceIndex, value) {
    const selector = `android=new UiSelector().className("android.widget.EditText").instance(${instanceIndex})`;
    const element = await $(selector);
    
    // Ждем появления элемента
    await element.waitForExist({ timeout: 5000 });
    await element.waitForDisplayed({ timeout: 5000 });
    
    // TODO: ЛОГИКА ДЛЯ ПОЛЯ 6 - ВРЕМЕННОЕ РЕШЕНИЕ ИЗ-ЗА БАГА С КЛАВИАТУРОЙ
    // TODO: Сейчас для поля 6 (индексация расходов) НЕ делаем click(), чтобы не открывалась клавиатура
    // TODO: которая блокирует само поле. После исправления бага:
    // TODO: 1. Убрать условие if (instanceIndex === 6) и использовать обычный флоу с click()
    // TODO: 2. Или оставить setValue() без click() если это стабильнее работает
    // TODO: 3. Протестировать что клавиатура больше не блокирует поле
    
    // Для поля расходов (индекс 6) - НЕ кликаем, чтобы не открылась клавиатура
    if (instanceIndex === 6) {
      await element.setValue(value.toString());
      console.log(`[IndexationFieldHelper] Установлено значение ${value}% для поля ${instanceIndex} (без клика)`);
    } else {
      // Для остальных полей - обычный клик и ввод
      await element.click();
      await browser.pause(200);
      await element.setValue(value.toString());
      console.log(`[IndexationFieldHelper] Установлено значение ${value}% для поля ${instanceIndex}`);
    }
  }

  /**
   * Извлечение всех значений индексации с экрана
   * @returns {Object} Объект с индексацией доходов и расходов
   */
  static async getAllIndexationValues() {
    console.log('[IndexationFieldHelper] Извлекаем все значения индексации из UI');
    
    try {
      // Извлекаем значения из UI полей
      const positiveValue = await this.getIndexationValue(0);  // Первое поле - positive income
      const neutralValue = await this.getIndexationValue(2);   // Третье поле - neutral income
      const negativeValue = await this.getIndexationValue(4);  // Пятое поле - negative income
      const expenseValue = await this.getIndexationValue(6);   // Седьмое поле (ДЕФОЛТНОЕ, не введенное)
      
      console.log('[IndexationFieldHelper] 📊 Извлеченные значения:');
      console.log(`[IndexationFieldHelper]   Поле 0 (положительный): ${positiveValue}%`);
      console.log(`[IndexationFieldHelper]   Поле 2 (нейтральный): ${neutralValue}%`);
      console.log(`[IndexationFieldHelper]   Поле 4 (негативный): ${negativeValue}%`);
      console.log(`[IndexationFieldHelper]   Поле 6 (расход - дефолт): ${expenseValue}%`);
      
      return {
        income: {
          positive: positiveValue,
          neutral: neutralValue,
          negative: negativeValue
        },
        expense: expenseValue  // ДЕФОЛТНОЕ значение из UI
      };
      
    } catch (error) {
      console.error('[IndexationFieldHelper] Ошибка при извлечении значений:', error);
      throw error;
    }
  }

  /**
   * Установка всех значений индексации (без поля расходов)
   * @param {number} positiveIncome - Индексация положительного сценария (→ поле 0)
   * @param {number} neutralIncome - Индексация нейтрального сценария (→ поле 2)
   * @param {number} negativeIncome - Индексация негативного сценария (→ поле 4)
   */
  static async setAllIndexationValues(positiveIncome, neutralIncome, negativeIncome) {
    console.log('[IndexationFieldHelper] Устанавливаем настройки индексации');
    console.log(`[IndexationFieldHelper] Positive: ${positiveIncome}% → поле 0`);
    console.log(`[IndexationFieldHelper] Neutral: ${neutralIncome}% → поле 2`);
    console.log(`[IndexationFieldHelper] Negative: ${negativeIncome}% → поле 4`);
    console.log(`[IndexationFieldHelper] ⚠️ Поле 6 (расходы) НЕ ВВОДИМ - будет дефолтное значение`);
    
    await this.setIndexationValue(0, positiveIncome);   // Поле 0
    await this.setIndexationValue(2, neutralIncome);    // Поле 2
    await this.setIndexationValue(4, negativeIncome);   // Поле 4
    
    // TODO: ВЕРНУТЬ ВВОД В ПОЛЕ 6 КОГДА ИСПРАВЯТ КЛАВИАТУРУ
    // TODO: После исправления бага с клавиатурой:
    // TODO: 1. Добавить параметр expense в метод setAllIndexationValues(...)
    // TODO: 2. Раскомментировать строку ниже
    // TODO: 3. Переместить hideKeyboard() в вызывающий код (PlanPage)
    // await this.setIndexationValue(6, expense);  // ВРЕМЕННО ОТКЛЮЧЕНО
    
    console.log('[IndexationFieldHelper] ✅ Значения установлены (без поля 6)');
  }
}
