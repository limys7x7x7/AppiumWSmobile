/**
 * Универсальный валидатор финансовых расчетов плана
 * Проверяет правильность вычислений по заданным параметрам
 */
export default class PlanCalculationValidator {
  constructor() {
    this.tolerance = 10; // Допустимая погрешность в рублях для расчетов (учитывает накопление ошибок округления)
  }

  /**
   * Основная функция проверки финансового плана
   * @param {Object} planData - Исходные данные плана
   * @param {Object} calculatedData - Рассчитанные данные из приложения  
   * @returns {Object} Результат проверки
   */
  validatePlan(basePlanData, actualData) {
    console.log('[PlanValidator] Начинаем проверку финансового плана');
    console.log('[PlanValidator] Базовые данные плана:', basePlanData);
    console.log('[PlanValidator] Фактические данные из UI:', actualData);
    
    const results = {
      isValid: true,
      errors: [],
      warnings: [],
      yearlyResults: []
    };

    try {
      // Проверяем каждый год в плане
      if (!actualData || !actualData.years || !Array.isArray(actualData.years)) {
        throw new Error('Некорректные данные плана: отсутствует массив years');
      }
      
      for (let yearIndex = 0; yearIndex < actualData.years.length; yearIndex++) {
        const yearResult = this.validateYear(basePlanData, actualData.years[yearIndex], yearIndex);
        results.yearlyResults.push(yearResult);
        
        if (!yearResult.isValid) {
          results.isValid = false;
          results.errors.push(...yearResult.errors);
        }
        results.warnings.push(...yearResult.warnings);
      }

      // Добавляем сводную информацию
      results.summary = {
        totalYears: actualData.years.length,
        totalScenarios: actualData.years.length * 3, // 3 сценария на каждый год
        validYears: results.yearlyResults.filter(year => year.isValid).length,
        invalidYears: results.yearlyResults.filter(year => !year.isValid).length
      };

      console.log(`[PlanValidator] Проверка завершена. Результат: ${results.isValid ? 'УСПЕШНО' : 'ОШИБКИ НАЙДЕНЫ'}`);
      return results;
      
    } catch (error) {
      console.error('[PlanValidator] Ошибка при проверке:', error);
      results.isValid = false;
      results.errors.push(`Критическая ошибка проверки: ${error.message}`);
      return results;
    }
  }

  /**
   * Проверка расчетов для конкретного года
   * @param {Object} planData - Исходные данные плана
   * @param {Object} yearData - Данные года из приложения
   * @param {number} yearIndex - Индекс года (0 = первый год)
   * @returns {Object} Результат проверки года
   */
  validateYear(basePlanData, yearData, yearIndex) {
    const currentYear = new Date().getFullYear() + yearIndex;
    console.log(`[PlanValidator] Проверяем год ${currentYear} (индекс ${yearIndex})`);
    
    const result = {
      year: currentYear,
      isValid: true,
      errors: [],
      warnings: [],
      scenarios: {}
    };

    // Проверяем каждый сценарий (положительный, нейтральный, негативный)
    const scenarios = ['positive', 'neutral', 'negative'];
    
    for (const scenario of scenarios) {
      console.log(`[PlanValidator] Проверяем сценарий: ${scenario}`);
      
      const scenarioResult = this.validateScenario(basePlanData, yearData, yearIndex, scenario);
      result.scenarios[scenario] = scenarioResult;
      
      if (!scenarioResult.isValid) {
        result.isValid = false;
        result.errors.push(...scenarioResult.errors);
      }
      result.warnings.push(...scenarioResult.warnings);
    }

    return result;
  }

  /**
   * Проверка конкретного сценария для года
   * @param {Object} planData - Исходные данные плана
   * @param {Object} yearData - Данные года
   * @param {number} yearIndex - Индекс года
   * @param {string} scenario - Тип сценария (positive/neutral/negative)
   * @returns {Object} Результат проверки сценария
   */
  validateScenario(basePlanData, yearData, yearIndex, scenario) {
    const result = {
      scenario,
      isValid: true,
      errors: [],
      warnings: [],
      calculations: {}
    };

    try {
      // Получаем процентные ставки для сценария
      const rates = this.getScenarioRates(basePlanData, scenario);
      
      // Рассчитываем ожидаемые значения
      const expectedIncome = this.calculateExpectedIncome(basePlanData, yearIndex, rates);
      const actualIncome = this.parseAmount(yearData[scenario].income);
      
      // Проверяем доходы
      if (!this.isAmountEqual(expectedIncome, actualIncome)) {
        result.isValid = false;
        result.errors.push(
          `Год ${new Date().getFullYear() + yearIndex}, сценарий ${scenario}: ` +
          `Неверный расчет дохода. Ожидалось: ${this.formatAmount(expectedIncome)}, ` +
          `получено: ${this.formatAmount(actualIncome)}`
        );
      } else {
        console.log(`[PlanValidator] ✓ Доход для сценария ${scenario}: ${this.formatAmount(actualIncome)}`);
      }

      result.calculations = {
        expectedIncome,
        actualIncome,
        rates
      };

    } catch (error) {
      result.isValid = false;
      result.errors.push(`Ошибка расчета сценария ${scenario}: ${error.message}`);
    }

    return result;
  }

  /**
   * Получение процентных ставок для сценария
   * @param {Object} planData - Исходные данные плана
   * @param {string} scenario - Тип сценария
   * @returns {Object} Процентные ставки
   */
  getScenarioRates(basePlanData, scenario) {
    const scenarioMap = {
      'positive': 'positive',
      'neutral': 'neutral', 
      'negative': 'negative'
    };

    const scenarioKey = scenarioMap[scenario];
    if (!basePlanData.incomeIndexation || !basePlanData.incomeIndexation[scenarioKey]) {
      throw new Error(`Не найдены данные индексации для сценария ${scenario}`);
    }

    return {
      incomeGrowthRate: basePlanData.incomeIndexation[scenarioKey].rate / 100,
      probability: basePlanData.incomeIndexation[scenarioKey].probability / 100
    };
  }

  /**
   * Расчет ожидаемого дохода для года
   * @param {Object} planData - Исходные данные плана
   * @param {number} yearIndex - Индекс года (0 = первый год)
   * @param {Object} rates - Процентные ставки
   * @returns {number} Ожидаемый доход
   */
  calculateExpectedIncome(basePlanData, yearIndex, rates) {
    const baseIncome = basePlanData.monthlyIncome * 12; // Годовой доход
    
    // Для первого года возвращаем базовый доход
    if (yearIndex === 0) {
      return baseIncome;
    }

    // Для последующих лет применяем индексацию
    const growthFactor = Math.pow(1 + rates.incomeGrowthRate, yearIndex);
    return Math.round(baseIncome * growthFactor);
  }

  /**
   * Парсинг суммы из строки (убирает пробелы и конвертирует в число)
   * @param {string} amountStr - Строка с суммой
   * @returns {number} Числовое значение
   */
  parseAmount(amountStr) {
    if (typeof amountStr === 'number') return amountStr;
    if (!amountStr) return 0;
    
    // Убираем все пробелы и конвертируем в число
    return parseInt(amountStr.toString().replace(/\s+/g, ''), 10) || 0;
  }

  /**
   * Проверка равенства сумм с учетом допустимой погрешности
   * @param {number} expected - Ожидаемая сумма
   * @param {number} actual - Фактическая сумма
   * @returns {boolean} Равны ли суммы
   */
  isAmountEqual(expected, actual) {
    const difference = Math.abs(expected - actual);
    return difference <= this.tolerance;
  }

  /**
   * Форматирование суммы для вывода
   * @param {number} amount - Сумма
   * @returns {string} Форматированная строка
   */
  formatAmount(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount);
  }

  /**
   * Создание отчета о проверке
   * @param {Object} results - Результаты проверки
   * @returns {string} Текстовый отчет
   */
  generateReport(results) {
    let report = '\n=== ОТЧЕТ О ПРОВЕРКЕ ФИНАНСОВОГО ПЛАНА ===\n';
    report += `Общий результат: ${results.isValid ? '✅ УСПЕШНО' : '❌ НАЙДЕНЫ ОШИБКИ'}\n`;
    
    if (results.errors.length > 0) {
      report += '\n🚨 ОШИБКИ:\n';
      results.errors.forEach((error, index) => {
        report += `${index + 1}. ${error}\n`;
      });
    }

    if (results.warnings.length > 0) {
      report += '\n⚠️ ПРЕДУПРЕЖДЕНИЯ:\n';
      results.warnings.forEach((warning, index) => {
        report += `${index + 1}. ${warning}\n`;
      });
    }

    report += '\n📊 ДЕТАЛИЗАЦИЯ ПО ГОДАМ:\n';
    results.yearlyResults.forEach(yearResult => {
      report += `\nГод ${yearResult.year}: ${yearResult.isValid ? '✅' : '❌'}\n`;
      
      Object.entries(yearResult.scenarios).forEach(([scenario, scenarioResult]) => {
        const status = scenarioResult.isValid ? '✅' : '❌';
        report += `  ${scenario}: ${status}\n`;
        
        if (scenarioResult.calculations) {
          const calc = scenarioResult.calculations;
          report += `    Ожидаемый доход: ${this.formatAmount(calc.expectedIncome)}\n`;
          report += `    Фактический доход: ${this.formatAmount(calc.actualIncome)}\n`;
        }
      });
    });

    report += '\n===========================================\n';
    return report;
  }
}