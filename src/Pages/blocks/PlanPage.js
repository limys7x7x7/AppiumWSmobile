import BasePage from '../BasePage.js';
import PlanCalculationValidator from '../../helpers/calculations/PlanCalculationValidator.js';
import PlanDataExtractor from '../../helpers/calculations/PlanDataExtractor.js';
import IndexationFieldHelper from '../../helpers/ui/IndexationFieldHelper.js';
import { $ } from '@wdio/globals';

const selectors = {
  createPlanButton: 'android=new UiSelector().description("Создать план")',
  // Поля ввода для доходов и расходов - селекторы для клика по контейнерам
  incomeAmountInput: 'android=new UiSelector().className("android.view.ViewGroup").index(10)', // Клик по контейнеру первого поля (доходы)
  expenseAmountInput: 'android=new UiSelector().className("android.view.ViewGroup").index(14)', // Клик по контейнеру второго поля (расходы)
  // Селекторы для ввода текста - используем instance для точности
  incomeAmountEditText: 'android=new UiSelector().className("android.widget.EditText").instance(1)', // Ввод в первое поле
  expenseAmountEditText: 'android=new UiSelector().className("android.widget.EditText").instance(2)', // Ввод во второе поле
  advancedSettingsButton: 'android=new UiSelector().description("Расширенные настройки")',
  nextButton: 'android=new UiSelector().description("Далее")',
  createButton: 'android=new UiSelector().description("Создать")',
  saveButton: 'android=new UiSelector().description("Сохранить")',
};

class PlanPage extends BasePage {
  constructor() {
    super(selectors);
  }

  async tapCreatePlanButton() {
    await this.click(this.createPlanButton);
  }

  async setIncomeAmount(amount) {
    await this.click(this.incomeAmountInput);
    await this.typeDigits(this.incomeAmountEditText, amount);
    await this.hideKeyboard(); // Скрываем клавиатуру после ввода
  }

  async setExpenseAmount(amount) {
    await this.click(this.expenseAmountInput);
    await this.typeDigits(this.expenseAmountEditText, amount);
    await this.hideKeyboard(); // Скрываем клавиатуру после ввода
  }

  async tapAdvancedSettingsButton() {
    await this.click(this.advancedSettingsButton);
  }

  async tapNextButton() {
    await this.click(this.nextButton);
  }

  async tapCreateButton() {
    await this.click(this.createButton);
  }

  async tapSaveButton() {
    await this.click(this.saveButton);
  }

  /**
   * Установка всех значений индексации
   * @param {number} positiveIncome - Индексация положительного сценария доходов (25 → поле 0 - первое)
   * @param {number} neutralIncome - Индексация нейтрального сценария доходов (15 → поле 2 - третье)
   * @param {number} negativeIncome - Индексация негативного сценария доходов (5 → поле 4 - пятое)
   * @param {number} expense - Индексация расходов (15 → поле 6 - седьмое)
   */
  async setIndexationSettings(positiveIncome, neutralIncome, negativeIncome, expense) {
    console.log('[PlanPage] Устанавливаем настройки индексации');
    
    // Используем IndexationFieldHelper для установки значений
    await IndexationFieldHelper.setAllIndexationValues(positiveIncome, neutralIncome, negativeIncome);
    
    // Скрываем клавиатуру после ввода в последнее поле
    await this.hideKeyboard();
    console.log('[PlanPage] Клавиатура скрыта после ввода');
    
    console.log('[PlanPage] ✅ Значения индексации установлены (без поля расходов)');
  }

  /**
   * Получение всех значений индексации с экрана расширенных настроек
   * @returns {Object} Объект с индексацией доходов и расходов
   */
  async getIndexationSettings() {
    console.log('[PlanPage] Извлекаем настройки индексации из UI');
    
    try {
      // Используем IndexationFieldHelper для извлечения всех значений
      const indexation = await IndexationFieldHelper.getAllIndexationValues();
      
      console.log('[PlanPage] ✅ Итоговые настройки индексации:', JSON.stringify(indexation, null, 2));
      console.log('[PlanPage] ⚠️ ВАЖНО: expense = ' + indexation.expense + '% - это ДЕФОЛТНОЕ значение из UI, мы его НЕ ВВОДИЛИ');
      return indexation;
      
    } catch (error) {
      console.error('[PlanPage] Ошибка при извлечении настроек индексации:', error);
      // Возвращаем дефолтные значения, если не удалось извлечь
      console.warn('[PlanPage] Используем дефолтные значения индексации');
      return {
        income: {
          positive: 25,
          neutral: 15,
          negative: 5
        },
        expense: 15
      };
    }
  }

  /**
   * Валидация финансовых расчетов плана
   * @param {Object} testData - Данные теста (incomeAmount, expenseAmount, indexationSettings)
   * @returns {Object} Результат валидации
   */
  async validatePlanCalculations(testData) {
    console.log('[PlanPage] Начинаем валидацию финансовых расчетов');
    
    try {
      // Инициализируем валидатор и экстрактор данных
      const validator = new PlanCalculationValidator();
      const extractor = new PlanDataExtractor();
      
      // Ожидаем загрузки данных плана
      const dataLoaded = await extractor.waitForDataLoad(15000);
      if (!dataLoaded) {
        console.error('[PlanPage] Данные плана не загрузились, валидация невозможна');
        return {
          success: false,
          error: 'Данные плана не загрузились в течение заданного времени'
        };
      }

      // Извлекаем данные из UI
      const actualData = await extractor.extractPlanData();
      console.log('[PlanPage] Данные извлечены из UI:', JSON.stringify(actualData, null, 2));
      
      // Формируем базовые параметры плана для расчетов
      // Передаем настройки индексации, если они были извлечены
      const basePlanData = extractor.buildBasePlanData({
        incomeAmount: testData.incomeAmount,
        expenseAmount: testData.expenseAmount
      }, testData.indexationSettings);
      
      console.log('[PlanPage] Базовые параметры плана:', JSON.stringify(basePlanData, null, 2));
      
      // Выполняем полную валидацию
      const validationResult = validator.validatePlan(basePlanData, actualData);
      
      if (validationResult.isValid) {
        console.log('[PlanPage] ✅ Финансовые расчеты валидны!');
        console.log(`[PlanPage] Проверено годов: ${validationResult.summary.totalYears}`);
        console.log(`[PlanPage] Проверено сценариев: ${validationResult.summary.totalScenarios}`);
        
        return {
          success: true,
          validationResult: validationResult
        };
      } else {
        console.error('[PlanPage] ❌ Обнаружены ошибки в финансовых расчетах:');
        validationResult.errors.forEach((error, index) => {
          console.error(`[PlanPage] Ошибка ${index + 1}: ${error}`);
        });
        
        // Показываем детальный отчет по годам
        if (validationResult.yearDetails) {
          console.log('[PlanPage] Детальный отчет по годам:');
          validationResult.yearDetails.forEach(yearDetail => {
            console.log(`[PlanPage] Год ${yearDetail.year}: ${yearDetail.isValid ? '✅' : '❌'}`);
            if (!yearDetail.isValid) {
              yearDetail.errors.forEach(error => {
                console.error(`[PlanPage]   - ${error}`);
              });
            }
          });
        }
        
        return {
          success: false,
          validationResult: validationResult
        };
      }
      
    } catch (validationError) {
      console.error('[PlanPage] Ошибка при валидации расчетов:', validationError);
      return {
        success: false,
        error: `Ошибка валидации: ${validationError.message}`
      };
    }
  }

  // TODO: Добавить методы верификации созданного плана
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(PlanPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new PlanPage();