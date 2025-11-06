/**
 * Утилиты для расчета индексации доходов и расходов
 */
export default class IndexationCalculator {
  
  /**
   * Расчет ожидаемого значения с учетом индексации по месяцам
   * @param {number} baseAmount - Базовая сумма
   * @param {number} indexationPercent - Процент индексации (годовой)
   * @param {number} monthsCount - Количество месяцев
   * @returns {number} Индексированная сумма (округленная)
   */
  static calculateIndexedAmount(baseAmount, indexationPercent, monthsCount) {
    // Рассчитываем месячную индексацию из годовой
    const monthlyRate = indexationPercent / 12 / 100;
    
    // Применяем сложный процент для каждого месяца
    let amount = baseAmount;
    for (let i = 0; i < monthsCount; i++) {
      amount = amount * (1 + monthlyRate);
    }
    
    // Округляем до целого
    return Math.round(amount);
  }

  /**
   * Расчет индексированных значений для дохода и расхода
   * @param {number} baseIncome - Базовая сумма дохода
   * @param {number} baseExpense - Базовая сумма расхода
   * @param {number} incomeIndexation - Процент индексации дохода (годовой)
   * @param {number} expenseIndexation - Процент индексации расхода (годовой)
   * @param {number} monthsCount - Количество месяцев от базового периода
   * @returns {Object} Объект с индексированными значениями {expectedIncome, expectedExpense}
   */
  static calculateIndexedAmounts(baseIncome, baseExpense, incomeIndexation, expenseIndexation, monthsCount) {
    const expectedIncome = this.calculateIndexedAmount(baseIncome, incomeIndexation, monthsCount);
    const expectedExpense = this.calculateIndexedAmount(baseExpense, expenseIndexation, monthsCount);
    
    console.log(`[IndexationCalculator] Расчет за ${monthsCount} месяцев:`);
    console.log(`[IndexationCalculator] Базовый доход: ${baseIncome.toLocaleString('ru-RU')} ₽, индексация ${incomeIndexation}%`);
    console.log(`[IndexationCalculator] Базовый расход: ${baseExpense.toLocaleString('ru-RU')} ₽, индексация ${expenseIndexation}%`);
    console.log(`[IndexationCalculator] Ожидаемый доход: ${expectedIncome.toLocaleString('ru-RU')} ₽`);
    console.log(`[IndexationCalculator] Ожидаемый расход: ${expectedExpense.toLocaleString('ru-RU')} ₽`);
    
    return { expectedIncome, expectedExpense };
  }
}
