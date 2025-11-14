import { attachScreenshot } from '../src/utils/reportUtils.js';
import { stepSS } from '../src/utils/stepHelper.js';
import { addTestMeta } from '../src/helpers/data/testMeta.js';
import LoginPage from '../src/Pages/LoginPage.js';
import DashboardPage from '../src/Pages/DashboardPage.js';
import WealthPage from '../src/Pages/blocks/WealthPage.js';
import IncomeExpensePage from '../src/Pages/blocks/IncomeExpensePage.js';
import CommonCatalogPage from '../src/Pages/blocks/CommonCatalogPage.js';
import DatePickerPage from '../src/Pages/blocks/DatePickerPage.js';
import GoalsPage from '../src/Pages/blocks/GoalsPage.js';
import PlanPage from '../src/Pages/blocks/PlanPage.js';
import ChatPage from '../src/Pages/blocks/ChatPage.js';
import ProfilePage from '../src/Pages/ProfilePage.js';
import EmailHelper from '../src/helpers/email/EmailHelper.js';
import SupportWebHelper from '../src/helpers/support/SupportWebHelper.js';
import TestDataManager from '../src/helpers/data/TestDataManager.js';
import { prepareApp } from '../src/helpers/prepare/prepareApp.js';
import { faker } from '@faker-js/faker';
import { chromium } from 'playwright';

describe('WS mobile tests (JS)', () => {
  let ownerData; // Общие данные владельца для всех тестов

  beforeEach(async function () {
    // Проверка данных владельца для всех тестов (кроме регистрации)
    if (this.currentTest.title !== 'Регистрация владельца....') {
      ownerData = TestDataManager.getTestData('owner');
      if (!ownerData || !('password' in ownerData)) {
        throw new Error('Данные владельца отсутствуют или некорректны. Запустите тест регистрации сначала.');
      }
    }
  });

  it('Регистрация владельца....', async () => {
    TestDataManager.clearData('owner');
    // Генерируем НОВЫЕ данные для регистрации, игнорируя бэкап
    const ownerData = TestDataManager.generateOwnerData();
    if (!ownerData || !('password' in ownerData))
      throw new Error('Данные владельца отсутствуют или некорректны');

    let code;
    const pinCode = '1234';
    
    // Добавляем pinCode в ownerData для отображения в отчете
    const ownerDataWithPin = { ...ownerData, pinCode, confirmationCode: code };
    addTestMeta({ type: 'registration', ownerData: ownerDataWithPin });
    await prepareApp(driver, LoginPage, attachScreenshot);

    await stepSS('Нажать кнопку Регистрация', async () => {
      await LoginPage.tapRegistrationButton();
    });
    await stepSS('Ввести email, пароль и подтверждение пароля', async () => {
      await LoginPage.setEmail(ownerData.email);
      await LoginPage.setPassword(ownerData.password);
      await LoginPage.setConfirmPassword(ownerData.password);
    });
    await stepSS('Нажать Зарегистрироваться', async () => {
        await LoginPage.tapSubmitRegistrationButton();
    }, { 
      measurePageLoad: true,
      pageLoadLabel: 'Переход на экран ввода кода подтверждения'
    });
    await stepSS('Ввести код подтверждения', async () => {
      code = await EmailHelper.getWaitEmailCode(ownerData.email);
        await LoginPage.setConfirmationCode(code);
        TestDataManager.saveData('owner', ownerData);
    });
    await stepSS('Настроить код доступа', async () => {
      await browser.pause(5000);
      await LoginPage.setupAccessCode(pinCode);
      ownerData.pinCode = pinCode;
      
    });
    await stepSS('Выход из системы', async () => {
      await LoginPage.tapProfileButton();
      await LoginPage.scrollToEdge('up');
      await LoginPage.tapLogoutButton();
    });
  });

  // it('Авторизация владельца', async () => {
  //   addTestMeta({ type: 'login', ownerData });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     // Первая авторизация - всегда вводим данные
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password, { forceInput: true });
  //   }); // Измерение времени временно отключено
  //   // }, { 
  //   //   measurePageLoad: true,
  //   //   pageLoadLabel: 'Авторизация и загрузка главного экрана'
  //   // });
  //   await stepSS('Выход из системы', async () => {
  //     await browser.pause(2000);
  //     await LoginPage.tapProfileButton();
  //     // await browser.pause(1000);
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });

  // it('Восстановление пароля', async () => {
  //   const newPassword = `Secure${faker.internet.password({ length: 12 })}!`;
  //   let code;
  //   ownerData.password = newPassword; // обновим временно в объекте — потом сохраним
  //   addTestMeta({ type: 'recovery', ownerData });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Нажать "Забыли пароль?"', async () => {
  //     await LoginPage.tapForgotPasswordLink();
  //   }, { 
  //     measurePageLoad: true,
  //     pageLoadLabel: 'Переход на экран восстановления пароля'
  //   });
  //   await stepSS('Ввести email', async () => {
  //     await LoginPage.setEmailForgot(ownerData.email);
  //   });
  //   await stepSS('Нажать "Отправить код"', async () => {
  //     await LoginPage.tapSendCodeButton();
  //   }, { 
  //     measurePageLoad: true,
  //     pageLoadLabel: 'Отправка кода восстановления и переход на экран ввода'
  //   });
  //   await stepSS('Ввести код из email', async () => {
  //     code = await EmailHelper.getWaitEmailCode(ownerData.email, 'recovery');
  //     await LoginPage.setVerificationCode(code);
  //   });
  //   await stepSS('Ввести новый пароль', async () => {
  //     await LoginPage.setNewPassword(ownerData.password);
  //   });
  //   await stepSS('Подтвердить новый пароль', async () => {
  //     await LoginPage.setConfirmNewPassword(ownerData.password);
  //   });
  //   await stepSS('Прокрутить вверх', async () => {
  //     await LoginPage.scrollBySteps('up', 1);
  //   });
  //   await stepSS('Нажать "Сохранить"', async () => {
  //     await LoginPage.tapSaveButton();
  //     TestDataManager.updateOwnerPassword(newPassword);
  //   }, { 
  //     measurePageLoad: true,
  //     pageLoadLabel: 'Сохранение нового пароля и переход на экран входа'
  //   });
  //   await stepSS('Проверить авторизацию с новым паролем', async () => {
  //     // После смены пароля - всегда вводим новый пароль
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password, { forceInput: true });
  //   });
  //   await stepSS('Выход из системы', async () => {
  //     await browser.pause(2000);
  //     await LoginPage.tapProfileButton();
  //     // await browser.pause(1000);
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });

  // it('Создание банковского счета', async () => {
  //   const accountName = 'СберБанкЗП';
  //   const accountAmount = 10000;
  //   const bankName = 'СберБанк';
  //   const subAccount = 'Основной';
  //   addTestMeta({ type: 'account', accountName, accountAmount, bankName, ownerData });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Нажать кнопку Добавить в Благосостоянии', async () => {
  //     await DashboardPage.tapAddButton();
  //   });
  //   await stepSS('Нажать плюс', async () => {
  //     await WealthPage.tapRectView();
  //   });
  //   await stepSS('Выбрать "Счет"', async () => {
  //     await WealthPage.tapAccountButton();
  //   });
  //   await stepSS('Нажать на Тип счета', async () => {
  //     await WealthPage.tapTypeInput();
  //   });
  //   await stepSS('Выбрать "Банковский"', async () => {
  //     await WealthPage.tapBankType();
  //   });
  //   await stepSS('Ввести название счета', async () => {
  //     await WealthPage.setAccountName(accountName);
  //   });
  //   await stepSS('Нажать на Название банка', async () => {
  //     await WealthPage.tapBankInput();
  //   });
  //   await stepSS('Выбор банка из списка', async () => {
  //     await WealthPage.tapSberbank();
  //   });
  //   await stepSS('Ввести название субсчета', async () => {
  //     await WealthPage.setSubAccountName(subAccount);
  //   });
  //   await stepSS('Ввести сумму', async () => {
  //     await WealthPage.setBalance(accountAmount);
  //   });
  //   await stepSS('Нажать Создать счет', async () => {
  //     await WealthPage.tapCreateButton();
  //     await browser.pause(5000);  // ОПТИМИЗИРОВАНО: 2000ms вместо 5000ms
  //   });
  //   await stepSS('Проверить создание счета в Благосостоянии', async () => {
  //     await WealthPage.verifyAccountDisplayed(accountName, accountAmount);
  //   });
  //   await stepSS('Нажать Назад', async () => {
  //     // await WealthPage.tapIncomeEntryButton();
  //     await driver.back();
  //   });
  //   await stepSS('Проверить создание счета на главной странице', async () => {
  //     await DashboardPage.verifyWealthBlockHasAmount(accountAmount);
  //   });
  //   await stepSS('Выход из системы', async () => {
  //     await browser.pause(3000);  // Увеличена пауза для медленных эмуляторов
  //     await LoginPage.tapProfileButton();
  //     // await browser.pause(2000);  // Увеличена пауза для медленных эмуляторов
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });

  // it('Добавление дохода', async () => {
  //   const incomeAmount = 100000;
  //   const accountAmount = 10000;
  //   const expectedWealthAmount = accountAmount + incomeAmount;
  //   const incomeCategory = 'Заработная плата';
  //   const incomeAccount = 'Основной';
  //   const incomeComment = 'Первая ЗП';
  //   addTestMeta({
  //     type: 'income',
  //     incomeAmount,
  //     incomeCategory,
  //     incomeAccount,
  //     incomeComment,
  //     accountAmount,
  //     expectedWealthAmount,
  //     ownerData,
  //   });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Открыть форму добавления дохода', async () => {
  //     await DashboardPage.tapIncomeRectView();
  //   });
  //   await stepSS('Нажать на выбор Даты', async () => {
  //     await IncomeExpensePage.tapPurchaseAmountInput();
  //   });
  //   await stepSS('Подтвердить выбор даты', async () => {
  //     await IncomeExpensePage.tapDoneButton();
  //   });
  //   await stepSS('Ввести сумму дохода', async () => {
  //     await IncomeExpensePage.setIncomeAmount(incomeAmount);
  //   });
  //   await stepSS('Открыть выбор категории', async () => {
  //     await IncomeExpensePage.tapOperationTypeInput();
  //   });
  //   await stepSS('Выбрать категорию', async () => {
  //     await IncomeExpensePage.tapSalaryCategory();
  //   });
  //   await stepSS('Открыть выбор Счет зачисления', async () => {
  //     await IncomeExpensePage.tapIncomeAccountInput();
  //   });
  //   await stepSS('Выбрать счет зачисления', async () => {
  //     await CommonCatalogPage.tapMainAccountItem();
  //   });
  //   await stepSS('Выбрать чекбокс "Основной доход"', async () => {
  //     await IncomeExpensePage.toggleMainIncomeCheckbox();
  //   });
  //   await stepSS('Подтвердить создание дохода — нажать "Создать"', async () => {
  //     await IncomeExpensePage.tapCreateButton();
  //     await driver.pause(3000);
  //   });
  //   await stepSS('Проверить сумму дохода в блоке "Доходы и расходы"', async () => {
  //     await DashboardPage.verifyIncomeBlockHasAmount(incomeAmount);
  //   });
  //   await stepSS('Проверить сумму в блоке "Благосостояние" после дохода', async () => {
  //     await DashboardPage.verifyWealthBlockHasAmount(expectedWealthAmount);
  //   });
  //   await stepSS('Выход из системы', async () => {
  //     await browser.pause(2000);  // ОПТИМИЗИРОВАНО: 2000ms вместо 3000ms
  //     await LoginPage.tapProfileButton();
  //     // await browser.pause(1000);  // ОПТИМИЗИРОВАНО: 1000ms вместо 3000ms
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });

  // it('Добавление расхода', async () => {
  //   const expenseAmount = 7500;
  //   const expenseCategory = 'Продукты';
  //   const expenseAccount = 'Основной';
  //   const expenseComment = 'Покупка в магазине';
  //   const accountAmount = 10000; // базовый
  //   const incomeAmount = 100000; // из предыдущего теста дохода
  //   const expectedWealthAmount = accountAmount + incomeAmount - expenseAmount;
  //   addTestMeta({
  //     type: 'expense',
  //     expenseAmount,
  //     expenseCategory,
  //     expenseAccount,
  //     expenseComment,
  //     accountAmount,
  //     incomeAmount,
  //     expectedWealthAmount,
  //     ownerData,
  //   });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Открыть форму добавления дохода и расхода', async () => {
  //     await DashboardPage.tapIncomeRectView();
  //   });
  //   await stepSS('Нажать кнопку Расход', async () => {
  //     await IncomeExpensePage.tapExpenseType();
  //   });
  //   await stepSS('Нажать на выбор Даты', async () => {
  //     await IncomeExpensePage.tapPurchaseAmountInput();
  //   });
  //   await stepSS('Подтвердить выбор даты', async () => {
  //     await IncomeExpensePage.tapDoneButton();
  //   });
  //   await stepSS('Ввести сумму расхода', async () => {
  //     await IncomeExpensePage.setExpenseAmount(expenseAmount);
  //   });
  //   await stepSS('Открыть выбор категории', async () => {
  //     await IncomeExpensePage.tapOperationTypeInput();
  //   });
  //   await stepSS('Выбрать категорию "Продукты"', async () => {
  //     await IncomeExpensePage.tapProductsCategory();
  //   });
  //   await stepSS('Открыть выбор Счета списания', async () => {
  //     await IncomeExpensePage.tapExpenseAccountInput();
  //   });
  //   await stepSS('Выбрать счёт списания', async () => {
  //     await CommonCatalogPage.tapMainAccountItem();
  //   });
  //   await stepSS('Подтвердить создание расхода — нажать "Создать"', async () => {
  //     await IncomeExpensePage.tapCreateButton();
  //     await driver.pause(5000);
  //   });
  //   await stepSS('Проверить сумму расхода в блоке "Доходы и расходы"', async () => {
  //     await DashboardPage.verifyExpenseBlockHasAmount(expenseAmount);
  //   });
  //   await stepSS('Проверить сумму в блоке "Благосостояние" после расхода', async () => {
  //     await DashboardPage.verifyWealthBlockHasAmount(expectedWealthAmount);
  //   });
  //   await stepSS('Выход из системы', async () => {
  //     // await browser.pause(2000);  // ОПТИМИЗИРОВАНО: 2000ms вместо 3000ms
  //     await LoginPage.tapProfileButton();
  //     // await browser.pause(1000);  // ОПТИМИЗИРОВАНО: 1000ms вместо 3000ms
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });

  // it('Создание обязательства с типом "Периодичный"', async () => {
  //   const obligationType = 'Обязательство';
  //   const investmentType = 'Автокредит';
  //   const depositAccount = 'Основной';
  //   const creditAmount = 1512000;
  //   const paymentType = 'Периодичный';
  //   const paymentAmount = 42000;
  //   const frequency = 'Месяц';
  //   const startDate = 'текущая дата';
  //   addTestMeta({
  //     type: 'obligation',
  //     obligationType,
  //     investmentType,
  //     depositAccount,
  //     creditAmount,
  //     paymentType,
  //     paymentAmount,
  //     frequency,
  //     startDate,
  //     ownerData,
  //   });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Нажать по Блоку Благосостояние', async () => {
  //     await DashboardPage.tapWealthSection();
  //   });
  //   await stepSS('Нажать кнопку плюс', async () => {
  //     await WealthPage.tapRectView();
  //   });
  //   await stepSS('Выбрать тип операции — "Обязательство"', async () => {
  //     await WealthPage.tapObligationType();
  //   });
  //   await stepSS('Выбрать тип инвестиции — "Автокредит"', async () => {
  //     await WealthPage.tapInvestmentType();
  //     await WealthPage.tapAutoLoanCategory();
  //   });
  //   await stepSS('Выбрать счёт зачисления средств', async () => {
  //     await WealthPage.tapInvestmentDepositAccount();
  //     await CommonCatalogPage.tapMainAccountItem();
  //   });
  //   await stepSS('Выбрать счёт списания средств', async () => {
  //     await WealthPage.tapDebitAccountButton();
  //     await CommonCatalogPage.tapMainAccountItem();
  //   });
  //   await stepSS('Ввести сумму кредита', async () => {
  //     await WealthPage.tapCreditAmountContainer(creditAmount);
  //   });
  //   await stepSS('Выбрать тип выплат', async () => {
  //     await WealthPage.tapPaymentType();
  //     await WealthPage.tapPeriodicPaymentType();
  //     await LoginPage.scrollToEdge('up');
  //   });
  //   await stepSS('Ввести сумму платежа', async () => {
  //     await WealthPage.tapPaymentAmountContainer(paymentAmount);
  //   });
  //   await stepSS('Выбрать периодичность', async () => {
  //     await WealthPage.tapFrequency();
  //     await WealthPage.tapMonthlyFrequency();
  //   });
  //   await stepSS('Указать дату и время начала', async () => {
  //     await WealthPage.tapStartDateAndTime();
  //     await DatePickerPage.selectCurrentDate();
  //     await DatePickerPage.tapPreviousMonth(3);
  //     await DatePickerPage.selectDayInCalendar();
  //     await DatePickerPage.clickOkButton();
  //     await IncomeExpensePage.tapDoneButton();
  //   });
  //   await stepSS('Указать дату и время завершения', async () => {
  //     await WealthPage.tapEndDateAndTime();
  //     await DatePickerPage.selectCurrentDate();
  //     await DatePickerPage.clickDatePickerYearHeader();
  //     await DatePickerPage.selectYearOffset(3);
  //     await DatePickerPage.clickOkButton();
  //     await IncomeExpensePage.tapDoneButton();
  //   });
  //   await stepSS('Подтвердить создание обязательства — нажать "Создать"', async () => {
  //     await IncomeExpensePage.tapCreateButton();
  //     await driver.pause(3000); // Увеличена пауза для стабилизации UI на реальном устройстве
  //   });
  //   await stepSS('Проверить появление созданного обязательства', async () => {
  //     await driver.pause(3000);
  //     await LoginPage.scrollToEdge('up'); // Вернули обычный скролл
  //     await WealthPage.verifyAutoLoanObligation(creditAmount, paymentAmount);
  //   });
  //   await stepSS('Нажать Назад', async () => {
  //     await LoginPage.scrollToEdge('down');
  //     // await DashboardPage.tapIncomeEntryButton();
  //     await driver.back();
  //   });
  //   await stepSS('Проверить расход в предыдущем месяце', async () => {
  //     await DashboardPage.tapPreviousMonthOnChart();
  //     await DashboardPage.verifyChartExpenseHasAmount(paymentAmount);
  //   });
  //   await stepSS('Проверить расход в позапрошлом месяце', async () => {
  //     await DashboardPage.tapPreviousMonthOnChart();
  //     // await driver.pause(7000);
  //     await DashboardPage.verifyChartExpenseHasAmount(paymentAmount);
  //   });
  //   await stepSS('Выход из системы', async () => {
  //     await browser.pause(3000);  // Увеличена пауза для медленных эмуляторов
  //     await LoginPage.tapProfileButton();
  //     await browser.pause(2000);  // Увеличена пауза для медленных эмуляторов
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  //    // TODO: Проверка платежей на Дашборде и в редактировании обязательства
  // });

  // it('Создание обязательства Алименты с периодичностью Месяц', async () => {
  //   const obligationType = 'Обязательство';
  //   const investmentType = 'Алименты';
  //   const description = 'Просто алименты';
  //   const depositAccount = 'Основной';
  //   const paymentType = 'Периодичный';
  //   const paymentAmount = 15000;
  //   const frequency = 'Месяц';
  //   addTestMeta({
  //     type: 'obligation',
  //     obligationType,
  //     investmentType,
  //     depositAccount,
  //     paymentType,
  //     paymentAmount,
  //     frequency,
  //     ownerData,
  //   });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Нажать по Блоку Благосостояние', async () => {
  //     await DashboardPage.tapWealthSection();
  //   });
  //   await stepSS('Нажать кнопку плюс', async () => {
  //     await WealthPage.tapRectView();
  //   });
  //   await stepSS('Выбрать тип операции — "Обязательство"', async () => {
  //     await WealthPage.tapObligationType();
  //   });
  //   await stepSS('Выбрать тип обязательства — "Алименты"', async () => {
  //     await WealthPage.tapInvestmentType();
  //     await WealthPage.tapAlimonyCategory();
  //   });
  //   await stepSS('Ввести Описание', async () => {
  //     await WealthPage.setObligationDescription(description);
  //   });
  //   await stepSS('Выбрать счёт списания средств', async () => {
  //     await WealthPage.tapDebitAccountButton();
  //     await CommonCatalogPage.tapMainAccountItem();
  //   });
  //   await stepSS('Ввести сумму платежа', async () => {
  //     await WealthPage.setPaymentAmount(paymentAmount);
  //   });
  //   await stepSS('Выбрать периодичность', async () => {
  //     await WealthPage.tapFrequency();
  //     await WealthPage.tapMonthlyFrequency();
  //   });
  //   await stepSS('Указать дату и время начала', async () => {
  //     await WealthPage.tapStartDateAndTime();
  //     await DatePickerPage.selectCurrentDate();
  //     await DatePickerPage.clickDatePickerYearHeader();
  //     await DatePickerPage.selectYearOffset(-2);
  //     await DatePickerPage.clickOkButton();
  //     await IncomeExpensePage.tapDoneButton();
  //   });
  //   await stepSS('Указать дату и время завершения', async () => {
  //     await WealthPage.tapEndDateAndTime();
  //     await DatePickerPage.selectCurrentDate();
  //     await DatePickerPage.clickDatePickerYearHeader();
  //     await DatePickerPage.selectYearOffset(5);
  //     await DatePickerPage.clickOkButton();
  //     await IncomeExpensePage.tapDoneButton();
  //   });
  //   await stepSS('Подтвердить создание обязательства — нажать "Создать"', async () => {
  //     await IncomeExpensePage.tapCreateButton();
  //     await driver.pause(3000);
  //   });

  //   // TODO проверка создания обязательства
  // });

  // it('Создание личного актива (Квартира)', async () => {
  //   const assetName = 'Квартира';
  //   const assetDescription = 'Долгожданная';
  //   const assetPrice = 10000000;
  //   const assetInvestmentType = 'Квартира';
  //   const assetGroup = 'Недвижимость';
  //   const assetType = 'Личный актив';
  //   addTestMeta({
  //     type: 'asset',
  //     ownerData,
  //     assetName,
  //     assetDescription,
  //     assetPrice,
  //     assetInvestmentType,
  //     assetGroup,
  //     assetType,
  //   });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Нажать по Блоку Благосостояние', async () => {
  //     await DashboardPage.tapWealthSection();
  //   });
  //   await stepSS('Нажать плюс (форма создания)', async () => {
  //     await WealthPage.tapRectView();
  //   });
  //   await stepSS('Выбрать тип операции — "Актив"', async () => {
  //     await WealthPage.tapAssetButton();
  //   });
  //   await stepSS('Выбрать тип инвестиции — "Квартира"', async () => {
  //     await WealthPage.tapInvestmentTypeApartment();
  //   });
  //   await stepSS('Выбрать группу инвестиции — "Недвижимость"', async () => {
  //     await WealthPage.tapInvestmentGroupRealEstate();
  //   });
  //   await stepSS('Выбрать тип актива — "Личный актив"', async () => {
  //     await WealthPage.tapAssetTypePersonal();
  //   });
  //   await stepSS('Выбрать способ приобретения — "Покупка"', async () => {
  //     await WealthPage.tapAcquisitionMethodPurchase();
  //   });
  //   await stepSS('Ввести Название актива', async () => {
  //     await WealthPage.setAssetName(assetName);
  //   });
  //   await stepSS('Ввести Описание актива', async () => {
  //     await LoginPage.scrollBySteps('up', 1);
  //     await WealthPage.setAssetDescription(assetDescription);
  //   });
  //   await stepSS('Открыть выбор "Счёт покупки"', async () => {
  //     await LoginPage.scrollBySteps('up', 1);
  //     await WealthPage.tapPurchaseAccount();
  //   });
  //   await stepSS('Выбрать основной счёт покупки', async () => {
  //     await WealthPage.chooseMainAccountForPurchase();
  //   });
  //   await stepSS('Ввести цену покупки', async () => {
  //     await WealthPage.setPurchasePrice(assetPrice);
  //   });
  //   await stepSS('Выбрать дату покупки (три месяца назад)', async () => {
  //     await LoginPage.scrollBySteps('up', 1);
  //     await WealthPage.setPurchaseDate(3);
  //   });
  //   await stepSS('Нажать Создать', async () => {
  //     await WealthPage.tapCreateAssetButton();
  //     await driver.pause(2000);
  //     await LoginPage.scrollToEdge('up', { debug: true });
  //   });
  //   await stepSS('Проверить создание актива с правильными данными', async () => {
  //     await WealthPage.verifyAssetCreated(assetName, assetPrice);
  //   });
  //   await stepSS('Нажать Назад', async () => {
  //     await LoginPage.scrollToEdge('down');
  //     // await DashboardPage.tapIncomeEntryButton();
  //     await driver.back();
  //   });
  //   await stepSS('Выход из системы', async () => {
  //     await browser.pause(3000);  // Увеличена пауза для медленных эмуляторов
  //     await LoginPage.tapProfileButton();
  //     // await browser.pause(2000);  // Увеличена пауза для медленных эмуляторов
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });

  // it('Создание цели "Без привязки к планированию"', async () => {
  //   const goalName = 'Отдых';
  //   const goalAmount = 150000;
  //   const goalPercent = 10;
  //   const savedAmount = '5000';
  //   const yieldPercent = '7';

  //   addTestMeta({
  //     type: 'goal',
  //     ownerData,
  //     goalName,
  //     goalAmount,
  //     goalPercent,
  //     savedAmount,
  //     yieldPercent,
  //   });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Нажать на кнопку Создать план и цели', async () => {
  //     await LoginPage.scrollToEdge('up');
  //     await DashboardPage.tapCreatePlanGoalsButton();
  //   });
  //   await stepSS('Нажать на Создать цель', async () => {
  //     await GoalsPage.tapCreateGoalButton();
  //   });
  //   await stepSS('Ввести название цели', async () => {
  //     await GoalsPage.setGoalName(goalName);
  //   });
  //   await stepSS('Ввести сумму', async () => {
  //     await GoalsPage.setGoalAmount(goalAmount);
  //   });
  //   await stepSS('Выбрать дату (следующий год)', async () => {
  //     await GoalsPage.tapGoalDateInput();
  //     await driver.pause(2500); // Увеличена пауза - ждем полной загрузки календаря перед кликом на год
  //     await DatePickerPage.clickDatePickerYearHeader(); // Метод уже ждет появления списка годов
  //     await DatePickerPage.selectNextYear();
  //     await driver.pause(500); // Ждем применения выбора года
  //     await DatePickerPage.clickOkButton();
  //   });
  //   await stepSS('Ввести процент роста', async () => {
  //     await GoalsPage.setGoalPercent(goalPercent);
  //   });
  //   await stepSS('Нажать Далее (переход к экрану накоплений)', async () => {
  //     await GoalsPage.tapNextButton();
  //   });
  //   await stepSS('Ввести сумму накоплений', async () => {
  //     await GoalsPage.setSavedAmount(savedAmount);
  //   });
  //   await stepSS('Ввести доходность', async () => {
  //     await GoalsPage.setYieldPercent(yieldPercent);
  //   });
  //   await stepSS('Нажать Далее (переход к загрузке фото)', async () => {
  //     await GoalsPage.tapNextButton();
  //   });
    
  //   // Загрузка фото работает только на эмуляторе
  //   if (!global.isRealDevice) {
  //     await stepSS('Загрузить фото цели', async () => {
  //       await GoalsPage.uploadGoalPhoto();
  //     });
  //   } else {
  //     console.log('[test] Загрузка фото пропущена (реальное устройство)');
  //   }
    
  //   await stepSS('Нажать Создать', async () => {
  //     await GoalsPage.tapCreateButton();
  //     await driver.pause(3000); // Ожидание создания цели и возврата на экран "План и цели"
  //   });
  //   await stepSS('Проверить созданную цель в блоке "Цели"', async () => {
  //     await GoalsPage.verifyGoalDisplayed(goalName, 3);
  //   });
  //   await stepSS('Проверить созданную цель в блоке "Цели" на Дашборде', async () => {
  //     await driver.back();
  //     await GoalsPage.verifyGoalDisplayed(goalName, 3);
  //   });
    
  //   // TODO: Углубленно проверить вычисления целей
    
  //   // await stepSS('Проверить вычисления цели', async () => {
  //   //   await GoalsPage.tapGoalByName(goalName);
  //   //   await driver.pause(3000); // Ожидание загрузки страницы детальной информации цели
  //   // });
    
  //   await stepSS('Выход из системы', async () => {
  //     await LoginPage.scrollToEdge('down');
  //     await LoginPage.tapProfileButton();
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });

  // it('Создание плана', async () => {
  //   const incomeAmount = 150000;
  //   const expenseAmount = 120000;
  //   const positiveIncomeIndexation = 25;
  //   const neutralIncomeIndexation = 15;
  //   const negativeIncomeIndexation = 5;
  //   const expenseIndexation = 15;
  //   let indexationSettings; // Будем хранить извлеченные настройки индексации
    
  //   addTestMeta({
  //     type: 'plan',
  //     ownerData,
  //     incomeAmount,
  //     expenseAmount,
  //   });
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
  //   await stepSS('Нажать на кнопку Создать план и цели', async () => {
  //     await LoginPage.scrollToEdge('up');
      
  //     // Проверяем существование кнопки "Цели"
  //     const goalsButton = await $('android=new UiSelector().description("Цели")');
  //     const isGoalsButtonExists = await goalsButton.isDisplayed().catch(() => false);
      
  //     if (isGoalsButtonExists) {
  //       await DashboardPage.tapGoalsButton();
  //     } else {
  //       await DashboardPage.tapCreatePlanGoalsButton();
  //     }
  //   });
  //   await stepSS('Нажать на Создать план', async () => {
  //     await PlanPage.tapCreatePlanButton();
  //   });
  //   await stepSS('Ввести сумму дохода', async () => {
  //     await PlanPage.setIncomeAmount(incomeAmount);
  //     // await LoginPage.scrollBySteps('up', 1);
  //   });
  //   await stepSS('Ввести сумму расходов', async () => {
  //     // await LoginPage.scrollBySteps('up', 1);
  //     await LoginPage.scrollToEdge('up');
  //     await PlanPage.setExpenseAmount(expenseAmount);
  //   });
  //   await stepSS('Нажать Расширенные настройки', async () => {
  //     await PlanPage.tapAdvancedSettingsButton();
  //   });
  //   await stepSS('Нажать Далее', async () => {
  //     await PlanPage.tapNextButton();
  //   });
  //   await stepSS('Установить значения индексации', async () => {
  //     await PlanPage.setIndexationSettings(
  //       positiveIncomeIndexation,
  //       neutralIncomeIndexation,
  //       negativeIncomeIndexation,
  //       expenseIndexation
  //     );
  //   });
  //   await stepSS('Извлечь настройки индексации', async () => {
  //     // Извлекаем все настройки индексации из UI
  //     indexationSettings = await PlanPage.getIndexationSettings();
  //     console.log('[Test] Извлеченные настройки индексации:', JSON.stringify(indexationSettings, null, 2));
  //   });
  //   await stepSS('Нажать Создать', async () => {
  //     await PlanPage.tapCreateButton();
  //     await browser.pause(3000); // Ждем загрузки данных плана
  //   });
    
  //   await stepSS('Проверить финансовые расчеты плана', async () => {
  //     const validationResult = await PlanPage.validatePlanCalculations({
  //       incomeAmount: incomeAmount,
  //       expenseAmount: expenseAmount,
  //       indexationSettings: indexationSettings // Передаем извлеченные настройки индексации
  //     });
      
  //     if (validationResult.success) {
  //       console.log('[Test] ✅ Валидация финансовых расчетов прошла успешно');
  //     } else {
  //       console.error('[Test] ❌ Ошибка валидации:', validationResult.error);
  //       console.error('[Test] ❌ Детали:', JSON.stringify(validationResult, null, 2));
  //       throw new Error(`Валидация финансовых расчетов провалилась: ${validationResult.error}`);
  //     }
  //   });
    
  //   await stepSS('Нажать Сохранить', async () => {
  //     await PlanPage.tapSaveButton();
  //     await browser.pause(3000);
  //   });
    
  //   await stepSS('Нажать Назад', async () => {
  //     await driver.back();
  //   });

  //   await stepSS('Проверка Плановых доходов и расходов', async () => {
  //     await DashboardPage.verifyPlanIncomeExpenseFlow(incomeAmount, expenseAmount, indexationSettings, LoginPage);
  //   });
  //   await stepSS('Выход из системы', async () => {
  //     await LoginPage.scrollToEdge('down');
  //     await LoginPage.tapProfileButton();
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });

  // });

  // it('Создание цели "С привязкой к планированию"', async () => {
  //   const goalName = 'Автомобиль';
  //   const goalAmount = 1500000;
  //   const goalPercent = 15;
  //   const savedAmount = '50000';
  //   const yieldPercent = '10';
  //   const paymentsCount = '24'; // Количество платежей

  //   addTestMeta({
  //     type: 'goal',
  //     ownerData,
  //     goalName,
  //     goalAmount,
  //     goalPercent,
  //     savedAmount,
  //     yieldPercent,
  //     paymentsCount,
  //   });
    
  //   await prepareApp(driver, LoginPage, attachScreenshot);
  //   await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
  //     await LoginPage.loginWithCredentials(ownerData.email, ownerData.password);
  //   });
    
  //   await stepSS('Нажать на кнопку Создать план и цели', async () => {
  //     await LoginPage.scrollToEdge('up');
      
  //     // Проверяем существование кнопки "Цели"
  //     const goalsButton = await $('android=new UiSelector().description("Цели")');
  //     const isGoalsButtonExists = await goalsButton.isDisplayed().catch(() => false);
      
  //     if (isGoalsButtonExists) {
  //       await DashboardPage.tapGoalsButton();
  //     } else {
  //       await DashboardPage.tapCreatePlanGoalsButton();
  //     }
  //   });
    
  //   await stepSS('Нажать на Создать цель', async () => {
  //     await GoalsPage.tapCreateGoalButtonSecond();
  //   });
    
  //   await stepSS('Открыть выбор "Финансовое планирование"', async () => {
  //     await GoalsPage.tapFinancialPlanningInput();
  //   });
    
  //   await stepSS('Выбрать "С привязкой к планированию"', async () => {
  //     await GoalsPage.selectFinancialPlanningWithPlan();
  //   });
    
  //   await stepSS('Ввести название цели', async () => {
  //     await GoalsPage.setGoalName(goalName);
  //   });
    
  //   await stepSS('Ввести сумму', async () => {
  //     await GoalsPage.setGoalAmount(goalAmount);
  //   });

  //   await stepSS('Выбрать дату (следующий год)', async () => {
  //     await GoalsPage.tapGoalDateInput();
  //     await driver.pause(2500); // Увеличена пауза - ждем полной загрузки календаря перед кликом на год
  //     await DatePickerPage.clickDatePickerYearHeader(); // Метод уже ждет появления списка годов
  //     await DatePickerPage.selectNextYear();
  //     await driver.pause(500); // Ждем применения выбора года
  //     await DatePickerPage.clickOkButton();
  //   });
    
  //   await stepSS('Ввести процент роста', async () => {
  //     await GoalsPage.setGoalPercent(goalPercent);
  //   });
    
  //   await stepSS('Нажать Далее (переход к экрану накоплений)', async () => {
  //     await GoalsPage.tapNextButton();
  //   });
    
  //   await stepSS('Ввести сумму накоплений', async () => {
  //     await GoalsPage.setSavedAmount(savedAmount);
  //   });
    
  //   await stepSS('Ввести доходность', async () => {
  //     await GoalsPage.setYieldPercent(yieldPercent);
  //   });
    
  //   await stepSS('Нажать Далее', async () => {
  //     await GoalsPage.tapNextButton();
  //   });
    
  //   // Загрузка фото работает только на эмуляторе
  //   if (!global.isRealDevice) {
  //     await stepSS('Загрузить фото цели', async () => {
  //       await GoalsPage.uploadGoalPhoto();
  //     });
  //   } else {
  //     console.log('[test] Загрузка фото пропущена (реальное устройство)');
  //   }
    
  //   await stepSS('Нажать Рассчитать', async () => {
  //     await GoalsPage.tapCalculateButton();
  //     await driver.pause(5000);
  //   });
    
  //   await stepSS('Нажать Создать', async () => {
  //     await GoalsPage.tapCreateButton();
  //     await driver.pause(3000);
  //   });
    
  //   await stepSS('Проверить созданную цель в блоке "Цели"', async () => {
  //     await GoalsPage.verifyGoalDisplayed(goalName);
  //   });
    
  //   await stepSS('Проверить созданную цель в блоке "Цели" на Дашборде', async () => {
  //     await driver.back();
  //     await GoalsPage.verifyGoalDisplayed(goalName);
  //   });
    
  //   // TODO: Углубленно проверить вычисления целей
  //   // и обязательные платежи по цели в соответствии с планом на Дашборде
    
  //   // await stepSS('Проверить вычисления цели', async () => {
  //   //   await GoalsPage.tapGoalByName(goalName);
  //   //   await driver.pause(3000); // Ожидание загрузки страницы детальной информации цели
  //   // });
    
  //   await stepSS('Выход из системы', async () => {
  //     await LoginPage.scrollToEdge('down');
  //     await LoginPage.tapProfileButton();
  //     await LoginPage.scrollToEdge('up');
  //     await LoginPage.tapLogoutButton();
  //   });
  // });
});

afterEach(async function () {
  await driver.pause(5000);
  
  // Если тест упал, сбрасываем состояние полей авторизации для следующего теста
  if (this.currentTest && this.currentTest.state === 'failed') {
    console.log('[afterEach] Тест упал, сброс состояния авторизации');
    LoginPage.resetCredentialsState();
  }
});

// ============================================================================
// НОВЫЕ ТЕСТЫ - ЧАТ И ДРУГИЕ
// ============================================================================

describe('WS mobile tests - Чат+', () => {
  let ownerData; // Используем того же owner, но он пересоздастся

  beforeEach(async function () {
    // Проверка данных владельца для всех тестов (кроме регистрации)
    if (this.currentTest.title !== 'Регистрация пользователя для чата') {
      ownerData = TestDataManager.getTestData('owner');
      if (!ownerData || !('password' in ownerData)) {
        throw new Error('Данные владельца отсутствуют или некорректны. Запустите тест регистрации сначала.');
      }
    }
  });

   it('Сброс данных аккаунта (Начать заново) тест чата', async () => {
    addTestMeta({ type: 'login', ownerData });
    await prepareApp(driver, LoginPage, attachScreenshot);
    await stepSS('Ввести email и пароль и нажать "Войти"', async () => {
      // Первая авторизация - всегда вводим данные
      await LoginPage.loginWithCredentials(ownerData.email, ownerData.password, { forceInput: true });
    }); // Измерение времени временно отключено
    // }, { 
    //   measurePageLoad: true,
    //   pageLoadLabel: 'Авторизация и загрузка главного экрана'
    // });

    await stepSS('Войти в настройки', async () => {
      await browser.pause(2000);
      await LoginPage.tapProfileButton();
    });
    await stepSS('Войти в редактирование профиля', async () => {
      await LoginPage.tapEditProfileButton();
      await browser.pause(1000);
    });

    let profileData;
    await stepSS('Сгенерировать данные профиля', async () => {
      faker.locale = 'ru';
      profileData = {
        lastName: faker.person.lastName(),
        firstName: faker.person.firstName(),
        middleName: faker.person.middleName(),
        birthYear: 2003,
        phone: faker.phone.number('##########') // Без +7, он автоматически добавляется
      };
    });

    await stepSS('Ввести фамилию', async () => {
      await ProfilePage.setLastName(profileData.lastName);
    });

    await stepSS('Ввести имя', async () => {
      await ProfilePage.setFirstName(profileData.firstName);
    });

    await stepSS('Ввести отчество', async () => {
      await ProfilePage.setMiddleName(profileData.middleName);
    });

    await stepSS('Выбрать дату рождения', async () => {
      await ProfilePage.setBirthDate(profileData.birthYear);
    });

    await stepSS('Ввести номер телефона', async () => {
      await ProfilePage.setPhone(profileData.phone);
      await browser.pause(1000);
    });

    await stepSS('Сохранить профиль', async () => {
      await ProfilePage.tapSaveButton();
      await browser.pause(5000);
    });

    await stepSS('Прокрутить к кнопке "Начать заново"', async () => {
      await LoginPage.scrollToEdge('up', { maxSwipes: 1 });
    });

    await stepSS('Нажать кнопку "Начать заново"', async () => {
      await ProfilePage.tapStartOverButton();
    });

    await stepSS('Подтвердить сброс аккаунта', async () => {
      await ProfilePage.tapConfirmDialogButton();
      await driver.pause(7000);
    });

    await stepSS('Вернуться на главный экран', async () => {
      await LoginPage.scrollToEdge('down', { maxSwipes: 1 });
      await driver.back();
    });

    await stepSS('Открыть Чат', async () => {
      await browser.pause(1000);
      // Автоматический расчет координат на основе размера экрана
      // (работает для любого устройства - эмулятор или реальный девайс)
      await DashboardPage.tapChatButton();
      await browser.pause(2000);

    });
    await stepSS('Открыть чат со службой поддержки', async () => {
      await DashboardPage.tapSupportChatItem();
    });
    
    let testMessage;
    await stepSS('Ввести сообщение в чат', async () => {
      testMessage = `Тестовое сообщение ${Date.now()}`;
      await ChatPage.setChatMessage(testMessage);
    });
    
    await stepSS('Отправить сообщение', async () => {
      await ChatPage.tapSendMessageButton();
      await browser.pause(3000); // Ожидание отправки сообщения
    });
    await stepSS('Войти на сайт поддержки', async () => {
      global.playwrightBrowser = await chromium.launch({ headless: false });
      await SupportWebHelper.login(global.playwrightBrowser, 'support@support.ru', '123456');
    });
    
    await stepSS('Проверить наличие непривязанных контактов', async () => {
      await SupportWebHelper.getUnassignedChatsCount();
    });
    
    await stepSS('Открыть окно непривязанных чатов', async () => {
      await SupportWebHelper.openUnassignedChatsWindow();
    });
    
    await stepSS('Найти сообщение пользователя', async () => {
      global.foundMessageEntry = await SupportWebHelper.findUserMessage(ownerData.email, testMessage);
    });
    
    await stepSS('Принять сообщение', async () => {
      await SupportWebHelper.acceptMessage(global.foundMessageEntry);
    });
    
    await stepSS('Закрыть окно непривязанных чатов', async () => {
      await SupportWebHelper.closeUnassignedChatsWindow();
    });
    
    await stepSS('Найти пользователя в списке контактов', async () => {
      global.foundUserContact = await SupportWebHelper.findUserInContactList(ownerData.email);
    });
    
    await stepSS('Открыть чат с пользователем', async () => {
      await SupportWebHelper.openUserChat(global.foundUserContact);
    });
    
    await stepSS('Проверить сообщение пользователя в чате', async () => {
      await SupportWebHelper.verifyUserMessageInChat(testMessage);
    });
    
    let supportReply;
    await stepSS('Отправить ответ от саппорта', async () => {
      supportReply = `Ответ саппорта ${Date.now()}`;
      await SupportWebHelper.sendReplyMessage(supportReply);
    });
    
    await stepSS('Проверить ответ саппорта в чате', async () => {
      await SupportWebHelper.verifySupportReplyInChat(supportReply);
    });
    
    await stepSS('Выйти из чата', async () => {
      await SupportWebHelper.exitChat();
    });
    
    await stepSS('Закрыть браузер поддержки', async () => {
      await SupportWebHelper.close();
      if (global.playwrightBrowser) {
        await global.playwrightBrowser.close();
      }
    });
    
    await stepSS('Загрузить изображение на устройство', async () => {
      await ChatPage.uploadImageToDevice();
    });
    
    await stepSS('Нажать добавить файл', async () => {
      await ChatPage.tapAttachButton();
    });

    await stepSS('Выбрать вкладку Photos', async () => {
      await ChatPage.selectPhotosTab();
    });

    await stepSS('Закрыть информационное сообщение', async () => {
      await ChatPage.dismissPermissionInfo();
    });

    await stepSS('Выбрать и отправить первое изображение', async () => {
      await ChatPage.selectFirstImage();
    });

    await stepSS('Войти на сайт поддержки', async () => {
      global.playwrightBrowser = await chromium.launch({ headless: false });
      await SupportWebHelper.login(global.playwrightBrowser, 'support@support.ru', '123456');
    });
    
    await stepSS('Проверить наличие непривязанных контактов', async () => {
      await SupportWebHelper.getUnassignedChatsCount();
    });
    
    await stepSS('Открыть окно непривязанных чатов', async () => {
      await SupportWebHelper.openUnassignedChatsWindow();
    });
    
    await stepSS('Найти сообщение пользователя', async () => {
      global.foundMessageEntry = await SupportWebHelper.findUserMessage(ownerData.email, testMessage);
    });
    
    await stepSS('Принять сообщение', async () => {
      await SupportWebHelper.acceptMessage(global.foundMessageEntry);
    });
    
    await stepSS('Закрыть окно непривязанных чатов', async () => {
      await SupportWebHelper.closeUnassignedChatsWindow();
    });
    
    await stepSS('Найти пользователя в списке контактов', async () => {
      global.foundUserContact = await SupportWebHelper.findUserInContactList(ownerData.email);
    });
    
    await stepSS('Открыть чат с пользователем', async () => {
      await SupportWebHelper.openUserChat(global.foundUserContact);
    });
    
    await stepSS('Вернуться назад 2 раза', async () => {
      await driver.back();
      await browser.pause(1000);
      await driver.back();
    });
    
    await stepSS('Выход из системы', async () => {
      await LoginPage.tapProfileButton();
      await LoginPage.scrollToEdge('up');
      await LoginPage.tapLogoutButton();
    });
    
  });

  afterEach(async function () {
    await driver.pause(5000);
    
    if (this.currentTest && this.currentTest.state === 'failed') {
      console.log('[afterEach] Тест упал, сброс состояния авторизации');
      LoginPage.resetCredentialsState();
    }
  });
});
