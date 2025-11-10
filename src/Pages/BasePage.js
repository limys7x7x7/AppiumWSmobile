// === ИМПОРТЫ И ИНИЦИАЛИЗАЦИЯ ===
import { $ } from '@wdio/globals';          // Функция поиска элементов WebDriverIO
import ScrollHelperDefault, { ScrollHelper as ScrollHelperNamed } from '../utils/scrollHelper.js';

// Определяем корректный класс ScrollHelper с учётом разных экспортов (default или named)
const ScrollHelper = ScrollHelperNamed || ScrollHelperDefault;

export default class BasePage {
  
  // === МЕТОД: ОЖИДАНИЕ ЭЛЕМЕНТА (ОСНОВНОЙ) ===
  // Ждет появления, отображения и активации элемента
  // timeout: максимальное время ожидания (по умолчанию 7 сек). Изменить: передать другое значение
  async waitForElement(selectorOrElement, timeout = 7000) {  // ОПТИМИЗИРОВАНО: 7 сек вместо 10
    // Определяем элемент: либо создаем из селектора, либо используем готовый
    const element =
      typeof selectorOrElement === 'string' ? $(selectorOrElement) : selectorOrElement;
    
    try {
      // ШАГ 1: Ждем появления элемента в DOM
      await element.waitForExist({
        timeout,              // Общий таймаут (10 сек по умолчанию)
        interval: 300,       // ОПТИМИЗИРОВАНО: 300ms для быстрой проверки
        timeoutMsg: `Элемент не найден: ${
          typeof selectorOrElement === 'string' ? selectorOrElement : '<element>'
        }`,
      });
      // ШАГ 2: Ждем чтобы элемент стал видимым на экране
      await element.waitForDisplayed({
        timeout,              // Тот же таймаут
        interval: 300,       // ОПТИМИЗИРОВАНО: 300ms для быстрой проверки
        timeoutMsg: `Элемент не отображается: ${
          typeof selectorOrElement === 'string' ? selectorOrElement : '<element>'
        }`,
      });
      
      // ШАГ 3: Ждем чтобы элемент стал активным (не disabled)
      await browser.waitUntil(async () => await element.isEnabled(), {
        timeout: 3000,  // ОПТИМИЗИРОВАНО: 3 сек (элемент уже найден и отображен)
        interval: 300,        // ОПТИМИЗИРОВАНО: 300ms для проверки активности
        timeoutMsg: `Элемент не активен: ${
          typeof selectorOrElement === 'string' ? selectorOrElement : '<element>'
        }`,
      });
      
      // Небольшая пауза для стабильности после всех проверок
      await browser.pause(100);  // ОПТИМИЗИРОВАНО: 100ms для быстроты
      return element;  // Возвращаем готовый к использованию элемент
      
    } catch (err) {
      // Обрабатываем ошибки ожидания
      const sel = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
      throw new Error(`waitForElement: ${sel} не готов. ${err?.message || err}`);
    }
  }

  // === МЕТОД: ПРОВЕРКА ОТОБРАЖЕНИЯ ЭЛЕМЕНТА (БЕЗ ОШИБОК) ===
  // Проверяет отображается ли элемент, возвращает true/false без выброса ошибок
  // timeout: время ожидания (по умолчанию 7 сек). Изменить: передать другое значение
  async isElementDisplayed(selector, timeout = 5000) {
    try {
      const element = $(selector);  // Создаем элемент из селектора
      
      // Ждем появления в DOM с интервалом 300ms
      await element.waitForExist({ timeout, interval: 300 });  // ОПТИМИЗИРОВАНО: 300ms
      
      // Ждем отображения на экране с интервалом 300ms  
      return await element.waitForDisplayed({ timeout, interval: 300 });  // ОПТИМИЗИРОВАНО: 300ms
      
    } catch {
      return false;  // Возвращаем false при любой ошибке (элемент не найден/не отображается)
    }
  }

  // === МЕТОД: КЛИК ПО ЭЛЕМЕНТУ ===
  // Ждет готовности элемента и кликает по нему
  // timeout: время ожидания (по умолчанию 7 сек). Изменить: передать другое значение
  async click(selectorOrElement, timeout = 7000) {  // ОПТИМИЗИРОВАНО: 7 сек вместо 10
    const selector = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
    
    // Получаем готовый элемент: либо ждем его, либо используем переданный
    const element =
      typeof selectorOrElement === 'string'
        ? await this.waitForElement(selectorOrElement, timeout)  // ВКЛЮЧЕНО: умное ожидание
        : selectorOrElement;  // Используем готовый элемент
        
    try {
      // Дополнительная проверка кликабельности через getAttribute (для Android/RN)
      // ВАЖНО: НЕ используем isClickable() - он не работает на мобильных (вызывает execute/sync)
      await browser.waitUntil(
        async () => {
          try {
            const clickableAttr = await element.getAttribute('clickable');
            // Для Android: проверяем атрибут clickable
            if (clickableAttr !== null) {
              return clickableAttr === 'true';
            }
            // Если атрибута нет (не Android), считаем элемент кликабельным
            return true;
          } catch (err) {
            console.warn(`[BasePage.click] Ошибка проверки clickable: ${err.message}`);
            // ОПТИМИЗИРОВАНО: Прерываем waitUntil сразу вместо продолжения цикла
            throw err;
          }
        },
        {
          timeout: 3000,  // 3 секунды на финальную проверку кликабельности
          interval: 200,  // ОПТИМИЗИРОВАНО: 200ms для быстрой проверки
          timeoutMsg: 'Элемент не кликабелен (clickable=false)',
        },
      );
      
      // Выполняем клик
      await element.click();
      
      // Пауза после клика для стабильности
      await browser.pause(100);  // ОПТИМИЗИРОВАНО: 100ms для баланса скорости и стабильности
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

  // === МЕТОД: КЛИК ПО КООРДИНАТАМ ===
  // Выполняет тап по абсолютным координатам экрана
  // x: координата X (горизонтальная позиция)
  // y: координата Y (вертикальная позиция)
  async tapByCoordinates(x, y) {
    try {
      const deviceType = global.isRealDevice ? 'реальное устройство' : 'эмулятор';
      console.log(`[BasePage.tapByCoordinates] Клик по координатам: x=${x}, y=${y} (${deviceType})`);
      
      if (global.isRealDevice) {
        // === ДЛЯ РЕАЛЬНОГО УСТРОЙСТВА: используем mobile: clickGesture ===
        try {
          console.log(`[BasePage.tapByCoordinates] Попытка клика через mobile: clickGesture`);
          await driver.execute('mobile: clickGesture', {
            x: x,
            y: y
          });
          console.log(`[BasePage.tapByCoordinates] ✅ Клик выполнен через mobile: clickGesture`);
        } catch (gestureError) {
          // Если clickGesture не работает, пробуем альтернативный метод
          console.warn(`[BasePage.tapByCoordinates] ⚠️ mobile: clickGesture не сработал: ${gestureError.message}`);
          console.log(`[BasePage.tapByCoordinates] Попытка клика через touchPerform`);
          await driver.touchPerform([
            { action: 'press', options: { x: x, y: y } },
            { action: 'wait', options: { ms: 100 } },
            { action: 'release' }
          ]);
          console.log(`[BasePage.tapByCoordinates] ✅ Клик выполнен через touchPerform`);
        }
      } else {
        // === ДЛЯ ЭМУЛЯТОРА: используем W3C Actions API ===
        await driver.performActions([
          {
            type: 'pointer',
            id: 'finger1',
            parameters: { pointerType: 'touch' },
            actions: [
              { type: 'pointerMove', duration: 0, x: x, y: y },
              { type: 'pointerDown', button: 0 },
              { type: 'pause', duration: 100 },
              { type: 'pointerUp', button: 0 }
            ]
          }
        ]);
        
        // Освобождаем actions после использования
        await driver.releaseActions();
        console.log(`[BasePage.tapByCoordinates] ✅ Клик выполнен через W3C Actions API`);
      }
      
      // Пауза после тапа для стабильности
      await browser.pause(300);
      
    } catch (error) {
      console.error(`[BasePage.tapByCoordinates] ❌ Ошибка клика по координатам: ${error.message}`);
      throw new Error(`Tap by coordinates failed at (${x}, ${y}): ${error.message}`);
    }
  }

  // === МЕТОД: ВВОД ЗНАЧЕНИЯ В ПОЛЕ ===
  // Ждет готовности поля ввода и устанавливает значение
  // timeout: время ожидания (по умолчанию 10 сек). Изменить: передать другое значение
  async setValue(selectorOrElement, value, timeout = 10000) {
    const selector = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
    
    // Получаем готовый элемент
    const element =
      typeof selectorOrElement === 'string'
        ? await this.waitForElement(selectorOrElement, timeout)  // ВКЛЮЧЕНО: умное ожидание
        : selectorOrElement;
        
    try {
      // Проверяем готовность поля для ввода
      await browser.waitUntil(
        async () => (await element.isDisplayed()) && (await element.isEnabled()),
        { 
          timeout: timeout / 2,    // Половина от общего таймаута
          interval: 300,          // ОПТИМИЗИРОВАНО: 300ms для быстрой проверки
          timeoutMsg: 'Элемент не готов для ввода' 
        },
      );
      
      // Кликаем по полю для фокуса
      await element.click();
      await browser.pause(100);    // ОПТИМИЗИРОВАНО: 100ms после клика
      
      // Устанавливаем значение
      await element.setValue(value.toString());  // Конвертируем в строку на всякий случай
      await browser.pause(150);    // ОПТИМИЗИРОВАНО: 150ms после ввода
      
      // Нажимаем Enter для подтверждения
      await driver.keys(['Enter']);
      await browser.pause(200);    // ОПТИМИЗИРОВАНО: 200ms после Enter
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
  async typeDigits(selectorOrElement, value, timeout = 10000) {
    const selector = typeof selectorOrElement === 'string' ? selectorOrElement : '<element>';
    
    // Получаем готовый элемент
    const element =
      typeof selectorOrElement === 'string'
        ? await this.waitForElement(selectorOrElement, timeout)  // ВКЛЮЧЕНО: умное ожидание
        : selectorOrElement;
        
    try {
      // Проверяем готовность поля для ввода цифр
      await browser.waitUntil(
        async () => (await element.isDisplayed()) && (await element.isEnabled()),
        { 
          timeout: timeout / 2, 
          interval: 300,  // ОПТИМИЗИРОВАНО: 300ms для быстрой проверки
          timeoutMsg: 'Элемент не готов для ввода цифр' 
        },
      );
      
      // Кликаем по полю для фокуса
      await element.click();
      await browser.pause(50);  // ОПТИМИЗИРОВАНО: 50ms короткая пауза
      
      // Вводим каждую цифру по отдельности
      for (const digit of value.toString()) {
        await driver.keys([digit]);  // Отправляем цифру напрямую драйверу
        await browser.pause(30);    // ОПТИМИЗИРОВАНО: 30ms между цифрами
      }
      
      // Подтверждаем ввод нажатием Enter
      await driver.keys(['Enter']);
      await browser.pause(100);  // ОПТИМИЗИРОВАНО: 100ms после Enter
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
    await browser.pause(500);     // ОПТИМИЗИРОВАНО: 500ms вместо 1000ms
  }

  // === МЕТОД: СКРЫТИЕ КЛАВИАТУРЫ ===
  // Скрывает экранную клавиатуру на мобильном устройстве
  async hideKeyboard() {
    try {
      // Для Android используем встроенную команду hideKeyboard
      await driver.hideKeyboard();
      await browser.pause(300); // Пауза после скрытия клавиатуры
      console.log('[BasePage] Клавиатура скрыта');
    } catch (error) {
      console.log('[BasePage] Не удалось скрыть клавиатуру (возможно уже скрыта):', error.message);
    }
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
      // Проверяем кликабельность элемента (для Android используем getAttribute)
      try {
        const clickableAttr = await element.getAttribute('clickable');
        info.push(`isClickable: ${clickableAttr}`);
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
      
      // Получаем основные атрибуты элемента (безопасно для мобильных устройств)
      try {
        const attributes = {};
        // Получаем только ключевые атрибуты вместо всех (работает на мобильных)
        const attrNames = ['content-desc', 'resource-id', 'class', 'text', 'enabled', 'clickable'];
        for (const attrName of attrNames) {
          try {
            const value = await element.getAttribute(attrName);
            if (value !== null) attributes[attrName] = value;
          } catch {}
        }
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
  // direction: 'up'/'down', options: {maxSwipes: число попыток (3), debug: отладка (false)}
  async scrollToEdge(direction, options) {
    const maxAttempts = options?.maxSwipes || 3;  // ОПТИМИЗИРОВАНО: 3 вместо 10 попыток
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
