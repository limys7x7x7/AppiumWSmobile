import { $ } from '@wdio/globals';

/**
 * Класс для извлечения данных финансового плана из пользовательского интерфейса
 */
export default class PlanDataExtractor {
  
  /**
   * Извлечение всех данных финансового плана из UI
   * @returns {Object} Структурированные данные плана
   */
  async extractPlanData() {
    console.log('[PlanDataExtractor] Начинаем извлечение данных плана из UI');
    
    try {
      const planData = {
        years: []
      };

      // Извлекаем данные по годам
      const years = await this.extractYearlyData();
      planData.years = years;

      console.log(`[PlanDataExtractor] Извлечено данных для ${years.length} лет`);
      return planData;
      
    } catch (error) {
      console.error('[PlanDataExtractor] Ошибка при извлечении данных:', error);
      throw new Error(`Не удалось извлечь данные плана: ${error.message}`);
    }
  }

  /**
   * Извлечение данных по годам из таблицы
   * @returns {Array} Массив данных по годам
   */
  async extractYearlyData() {
    console.log('[PlanDataExtractor] Извлекаем данные по годам');
    
    const years = [];
    
    // Ищем все года в таблице (TextView с годами)
    const yearElements = await $$('android.widget.TextView');
    const yearTexts = [];
    
    for (const element of yearElements) {
      const text = await element.getText();
      // Проверяем, является ли текст годом (4 цифры, начинающиеся с 20)
      if (/^20\d{2}$/.test(text)) {
        yearTexts.push(text);
      }
    }

    console.log(`[PlanDataExtractor] Найдено лет: ${yearTexts.join(', ')}`);

    // Для каждого года извлекаем данные по сценариям
    for (let i = 0; i < yearTexts.length; i++) {
      const year = yearTexts[i];
      console.log(`[PlanDataExtractor] Обрабатываем год ${year}`);
      
      try {
        const yearData = await this.extractYearScenarios(i, year);
        years.push({
          year: parseInt(year),
          ...yearData
        });
      } catch (error) {
        console.error(`[PlanDataExtractor] Ошибка при обработке года ${year}:`, error);
        throw error;
      }
    }

    return years;
  }

  /**
   * Извлечение данных сценариев для конкретного года
   * @param {number} yearIndex - Индекс года в таблице
   * @param {string} year - Год (строка)
   * @returns {Object} Данные сценариев для года
   */
  async extractYearScenarios(yearIndex, year) {
    console.log(`[PlanDataExtractor] Извлекаем сценарии для года ${year} (индекс ${yearIndex})`);
    
    const scenarios = {
      positive: { income: null },
      neutral: { income: null },
      negative: { income: null }
    };

    try {
      // Извлекаем данные для каждого сценария
      scenarios.positive.income = await this.extractScenarioValue(yearIndex, 'positive');
      scenarios.neutral.income = await this.extractScenarioValue(yearIndex, 'neutral'); 
      scenarios.negative.income = await this.extractScenarioValue(yearIndex, 'negative');

      console.log(`[PlanDataExtractor] Данные для года ${year}:`, {
        positive: scenarios.positive.income,
        neutral: scenarios.neutral.income,
        negative: scenarios.negative.income
      });

      return scenarios;
      
    } catch (error) {
      console.error(`[PlanDataExtractor] Ошибка извлечения сценариев для года ${year}:`, error);
      throw error;
    }
  }

  /**
   * Извлечение значения для конкретного сценария
   * @param {number} yearIndex - Индекс года
   * @param {string} scenario - Тип сценария (positive/neutral/negative)
   * @returns {string} Значение из поля
   */
  async extractScenarioValue(yearIndex, scenario) {
    try {
      // Формируем resource-id для поиска элемента
      const resourceId = `plans.${yearIndex}.income_${scenario}`;
      console.log(`[PlanDataExtractor] Ищем элемент с resource-id: ${resourceId}`);
      
      // Ищем элемент по resource-id
      const element = await $(`android=new UiSelector().resourceId("${resourceId}")`);
      
      if (await element.isExisting()) {
        const value = await element.getText();
        console.log(`[PlanDataExtractor] Найдено значение для ${scenario} (год ${yearIndex}): "${value}"`);
        return value;
      } else {
        throw new Error(`Элемент с resource-id "${resourceId}" не найден`);
      }
      
    } catch (error) {
      console.error(`[PlanDataExtractor] Ошибка извлечения значения для ${scenario} (год ${yearIndex}):`, error);
      throw error;
    }
  }

  /**
   * Извлечение базовых параметров плана (из предыдущих экранов или переданных данных)
   * @param {Object} testData - Данные из теста
   * @param {Object} indexationSettings - Настройки индексации из UI (опционально)
   * @returns {Object} Базовые параметры плана
   */
  buildBasePlanData(testData, indexationSettings = null) {
    console.log('[PlanDataExtractor] Формируем базовые данные плана');
    
    // Используем переданные настройки индексации или дефолтные значения
    // indexationSettings приходит из PlanPage.getIndexationSettings() в формате:
    // { income: { positive: 25, neutral: 15, negative: 5 }, expense: 15 }
    const incomeIndexation = indexationSettings?.income || {
      positive: 25,
      neutral: 15,
      negative: 5
    };
    
    // TODO: ИСПОЛЬЗОВАНИЕ ИНДЕКСАЦИИ РАСХОДОВ - ДЕФОЛТНОЕ ЗНАЧЕНИЕ ИЗ UI
    // TODO: Сейчас indexationSettings.expense содержит дефолтное значение из поля 6 (не введенное вручную)
    // TODO: После исправления бага с клавиатурой это будет значение, введенное пользователем
    // TODO: Убедиться что расчеты используют правильное значение индексации расходов
    // TODO: Проверить что все формулы в PlanCalculationValidator используют expenseIndexation корректно
    const expenseIndexation = indexationSettings?.expense || 15;
    
    console.log('[PlanDataExtractor] Используем индексацию доходов:', incomeIndexation);
    console.log('[PlanDataExtractor] Используем индексацию расходов:', expenseIndexation);
    console.log('[PlanDataExtractor] ⚠️ Индексация расходов взята из UI (дефолт), не введена вручную');
    
    return {
      monthlyIncome: testData.incomeAmount || 150000,
      monthlyExpenses: testData.expenseAmount || 120000,
      incomeIndexation: {
        positive: {
          rate: incomeIndexation.positive,  // Используем извлеченное значение
          probability: 30
        },
        neutral: {
          rate: incomeIndexation.neutral,   // Используем извлеченное значение
          probability: 50  
        },
        negative: {
          rate: incomeIndexation.negative,  // Используем извлеченное значение
          probability: 20
        }
      },
      expenseIndexation: expenseIndexation  // Используем извлеченное значение (ДЕФОЛТНОЕ из UI, не введенное)
    };
  }

  /**
   * Проверка доступности элементов на экране
   * @returns {boolean} Доступны ли элементы для извлечения
   */
  async isDataAvailable() {
    try {
      // Проверяем наличие хотя бы одного элемента с resource-id plans.0.income_positive
      const firstElement = await $('android=new UiSelector().resourceId("plans.0.income_positive")');
      const isAvailable = await firstElement.isExisting();
      
      console.log(`[PlanDataExtractor] Данные ${isAvailable ? 'доступны' : 'недоступны'} для извлечения`);
      return isAvailable;
      
    } catch (error) {
      console.log('[PlanDataExtractor] Данные недоступны для извлечения:', error.message);
      return false;
    }
  }

  /**
   * Ожидание загрузки данных на экране
   * @param {number} timeout - Таймаут ожидания в мс
   * @returns {boolean} Загружены ли данные
   */
  async waitForDataLoad(timeout = 10000) {
    console.log('[PlanDataExtractor] Ожидаем загрузки данных плана');
    
    try {
      const firstElement = await $('android=new UiSelector().resourceId("plans.0.income_positive")');
      await firstElement.waitForExist({ timeout });
      
      console.log('[PlanDataExtractor] Данные плана загружены');
      return true;
      
    } catch (error) {
      console.error('[PlanDataExtractor] Данные плана не загрузились в течение заданного времени');
      return false;
    }
  }
}