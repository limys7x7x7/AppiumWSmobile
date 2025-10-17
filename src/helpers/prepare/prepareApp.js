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
import fs from 'fs';
import path from 'path';

export async function prepareApp(driver, LoginPage, attachScreenshot) {
  const initialPause = Number(process.env.PREPARE_APP_INITIAL_PAUSE_MS || 1000);
  await driver.pause(initialPause);

  const appPackage = process.env.APP_PACKAGE || 'com.fin.whiteswan';
  const rawMainActivity = process.env.APP_ACTIVITY || 'com.fin.whiteswan.MainActivity';
  const mainActivityFq = normalizeActivity(appPackage, rawMainActivity);
  const acceptableSet = parseAcceptableActivities();

  // 1. Стабилизация: ждём пока окажемся в одной из допустимых Activity (или пакет ещё не наш — тогда пытаемся активировать)
  try {
    const stabilizeTimeout = Number(process.env.PREPARE_ACTIVITY_STABILIZE_TIMEOUT_MS || 12000);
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
      await driver.pause(700);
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
    const initTimeout = process.env.CI ? 60000 : 30000; // Увеличиваем в CI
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
        interval: 1000,
        timeoutMsg: 'Приложение не достигло стабильного состояния',
      },
    );
    const pauseAfterInit = process.env.CI ? 20000 : 10000; // Больше времени в CI
    await driver.pause(pauseAfterInit);
    if (process.env.INLINE_STEP_SCREENSHOTS === 'false') {
      await attachScreenshot('После ожидания инициализации приложения');
    }
    
    // Закрываем системный попап "Viewing full screen" если он появился (обычно не появляется на Android 16)
    console.log('[prepareApp] Проверяем наличие системного попапа "Got it"...');
    try {
      const gotItSelectors = [
        '//*[@text="Got it"]',
        '//android.widget.Button[@text="Got it"]',
        '~Got it',
      ];
      for (const selector of gotItSelectors) {
        try {
          const gotItBtn = await $(selector);
          await gotItBtn.waitForDisplayed({ timeout: 2000 });
          if (await gotItBtn.isDisplayed()) {
            console.log('[prepareApp] Найден попап "Got it", закрываем...');
            await gotItBtn.click();
            await driver.pause(1000);
            console.log('[prepareApp] Попап закрыт успешно');
            break;
          }
        } catch {}
      }
    } catch (err) {
      console.log('[prepareApp] Попап "Got it" не найден или уже закрыт');
    }
    
    console.log('[prepareApp] Ищем кнопку "Начать" с увеличенным таймаутом...');
    const buttonTimeout = process.env.CI ? 30000 : 15000; // Увеличиваем в CI
    const startButtonFound = await LoginPage.findStartButton(buttonTimeout);
    if (startButtonFound) {
      console.log('[prepareApp] Кнопка "Начать" найдена, нажимаем...');
      await runStep('Пропустить онбординг - нажать "Начать"', async () => {
        await LoginPage.tapStartButton();
        await browser.pause(3000);
      });
      markOnboardingCompleted();
      console.log('[prepareApp] Онбординг успешно завершен');
    } else {
      console.log('[prepareApp] Кнопка "Начать" не найдена ни с одним из селекторов');
    }
  } else {
    console.log('[prepareApp] Онбординг уже был пройден, пропускаем кнопку "Начать"');
  }

  let actionButtonFound = false;
  if (process.env.WAIT_ACTION_BUTTON !== 'false') {
    const maxWait = Number(process.env.ACTION_BUTTON_WAIT_TIMEOUT_MS || 8000);
    console.log(`[prepareApp] Ищем actionButton (таймаут: ${maxWait}ms)...`);
    const result = await LoginPage.findActionButton(maxWait);
    actionButtonFound = result.found;
    if (!actionButtonFound) {
      console.warn(
        '[prepareApp] actionButton не появился за allotted timeout — пропускаю выбор окружения, но продолжаю работу',
      );
    }
  } else actionButtonFound = true;

  const environmentPrepared = isEnvironmentPrepared();
  const shouldSetupEnvironment = actionButtonFound && (!environmentPrepared || previousFailed);
  console.log(
    `[prepareApp] Выбор окружения: actionButton=${actionButtonFound}, окружение_готово=${environmentPrepared}, предыдущий_упал=${previousFailed}, настраивать=${shouldSetupEnvironment}`,
  );

  if (shouldSetupEnvironment) {
    await runStep('Открыть настройки', async () => {
      await LoginPage.tapActionButton({ verifyEnvironment: false });
      // Debug: дамп page source только в CI (оставляем исходное поведение без дополнительных проверок)
      if (process.env.CI) {
        await driver.pause(1500);
        const pageSource = await driver.getPageSource();
        console.log('[prepareApp] ===== PAGE SOURCE ПОСЛЕ КЛИКА actionButton (CI DEBUG) =====');
        console.log(pageSource);
        console.log('[prepareApp] ===== КОНЕЦ PAGE SOURCE =====');
        // Persist to file for offline analysis
        try {
          const debugDir = path.resolve(process.cwd(), 'appium-debug');
          if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir, { recursive: true });
          const ts = new Date().toISOString().replace(/[:.]/g, '-');
          const filePath = path.join(debugDir, `actionButton-after-click-${ts}.xml`);
          fs.writeFileSync(filePath, pageSource, 'utf8');
          console.log(`[prepareApp] PageSource сохранён: ${filePath}`);
        } catch (e) {
          console.warn('[prepareApp] Не удалось сохранить PageSource в файл:', e.message);
        }
        // Дополнительный дамп при включённом EXTRA_ACTION_BUTTON_DUMP
        if (process.env.EXTRA_ACTION_BUTTON_DUMP === 'true') {
          const extraSource = await driver.getPageSource();
          console.log('[prepareApp] ===== EXTRA PAGE SOURCE (EXTRA_ACTION_BUTTON_DUMP) =====');
          console.log(extraSource);
          console.log('[prepareApp] ===== КОНЕЦ EXTRA PAGE SOURCE =====');
          try {
            const debugDir = path.resolve(process.cwd(), 'appium-debug');
            if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir, { recursive: true });
            const ts2 = new Date().toISOString().replace(/[:.]/g, '-');
            const extraPath = path.join(debugDir, `actionButton-extra-${ts2}.xml`);
            fs.writeFileSync(extraPath, extraSource, 'utf8');
            console.log(`[prepareApp] EXTRA PageSource сохранён: ${extraPath}`);
          } catch (e) {
            console.warn('[prepareApp] Не удалось сохранить EXTRA PageSource в файл:', e.message);
          }
        }
      }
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
