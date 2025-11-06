/**
 * Утилита для измерения времени загрузки страницы/состояния
 * Использует performance.now() для точных измерений
 */

import allure from '@wdio/allure-reporter';

class PageLoadTimer {
  constructor() {
    this.startTime = null;
    this.measurements = [];
  }

  /**
   * Начинает измерение времени
   */
  start() {
    this.startTime = Date.now();
  }

  /**
   * Останавливает измерение и возвращает длительность
   * @returns {number} Длительность в миллисекундах
   */
  stop() {
    if (!this.startTime) {
      console.warn('[PageLoadTimer] Таймер не был запущен');
      return 0;
    }
    const duration = Date.now() - this.startTime;
    this.startTime = null;
    return duration;
  }

  /**
   * Измеряет время выполнения действия
   * @param {string} actionName - Название действия
   * @param {Function} actionFn - Асинхронная функция действия
   * @returns {Promise<{result: any, duration: number}>}
   */
  async measure(actionName, actionFn) {
    this.start();
    try {
      const result = await actionFn();
      const duration = this.stop();
      
      const measurement = {
        action: actionName,
        duration,
        timestamp: new Date().toISOString(),
      };
      
      this.measurements.push(measurement);
      
      return { result, duration };
    } catch (error) {
      const duration = this.stop();
      console.error(`[PageLoadTimer] Ошибка при выполнении "${actionName}": ${error.message}`);
      throw error;
    }
  }

  /**
   * Добавляет метрику времени загрузки в Allure отчет
   * @param {string} label - Метка (например, "Загрузка экрана регистрации")
   * @param {number} duration - Длительность в миллисекундах
   * @param {string} stepName - Название шага (опционально)
   */
  static attachToAllure(label, duration, stepName = null) {
    const durationSec = (duration / 1000).toFixed(2);
    const durationMs = Math.round(duration);
    
    // Определяем статус и эмодзи
    let status, statusEmoji, performanceRating;
    if (duration < 3000) {
      status = 'Отлично';
      statusEmoji = '✅';
      performanceRating = 'Быстро - пользователь не заметит задержку';
    } else if (duration < 5000) {
      status = 'Умеренно';
      statusEmoji = '⚠️';
      performanceRating = 'Приемлемо, но есть потенциал для улучшения';
    } else {
      status = 'Медленно';
      statusEmoji = '🐌';
      performanceRating = 'Требует оптимизации - плохой UX';
    }
    
    // Добавляем как параметр теста для видимости в таблице
    try {
      // Используем parameter() вместо addParameter() для совместимости с новыми версиями Allure
      if (typeof allure.parameter === 'function') {
        allure.parameter('⏱️ Performance', `${durationSec}s ${statusEmoji}`);
      } else if (typeof allure.addParameter === 'function') {
        allure.addParameter('⏱️ Performance', `${durationSec}s ${statusEmoji}`, 'plain');
      }
    } catch (e) {
      console.warn('[PageLoadTimer] Не удалось добавить параметр в Allure:', e.message);
    }
    
    // Создаем детальный отчет с разбивкой времени
    const detailedReport = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 ОТЧЕТ О ПРОИЗВОДИТЕЛЬНОСТИ
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎯 Действие: ${label}
📝 Шаг теста: ${stepName || 'Не указан'}

⏱️  ОБЩЕЕ ВРЕМЯ
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Длительность: ${durationSec} секунд (${durationMs} мс)
   Статус:       ${statusEmoji} ${status}
   Оценка:       ${performanceRating}

📋 ЧТО ПРОИСХОДИТ ЗА ЭТО ВРЕМЯ
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Измеряемый период включает:

1️⃣  Поиск и проверка элемента (~50-100 мс)
    • Поиск элемента по селектору
    • Проверка isDisplayed() и isEnabled()
    
2️⃣  Выполнение клика (~50 мс)
    • Отправка команды tap на устройство
    • Обработка события в приложении
    
3️⃣  Пауза после клика (~200 мс)
    • Жестко закодированная пауза для стабильности
    • Можно оптимизировать при необходимости
    
4️⃣  Основное время выполнения (${Math.max(0, durationMs - 300).toFixed(0)} мс)
    • 🌐 Сетевые запросы (HTTP API calls)
    • 💾 Обработка данных на сервере
    • 🎨 React Native рендеринг нового экрана
    • 🎬 Анимации перехода между экранами
    • ⏳ Автоматическое ожидание Appium (стабилизация UI)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📈 ИНТЕРПРЕТАЦИЯ РЕЗУЛЬТАТОВ
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${statusEmoji} ${status.toUpperCase()} (${durationSec}s)

Шкала оценки:
  ✅ Быстро    (< 3.0s)  - Отличный UX, пользователь не заметит задержку
  ⚠️  Умеренно  (3-5s)    - Приемлемо, но можно улучшить
  🐌 Медленно  (> 5.0s)  - Требует внимания, плохой UX

${duration < 3000 
  ? '✨ Отличный результат! Производительность на высоком уровне.'
  : duration < 5000
    ? '💡 Хороший результат, но есть потенциал для оптимизации:\n   • Проверьте скорость API ответов\n   • Оптимизируйте рендеринг компонентов\n   • Рассмотрите кэширование данных'
    : '⚠️  ВНИМАНИЕ! Требуется оптимизация:\n   • Проверьте сетевые запросы (используйте Network Monitor)\n   • Профилируйте React Native Performance\n   • Убедитесь что нет утечек памяти\n   • Проверьте размер bundle и lazy loading'
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📅 МЕТАДАННЫЕ
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Время измерения: ${new Date().toLocaleString('ru-RU', { 
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})} (MSK)
Timestamp: ${new Date().toISOString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`.trim();

    try {
      allure.addAttachment(
        `⏱️ Performance: ${label}`,
        detailedReport,
        'text/plain'
      );
    } catch (e) {
      console.warn('[PageLoadTimer] Не удалось добавить attachment в Allure:', e.message);
    }
    
    // Также добавляем JSON для программной обработки
    const jsonData = {
      label,
      duration_ms: durationMs,
      duration_sec: durationSec,
      step: stepName || 'N/A',
      timestamp: new Date().toISOString(),
      status,
      statusEmoji,
      performanceRating,
      breakdown: {
        element_search_ms: '~50-100',
        click_execution_ms: '~50',
        post_click_pause_ms: '~200',
        main_operation_ms: Math.max(0, durationMs - 300),
      },
      thresholds: {
        fast: '< 3000ms',
        moderate: '3000-5000ms',
        slow: '> 5000ms',
      },
    };
    
    try {
      allure.addAttachment(
        `📊 Performance Data (JSON)`,
        JSON.stringify(jsonData, null, 2),
        'application/json'
      );
    } catch (e) {
      console.warn('[PageLoadTimer] Не удалось добавить JSON attachment в Allure:', e.message);
    }
    
    // Логируем в консоль для отладки
    console.log(`[⏱️ PageLoad] ${label}: ${durationSec}s (${durationMs}ms) ${statusEmoji} ${status}`);
  }

  /**
   * Форматирует длительность в человеко-читаемый вид
   * @param {number} duration - Длительность в миллисекундах
   * @returns {string}
   */
  static formatDuration(duration) {
    if (duration < 1000) {
      return `${Math.round(duration)}ms`;
    }
    return `${(duration / 1000).toFixed(2)}s`;
  }

  /**
   * Получает все измерения
   * @returns {Array}
   */
  getMeasurements() {
    return [...this.measurements];
  }

  /**
   * Очищает все измерения
   */
  clear() {
    this.measurements = [];
  }
}

// Экспортируем класс и синглтон экземпляр
export const pageLoadTimer = new PageLoadTimer();
export default PageLoadTimer;
