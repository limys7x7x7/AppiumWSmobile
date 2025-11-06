import { runStep } from '../../utils/steps.js';
import {
  isOnboardingCompleted,
  markOnboardingCompleted,
  isEnvironmentPrepared,
  markEnvironmentPrepared,
} from '../../utils/appState.js';
import { wasPreviousTestFailed } from '../../utils/testRecovery.js';
import {
  isExpectedActivity,
  parseAcceptableActivities,
  normalizeActivity,
} from '../../config-utils/activity.js';

export async function prepareApp(driver, LoginPage, attachScreenshot) {
  const initialPause = Number(process.env.PREPARE_APP_INITIAL_PAUSE_MS || 500);  // ОПТИМИЗИРОВАНО: 500ms вместо 1000ms
  await driver.pause(initialPause);

  const appPackage = process.env.APP_PACKAGE || 'com.fin.whiteswan';
  const rawMainActivity = process.env.APP_ACTIVITY || 'com.fin.whiteswan.MainActivity';
  const mainActivityFq = normalizeActivity(appPackage, rawMainActivity);
  const acceptableSet = parseAcceptableActivities();

  // 1. Стабилизация: ждём пока окажемся в одной из допустимых Activity (или пакет ещё не наш — тогда пытаемся активировать)
  try {
    const stabilizeTimeout = Number(process.env.PREPARE_ACTIVITY_STABILIZE_TIMEOUT_MS || 5000);  // ОПТИМИЗИРОВАНО: 5 сек вместо 12 сек
    const startTime = Date.now();
    let stabilized = false;
    while (Date.now() - startTime < stabilizeTimeout) {
      let currentActivity, currentPackage;
      try {
        currentActivity = await driver.getCurrentActivity();
        currentPackage = await driver.getCurrentPackage();
      } catch {}
      if (isExpectedActivity(currentActivity, currentPackage, appPackage, acceptableSet)) {
        stabilized = true;
        break;
      }
      // Попытка «подтолкнуть» приложение если мы не в нужном пакете
      if (currentPackage && currentPackage !== appPackage) {
        try {
          await driver.activateApp(appPackage);
        } catch {}
      }
      await driver.pause(300);  // ОПТИМИЗИРОВАНО: 300ms вместо 700ms
    }
    if (!stabilized) {
      // Последний шанс: прямой старт заявленной mainActivity
      try {
        await driver.startActivity(appPackage, mainActivityFq);
        await driver.pause(1500);
      } catch (e) {
        console.warn('[prepareApp] Не удалось явно стартовать main activity:', e.message);
      }
    }
  } catch (e) {
    console.warn('[prepareApp] Ошибка в фазе стабилизации Activity:', e.message);
  }
  if (process.env.INLINE_STEP_SCREENSHOTS === 'false') {
    await attachScreenshot('Приложение запустилось');
  } else {
    await runStep('Инициализация приложения', async () => {});
  }

  const onboardingCompleted = isOnboardingCompleted();
  const previousFailed = wasPreviousTestFailed();
  const shouldHandleOnboarding = !onboardingCompleted || previousFailed;
  console.log(
    `[prepareApp] Состояние онбординга: завершен=${onboardingCompleted}, предыдущий_тест_упал=${previousFailed}, обрабатывать=${shouldHandleOnboarding}`,
  );

  if (shouldHandleOnboarding) {
    console.log('[prepareApp] Ждем полной инициализации приложения после очистки данных...');
    const initTimeout = process.env.CI ? 6000 : 4000; // ОПТИМИЗИРОВАНО: 4-6 сек вместо 8-10 сек
    await browser.waitUntil(
      async () => {
        const currentActivity = await driver.getCurrentActivity();
        const currentPackage = await driver.getCurrentPackage();
        console.log(
          `[prepareApp] Текущая activity: ${currentActivity}, package: ${currentPackage}`,
        );
        return currentActivity === '.MainActivity' && currentPackage === 'com.fin.whiteswan';
      },
      {
        timeout: initTimeout,
        interval: 200, // ОПТИМИЗИРОВАНО: 200ms вместо 300ms для быстрой проверки
        timeoutMsg: 'Приложение не достигло стабильного состояния',
      },
    );
    const pauseAfterInit = process.env.CI ? 1000 : 500; // ОПТИМИЗИРОВАНО: 500-1000ms вместо 1000-2000ms
    await driver.pause(pauseAfterInit);
    if (process.env.INLINE_STEP_SCREENSHOTS === 'false') {
      await attachScreenshot('После ожидания инициализации приложения');
    }
    
    // Закрываем системный попап "Viewing full screen" если он появился (обычно не появляется на Android 16)
    console.log('[prepareApp] Проверяем наличие системного попапа "Got it"...');
    try {
      const gotItSelectors = [
        '//android.widget.Button[@text="Got it"]',
        '//*[@text="Got it"]',
        '~Got it',
      ];
      let popupFound = false;
      // 🔧 Используем короткий timeout (500ms) для быстрой проверки
      for (const selector of gotItSelectors) {
        try {
          const gotItBtn = await $(selector);
          await gotItBtn.waitForDisplayed({ timeout: 500, interval: 500 });
          if (await gotItBtn.isDisplayed()) {
            console.log('[prepareApp] Найден попап "Got it", закрываем...');
            await gotItBtn.click();
            await driver.pause(500);  // ОПТИМИЗИРОВАНО: 500ms вместо 1000ms
            console.log('[prepareApp] Попап закрыт успешно');
            popupFound = true;
            break;
          }
        } catch {
          // Элемент не найден с этим селектором, пробуем следующий
        }
      }
      if (!popupFound) {
        console.log('[prepareApp] Попап "Got it" не найден (возможно не появился)');
      }
    } catch (err) {
      console.log('[prepareApp] Ошибка при проверке попапа "Got it":', err.message);
    }
    
    console.log('[prepareApp] Ищем кнопку "Начать" с увеличенным таймаутом...');
    const buttonTimeout = 30000; // Оставляем 30 секунд для поиска кнопки
    // Проверяем наличие кнопки до свайпов
    // Не ищем кнопку "Начать" до свайпов, только после свайпов
    console.log('[prepareApp] Ожидаем появление кнопки "Начать" (до 30 секунд)...');
    const clicked = await LoginPage.performOnboardingWaitForStartButton(buttonTimeout, 200); // Очень частая проверка!
    if (clicked) {
      await browser.pause(1000); // ОПТИМИЗИРОВАНО: 1000ms вместо 1500ms после клика
      markOnboardingCompleted();
      console.log('[prepareApp] Онбординг успешно завершен');
    } else {
      console.log(`[prepareApp] Кнопка "Начать" не появилась за ${buttonTimeout/1000} секунд`);
    }
  } else {
    console.log('[prepareApp] Онбординг уже был пройден, пропускаем кнопку "Начать"');
  }

  // Проверяем доступность кнопки настроек окружения
  let actionButtonFound = false;
  if (process.env.WAIT_ACTION_BUTTON !== 'false') {
    console.log('[prepareApp] Проверяем наличие кнопки настроек окружения...');
    try {
      await LoginPage.actionButton.waitForDisplayed({ timeout: 30000 });  // 30 секунд для надёжности
      actionButtonFound = await LoginPage.actionButton.isDisplayed();
      console.log(`[prepareApp] Кнопка настроек ${actionButtonFound ? 'найдена' : 'не найдена'}`);
    } catch (e) {
      console.log('[prepareApp] Кнопка настроек не найдена:', e.message);
      actionButtonFound = false;
    }
  } else {
    actionButtonFound = true;
    console.log('[prepareApp] Поиск кнопки настроек отключен через WAIT_ACTION_BUTTON=false');
  }

  const environmentPrepared = isEnvironmentPrepared();
  const shouldSetupEnvironment = actionButtonFound && (!environmentPrepared || previousFailed);
  console.log(
    `[prepareApp] Выбор окружения: actionButton=${actionButtonFound}, окружение_готово=${environmentPrepared}, предыдущий_упал=${previousFailed}, настраивать=${shouldSetupEnvironment}`,
  );

  if (shouldSetupEnvironment) {
    await runStep('Открыть настройки', async () => {
      await LoginPage.tapActionButton();
    });
    await runStep('Нажать на Продакшн сервер', async () => {
      await LoginPage.tapProductionServerEnvironment();
      await LoginPage.testServer.waitForDisplayed({ timeout: 15000 });
    });
    await runStep('Выбрать тестовый сервер', async () => {
      await LoginPage.tapTestServer();
      await LoginPage.complexButton.waitForDisplayed({ timeout: 15000 });
    });
    await runStep('Нажать кнопку Назад', async () => {
      // await LoginPage.tapComplexButton();
      await driver.back();
      // await LoginPage.registrationButton.waitForDisplayed({ timeout: 15000 });
    });
    markEnvironmentPrepared();
    console.log('[prepareApp] Настройка окружения завершена');
  } else if (!actionButtonFound) {
    console.warn('[prepareApp] Пропускаю настройку окружения — actionButton не найден');
  } else {
    console.log('[prepareApp] Пропускаю настройку окружения — она уже была выполнена ранее');
  }
}
