// === ИМПОРТЫ И ИНИЦИАЛИЗАЦИЯ ===
import { $ } from '@wdio/globals';          // Функция поиска элементов WebDriverIO
import ScrollHelperDefault, { ScrollHelper as ScrollHelperNamed } from '../utils/scrollHelper.js';

// Определяем корректный класс ScrollHelper с учётом разных экспортов (default или named)
const ScrollHelper = ScrollHelperNamed || ScrollHelperDefault;

export default class BasePage {
  
  // === МЕТОД: ОЖИДАНИЕ ЭЛЕМЕНТА (ОСНОВНОЙ) - ЗАКОММЕНТИРОВАН ===
  // Ждет появления, отображения и активации элемента
  // timeout: максимальное время ожидания (по умолчанию 10 сек). Изменить: передать другое значение
  /* ЗАКОММЕНТИРОВАНО - ТЕСТИРУЕМ БЕЗ ЭТОГО МЕТОДА
  async waitForElement(selectorOrElement, timeout = 10000) {
    // Определяем элемент: либо создаем из селектора, либо используем готовый
    const element =
      typeof selectorOrElement === 'string' ? $(selectorOrElement) : selectorOrElement;
    
    try {
      // ШАГ 1: Ждем появления элемента в DOM
      await element.waitForExist({
        timeout,              // Общий таймаут (10 сек по умолчанию)
        interval: 500,       // Интервал проверки 500 мс. Изменить: interval: 500 для частых проверок
        timeoutMsg: `Элемент не найден: ${
          typeof selectorOrElement === 'string' ? selectorOrElement : '<element>'
        }`,
      });
      // ШАГ 2: Ждем чтобы элемент стал видимым на экране
      await element.waitForDisplayed({
        timeout,              // Тот же таймаут
        interval: 500,       // Интервал проверки 500 мс. Изменить: interval: 500
        timeoutMsg: `Элемент не отображается: ${
          typeof selectorOrElement === 'string' ? selectorOrElement : '<element>'
        }`,
      });
      
      // ШАГ 3: Ждем чтобы элемент стал активным (не disabled)
      await browser.waitUntil(async () => await element.isEnabled(), {
        timeout: timeout / 2,  // Половина от общего таймаута (5 сек по умолчанию)
        interval: 2000,        // Интервал проверки 2 сек. Изменить: interval: 500
        timeoutMsg: `Элемент не активен: ${
          typeof selectorOrElement === 'string' ? selectorOrElement : '<element>'
        }`,
      });
      
      // Небольшая пауза для стабильности после всех проверок
      await browser.pause(500);  // Пауза 500мс. Изменить: pause(200) для быстроты
      return element;  // Возвращаем готовый к использованию элемент
      
    } catch (err) {
      // Обрабатываем ошибки ожидания
      const sel = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
      throw new Error(`waitForElement: ${sel} не готов. ${err?.message || err}`);
    }
  }
  КОНЕЦ ЗАКОММЕНТИРОВАННОГО МЕТОДА */

  // === МЕТОД: ПРОВЕРКА ОТОБРАЖЕНИЯ ЭЛЕМЕНТА (БЕЗ ОШИБОК) ===
  // Проверяет отображается ли элемент, возвращает true/false без выброса ошибок
  // timeout: время ожидания (по умолчанию 7 сек). Изменить: передать другое значение
  async isElementDisplayed(selector, timeout = 5000) {
    try {
      const element = $(selector);  // Создаем элемент из селектора
      
      // Ждем появления в DOM с интервалом 2 сек
      await element.waitForExist({ timeout, interval: 2000 });  // Изменить: interval: 500
      
      // Ждем отображения на экране с интервалом 2 сек  
      return await element.waitForDisplayed({ timeout, interval: 2000 });  // Изменить: interval: 500
      
    } catch {
      return false;  // Возвращаем false при любой ошибке (элемент не найден/не отображается)
    }
  }

  // === МЕТОД: КЛИК ПО ЭЛЕМЕНТУ ===
  // Ждет готовности элемента и кликает по нему
  // timeout: время ожидания (по умолчанию 10 сек). Изменить: передать другое значение
  async click(selectorOrElement, timeout = 5000) {
    const selector = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
    
    // Получаем готовый элемент: либо ждем его, либо используем переданный
    const element =
      typeof selectorOrElement === 'string'
        ? $(selectorOrElement)  // ЗАКОММЕНТИРОВАНО: await this.waitForElement(selectorOrElement, timeout)
        : await selectorOrElement;  // Используем готовый элемент
        
    try {
      // Дополнительная проверка кликабельности (отображается И активен)
      await browser.waitUntil(
        async () => (await element.isDisplayed()) && (await element.isEnabled()),
        {
          timeout: Math.min(timeout / 2, 3500),  // Максимум 3.5 сек или половина от общего таймаута
          interval: 1000,                        // Проверяем каждые 1 сек. Изменить: interval: 500
          timeoutMsg: 'Элемент не кликабелен',
        },
      );
      
      // Выполняем клик
      await element.click();
      
      // Пауза после клика для стабильности
      await browser.pause(500);  // Пауза 500мс. Изменить: pause(200) для быстроты
      return element;  // Возвращаем элемент после успешного клика
      
    } catch (error) {
      // Собираем расширенную отладочную информацию при ошибке
      const elementInfo = await this.getElementDebugInfo(element, selector);
      
      // Создаем расширенную ошибку с деталями элемента
      const enhancedError = new Error(
        `Click failed for element "${selector}" in method "click"\nElement info: ${elementInfo}\nOriginal error: ${error.message}`,
      );
      
      // Добавляем дополнительные свойства для отладки
      enhancedError.selector = selector;
      enhancedError.method = 'click';
      enhancedError.elementInfo = elementInfo;
      throw enhancedError;
    }
  }

  // === МЕТОД: ВВОД ЗНАЧЕНИЯ В ПОЛЕ ===
  // Ждет готовности поля ввода и устанавливает значение
  // timeout: время ожидания (по умолчанию 10 сек). Изменить: передать другое значение
  async setValue(selectorOrElement, value, timeout = 5000) {
    const selector = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
    
    // Получаем готовый элемент
    const element =
      typeof selectorOrElement === 'string'
        ? $(selectorOrElement)  // ЗАКОММЕНТИРОВАНО: await this.waitForElement(selectorOrElement, timeout)
        : await selectorOrElement;
        
    try {
      // Проверяем готовность поля для ввода
      await browser.waitUntil(
        async () => (await element.isDisplayed()) && (await element.isEnabled()),
        { 
          timeout: timeout / 2,    // Половина от общего таймаута
          interval: 1000,          // Проверяем каждые 1 сек. Изменить: interval: 500
          timeoutMsg: 'Элемент не готов для ввода' 
        },
      );
      
      // Кликаем по полю для фокуса
      await element.click();
      await browser.pause(500);    // Пауза после клика. Изменить: pause(200)
      
      // Устанавливаем значение
      await element.setValue(value.toString());  // Конвертируем в строку на всякий случай
      await browser.pause(500);    // Пауза после ввода. Изменить: pause(200)
      
      // Нажимаем Enter для подтверждения
      await driver.keys(['Enter']);
      await browser.pause(500);    // Пауза после Enter. Изменить: pause(200)
      return element;
    } catch (error) {
      // Собираем отладочную информацию об элементе при ошибке
      const elementInfo = await this.getElementDebugInfo(element, selector);
      
      // Создаем расширенную ошибку с подробностями
      const enhancedError = new Error(
        `SetValue failed for element "${selector}" in method "setValue"\nValue: "${value}"\nElement info: ${elementInfo}\nOriginal error: ${error.message}`,
      );
      
      // Добавляем дополнительные свойства для отладки
      enhancedError.selector = selector;
      enhancedError.method = 'setValue';
      enhancedError.elementInfo = elementInfo;
      throw enhancedError;
    }
  }

  // === МЕТОД: ВВОД ЦИФР ПО ОДНОЙ ===
  // Специальный метод для пошагового ввода цифр (например, для PIN-кодов)
  // timeout: время ожидания (по умолчанию 10 сек). Изменить: передать другое значение
  async typeDigits(selectorOrElement, value, timeout = 3000) {
    const selector = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
    
    // Получаем готовый элемент
    const element =
      typeof selectorOrElement === 'string'
        ? $(selectorOrElement)  // ЗАКОММЕНТИРОВАНО: await this.waitForElement(selectorOrElement, timeout)
        : await selectorOrElement;
        
    try {
      // Проверяем готовность поля для ввода цифр
      await browser.waitUntil(
        async () => (await element.isDisplayed()) && (await element.isEnabled()),
        { 
          timeout: timeout / 2, 
          interval: 500,  // Проверяем каждые 0.5 сек. Изменить: interval: 500
          timeoutMsg: 'Элемент не готов для ввода цифр' 
        },
      );
      
      // Кликаем по полю для фокуса
      await element.click();
      await browser.pause(150);  // Короткая пауза. Изменить: pause(50)
      
      // Вводим каждую цифру по отдельности
      for (const digit of value.toString()) {
        await driver.keys([digit]);  // Отправляем цифру напрямую драйверу
        await browser.pause(120);    // Пауза между цифрами. Изменить: pause(50)
      }
      
      // Подтверждаем ввод нажатием Enter
      await driver.keys(['Enter']);
      await browser.pause(200);  // Пауза после Enter. Изменить: pause(100)
      return element;
      
    } catch (error) {
      // Собираем отладочную информацию при ошибке
      const elementInfo = await this.getElementDebugInfo(element, selector);
      
      // Создаем расширенную ошибку с подробностями
      const enhancedError = new Error(
        `TypeDigits failed for element "${selector}" in method "typeDigits"\nValue: "${value}"\nElement info: ${elementInfo}\nOriginal error: ${error.message}`,
      );
      
      // Добавляем дополнительные свойства для отладки
      enhancedError.selector = selector;
      enhancedError.method = 'typeDigits';
      enhancedError.elementInfo = elementInfo;
      throw enhancedError;
    }
  }

  // === МЕТОД: СНЯТИЕ ФОКУСА С АКТИВНОГО ЭЛЕМЕНТА ===
  // Убирает фокус с текущего активного элемента (например, после ошибки ввода)
  async blurActiveElement() {
    await driver.keys(['Enter']);  // Нажимаем Enter для снятия фокуса
    await browser.pause(1000);     // Пауза для обработки. Изменить: pause(500)
  }

  // === МЕТОД: СБОР ОТЛАДОЧНОЙ ИНФОРМАЦИИ ===
  // Собирает подробную информацию об элементе для диагностики ошибок
  // element: WebElement для анализа, selector: строка селектора для контекста
  async getElementDebugInfo(element, selector) {
    const info = [];  // Массив для хранения отладочной информации
    
    try {
      // Добавляем базовую информацию о селекторе
      info.push(`Selector: "${selector}"`);
      
      // Проверяем видимость элемента (безопасно)
      try {
        info.push(`isDisplayed: ${await element.isDisplayed()}`);
      } catch (e) {
        info.push(`isDisplayed: error - ${e.message}`);
      }
      
      // Проверяем доступность элемента (безопасно)
      try {
        info.push(`isEnabled: ${await element.isEnabled()}`);
      } catch (e) {
        info.push(`isEnabled: error - ${e.message}`);
      }
      // Проверяем кликабельность элемента (безопасно)
      try {
        info.push(`isClickable: ${await element.isClickable()}`);
      } catch (e) {
        info.push(`isClickable: error - ${e.message}`);
      }
      
      // Получаем размеры и расположение элемента (безопасно)
      try {
        const location = await element.getLocation();
        const size = await element.getSize();
        info.push(
          `Rect: x=${location.x}, y=${location.y}, width=${size.width}, height=${size.height}`,
        );
      } catch (e) {
        info.push(`Rect: error - ${e.message}`);
      }
      
      // Получаем текстовое содержимое элемента (безопасно)
      try {
        const text = await element.getText();
        info.push(`Text: "${text}"`);
      } catch (e) {
        info.push(`Text: error - ${e.message}`);
      }
      
      // Получаем все HTML атрибуты элемента (безопасно)
      try {
        const attributes = await browser.execute((el) => {
          const result = {};
          for (let i = 0; i < el.attributes.length; i++) {
            const attr = el.attributes[i];
            result[attr.name] = attr.value;
          }
          return result;
        }, element);
        info.push(`Attributes: ${JSON.stringify(attributes)}`);
      } catch (e) {
        info.push(`Attributes: error - ${e.message}`);
      }
      
    } catch (error) {
      // Если даже сбор информации не удался
      info.push(`General element info error: ${error.message}`);
    }
    
    // Возвращаем всю собранную информацию в виде строки
    return info.join('; ');  // Соединяем через точку с запятой для читаемости
  }

  // === МЕТОД: ПРОКРУТКА И КЛИК ===
  // Прокручивает экран до элемента и кликает по нему
  // selector: селектор элемента, direction: направление ('up'/'down'), debug: включить отладку
  async scrollAndClick(selector, direction = 'down', debug = false) {
    try {
      // Используем ScrollHelper для поиска и клика с прокруткой
      const result = await ScrollHelper.scrollAndClick(selector, direction, { debug });
      
      // Проверяем результат операции
      if (!result) {
        const error = new Error(
          `ScrollAndClick failed: element "${selector}" not found after scrolling ${direction}`,
        );
        error.selector = selector;
        error.method = 'scrollAndClick';
        error.direction = direction;
        throw error;
      }
      return result;
      
    } catch (error) {
      // Если это уже обогащенная ошибка, просто пробрасываем
      if (error.selector) throw error;
      
      // Создаем обогащенную ошибку
      const enhancedError = new Error(
        `ScrollAndClick failed for element "${selector}" in method "scrollAndClick"\nDirection: ${direction}\nOriginal error: ${error.message}`,
      );
      
      // Добавляем дополнительные свойства для отладки
      enhancedError.selector = selector;
      enhancedError.method = 'scrollAndClick';
      enhancedError.direction = direction;
      throw enhancedError;
    }
  }

  // === МЕТОД: ПРОКРУТКА ДО ЭЛЕМЕНТА ===
  // Прокручивает экран до элемента БЕЗ клика (только находит и показывает)
  // selector: селектор элемента, direction: направление ('up'/'down'), debug: включить отладку
  async scrollToElement(selector, direction = 'down', debug = false) {
    try {
      // Используем ScrollHelper для поиска элемента с прокруткой
      const result = await ScrollHelper.scrollToElement(selector, direction, { debug });
      
      // Проверяем что элемент найден
      if (!result) {
        const error = new Error(
          `ScrollToElement failed: element "${selector}" not found after scrolling ${direction}`,
        );
        error.selector = selector;
        error.method = 'scrollToElement';
        error.direction = direction;
        throw error;
      }
      return result;
      
    } catch (error) {
      // Если это уже обогащенная ошибка, просто пробрасываем
      if (error.selector) throw error;
      
      // Создаем обогащенную ошибку
      const enhancedError = new Error(
        `ScrollToElement failed for element "${selector}" in method "scrollToElement"\nDirection: ${direction}\nOriginal error: ${error.message}`,
      );
      
      // Добавляем дополнительные свойства для отладки
      enhancedError.selector = selector;
      enhancedError.method = 'scrollToElement';
      enhancedError.direction = direction;
      throw enhancedError;
    }
  }

  // === МЕТОД: ПРОКРУТКА ДО КРАЯ ЭКРАНА ===
  // Прокручивает экран до самого края в указанном направлении
  // direction: 'up'/'down', options: {maxSwipes: число попыток (10), debug: отладка (false)}
  async scrollToEdge(direction, options) {
    const maxAttempts = options?.maxSwipes || 10;  // По умолчанию 10 попыток. Изменить: maxSwipes: 5
    const debug = options?.debug || false;         // Отладка выключена. Изменить: debug: true
    
    if (debug)
      console.log(`[BasePage] scrollToEdge ${direction} начинаем, maxAttempts=${maxAttempts}`);
      
    // Для малого количества попыток используем более надежный метод
    if (maxAttempts <= 5) {
      if (debug)
        console.log('[BasePage] Используем scrollBySteps вместо scrollToEdge для надёжности');
      await this.scrollBySteps(direction, maxAttempts, debug);
      return;
    }
    
    // Выбираем метод ScrollHelper в зависимости от направления
    if (direction === 'up') {
      await ScrollHelper.scrollToTop({ maxAttempts, debug });       // Прокрутка к верху
    } else {
      await ScrollHelper.scrollToBottom({ maxAttempts, debug });    // Прокрутка к низу
    }
  }

  // === МЕТОД: ПРОКРУТКА НА ОПРЕДЕЛЕННОЕ КОЛИЧЕСТВО ШАГОВ ===
  // Выполняет точное количество свайпов в указанном направлении
  // direction: 'up'/'down', steps: количество свайпов, debug: включить отладку
  async scrollBySteps(direction, steps, debug = false) {
    await ScrollHelper.scrollBySteps(direction, steps, { debug });  // Делегируем ScrollHelper
  }
}

// === КОНЕЦ КЛАССА BasePage ===
// Этот класс содержит все основные методы для взаимодействия с элементами:
// - waitForElement: ЗАКОММЕНТИРОВАН ДЛЯ ТЕСТИРОВАНИЯ
// - click/setValue/typeDigits: взаимодействие с элементами (теперь используют прямой $(selector))
// - scroll методы: поиск элементов с прокруткой
// - отладочные методы: сбор информации об ошибках
