# Оптимизация логирования и повторных попыток

## Проблема

При запуске тестов в консоли выводилось огромное количество повторяющихся логов вида:

```
[0-0] 2025-10-18T07:41:44.615Z INFO webdriver: COMMAND findElement("xpath", "//android.widget.Button[@text="Got it"]")
[0-0] 2025-10-18T07:41:44.669Z INFO webdriver: RESULT { error: 'no such element', ... }
```

Это происходило 10-15 раз для каждой попытки найти элемент.

## Причины

1. **WebdriverIO по умолчанию** делает повторные попытки поиска элемента каждые **500ms** при использовании методов `waitForDisplayed()`, `waitForExist()` и т.д.

2. **Appium Server** был настроен с `logLevel: 'debug'`, что выводит ВСЕ команды WebDriver в консоль.

3. **В коде `prepareApp.js`** использовался цикл по 3 селекторам с timeout 2000ms каждый, что давало:
   - 3 селектора × ~4 попытки (2000ms / 500ms) = **~12 попыток**

## Решение

### 1. Добавлены глобальные настройки в `wdio.conf.js` (строки ~112-115)

```javascript
waitforTimeout: 10000,    // Глобальный таймаут для waitFor* методов (10 сек)
waitforInterval: 1000,    // Интервал между попытками (1 сек вместо 500ms)
```

**Эффект:** Теперь повторные попытки происходят не чаще чем раз в секунду, вместо двух раз в секунду.

### 2. Уменьшен уровень логирования Appium Server (строка ~123)

```javascript
logLevel: 'info',  // Было: 'debug'
```

**Эффект:** Appium больше не выводит низкоуровневые детали каждой команды WebDriver.

### 3. Оптимизирован поиск кнопки "Got it" в `prepareApp.js` (строки ~102-115)

```javascript
// Было: timeout: 2000
// Стало: timeout: 500, interval: 500
await gotItBtn.waitForDisplayed({ timeout: 500, interval: 500 });
```

**Эффект:** 
- Только **1 попытка** на селектор вместо 4
- Быстрая проверка (500ms вместо 2000ms)
- 3 селектора × 1 попытка = **всего 3 попытки** вместо 12

### 4. Оптимизирован ScrollHelper для быстрых проверок (строки 4-9, 119-158)

```javascript
const DEFAULT_OPTIONS = {
  maxAttempts: 10,
  pauseBetween: 500,
  debug: false,
  timeout: 3000,
  quickCheckTimeout: 500,   // Новый параметр для быстрых проверок
};

// В методе scrollToElement используется quickCheckTimeout вместо 1000ms
await element.waitForExist({ timeout: opts.quickCheckTimeout, interval: opts.quickCheckTimeout });
```

**Эффект:**
- **Быстрая проверка** элемента после каждого свайпа (500ms вместо 1000ms)
- При 10 попытках прокрутки: **~5 секунд** вместо ~10 секунд на поиск
- В `scrollAndClick`: после нахождения элемента клик происходит с коротким timeout (1000ms, interval 500ms)
- Меньше повторных вызовов `findElements` в логах

## Итоговый результат

| Параметр | До оптимизации | После оптимизации | Улучшение |
|----------|----------------|-------------------|-----------|
| Попыток поиска кнопки "Got it" | ~12-15 | 3 | **-75%** |
| Попыток поиска при scrollAndClick | ~10-20 | ~3-5 | **-75%** |
| Интервал между попытками | 500ms | 1000ms | -50% частоты |
| Быстрая проверка элемента (scrollHelper) | 1000ms | 500ms | **+50% скорости** |
| Уровень логирования Appium | debug | info | меньше деталей |
| Время проверки одного попапа | ~6 сек (3×2сек) | ~1.5 сек (3×500ms) | **-75%** |
| Время поиска с прокруткой (10 попыток) | ~20 сек | ~7-10 сек | **-50%** |

## Проблемные паттерны и их решения

### Проблема: Множественные вызовы `findElements` для одного селектора

**Пример из логов:**
```
[0-0] 2025-10-18T08:22:02.624Z INFO webdriver: COMMAND findElements("accessibility id", "Выйти")
[0-0] 2025-10-18T08:22:02.835Z INFO webdriver: RESULT []
[0-0] 2025-10-18T08:22:03.623Z INFO webdriver: COMMAND findElements("accessibility id", "Выйти")
[0-0] 2025-10-18T08:22:03.834Z INFO webdriver: RESULT []
... (повторяется 20+ раз)
```

**Причина:** Метод `scrollAndClick` использовал:
- `waitForExist({ timeout: 1000 })` — 1 попытка в секунду с новым `waitforInterval: 1000`
- 10 попыток прокрутки = 10+ секунд поиска
- Затем еще `waitForExist({ timeout: 3000 })` и `waitForDisplayed({ timeout: 3000 })` = еще 6 попыток

**Решение:** 
1. Добавлен параметр `quickCheckTimeout: 500` для быстрых проверок в `scrollToElement`
2. В `scrollAndClick` после нахождения элемента используется короткий timeout (1000ms) вместо 3000ms
3. Добавлен явный `interval: 500` для финального клика

**Результат:** Вместо 20+ попыток теперь ~3-5 попыток на одну операцию scrollAndClick.

## Дополнительные настройки

Если нужно еще больше уменьшить количество логов:

```bash
# Установить уровень логирования WebdriverIO
export LOG_LEVEL=warn

# Полностью отключить логи Appium (не рекомендуется для отладки)
# В wdio.conf.js: logLevel: 'silent'
```

## Переменные окружения для контроля

```bash
# Уровень детализации логов WebdriverIO (silent, error, warn, info, debug, trace)
LOG_LEVEL=info npm run test:local

# Для CI - минимальные логи
LOG_LEVEL=warn npm run test:ci
```

## Где искать настройки

1. **Глобальные настройки WebdriverIO:** `wdio.conf.js` → строки ~112-115
2. **Настройки Appium Server:** `wdio.conf.js` → строка ~123
3. **Локальные timeout для элементов:** в коде методов `waitForDisplayed({ timeout, interval })`

## Совет

Если элемент точно должен быть на экране, используйте **короткий timeout** (500-1000ms).
Если элемент может появиться с задержкой, используйте **длинный timeout** (5000-15000ms).

```javascript
// Элемент точно есть на экране
await element.waitForDisplayed({ timeout: 500, interval: 500 });

// Элемент может загружаться
await element.waitForDisplayed({ timeout: 15000, interval: 1000 });
```
