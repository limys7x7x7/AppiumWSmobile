import {
  addEpic,
  addFeature,
  addStory,
  addSeverity,
  addArgument,
  addDescription,
} from '@wdio/allure-reporter';

export function addTestMeta(params) {
  const ownerEmail = params && params.ownerData && params.ownerData.email;
  const ownerPassword = params && params.ownerData && params.ownerData.password;
  const ownerPinCode = params && params.ownerData && params.ownerData.pinCode;

  switch (params.type) {
    case 'registration': {
      addEpic('Пользователи');
      addFeature('Регистрация');
      addStory('Регистрация нового владельца');
      addSeverity('critical');
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить возможность регистрации нового владельца, получение кода подтверждения и установку PIN-кода.</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n    <li>PIN-код: <strong>${
          ownerPinCode || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    case 'login': {
      addEpic('Пользователи');
      addFeature('Авторизация');
      addStory('Вход владельца с корректными данными');
      addSeverity('critical');
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить успешную авторизацию зарегистрированного владельца.</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    case 'recovery': {
      addEpic('Пользователи');
      addFeature('Восстановление пароля');
      addStory('Сброс пароля владельца через код электронной почты');
      addSeverity('critical');
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить процесс восстановления пароля через отправку и ввод кода подтверждения.</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Новый пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    case 'account': {
      const { accountName, accountAmount, bankName } = params;
      addEpic('Финансовые операции');
      addFeature('Счета');
      addStory('Создание банковского счета');
      addSeverity('normal');
      if (accountName) addArgument('Название счета', accountName);
      if (bankName) addArgument('Банк', bankName);
      if (typeof accountAmount === 'number') addArgument('Начальный баланс', String(accountAmount));
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить создание банковского счета и корректное отображение его в интерфейсе.</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    case 'income': {
      const {
        incomeAmount,
        incomeCategory,
        incomeAccount,
        incomeComment,
        accountAmount,
        expectedWealthAmount,
      } = params;
      addEpic('Финансовые операции');
      addFeature('Добавление дохода');
      addStory('Создание дохода и проверка баланса');
      addSeverity('critical');
      addArgument('Категория дохода', incomeCategory || '');
      addArgument('Счет', incomeAccount || '');
      addArgument('Сумма дохода:', incomeAmount !== undefined ? String(incomeAmount) : '');
      addArgument('Комментарий', incomeComment || '');
      addArgument('Начальный баланс', accountAmount !== undefined ? String(accountAmount) : '');
      addArgument(
        'Ожидаемый итоговый баланс',
        expectedWealthAmount !== undefined ? String(expectedWealthAmount) : '',
      );
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить процесс добавления дохода и корректное отображение суммы:</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    case 'expense': {
      const {
        expenseAmount,
        expenseCategory,
        expenseAccount,
        expenseComment,
        accountAmount,
        incomeAmount,
        expectedWealthAmount,
      } = params;
      addEpic('Финансовые операции');
      addFeature('Добавление расхода');
      addStory('Создание расхода и проверка баланса');
      addSeverity('critical');
      addArgument('Категория расхода', expenseCategory || '');
      addArgument('Счет', expenseAccount || '');
      addArgument('Комментарий', expenseComment || '');
      addArgument('Начальный баланс', accountAmount !== undefined ? String(accountAmount) : '');
      addArgument('Сумма дохода', incomeAmount !== undefined ? String(incomeAmount) : '');
      addArgument('Сумма расхода', expenseAmount !== undefined ? String(expenseAmount) : '');
      addArgument(
        'Ожидаемый итоговый баланс',
        expectedWealthAmount !== undefined ? String(expectedWealthAmount) : '',
      );
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить процесс добавления расхода и корректное отображение суммы:</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    case 'obligation': {
      const {
        obligationType,
        investmentType,
        depositAccount,
        creditAmount,
        paymentType,
        paymentAmount,
        frequency,
        startDate,
      } = params;
      addEpic('Финансовые операции');
      addFeature('Создание обязательства');
      addStory('Создание обязательства с типом "Периодичный"');
      addSeverity('critical');
      addArgument('Тип обязательства', obligationType || '');
      addArgument('Тип инвестиции', investmentType || '');
      addArgument('Счет', depositAccount || '');
      addArgument('Сумма кредита', creditAmount !== undefined ? String(creditAmount) : '');
      addArgument('Тип выплат', paymentType || '');
      addArgument('Сумма платежа', paymentAmount !== undefined ? String(paymentAmount) : '');
      addArgument('Периодичность', frequency || '');
      addArgument('Дата начала', startDate || '');
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить процесс создания обязательства с типом "Периодичный":</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    case 'asset': {
      const {
        assetName,
        assetDescription,
        assetPrice,
        assetType,
        assetGroup,
        assetInvestmentType,
      } = params;
      addEpic('Финансовые операции');
      addFeature('Создание актива');
      addStory('Создание инвестиционного актива (Недвижимость / Квартира)');
      addSeverity('normal');
      addArgument('Тип инвестиции', assetInvestmentType || '');
      addArgument('Группа', assetGroup || '');
      addArgument('Тип актива', assetType || '');
      addArgument('Название', assetName || '');
      addArgument('Описание', assetDescription || '');
      addArgument('Цена покупки', assetPrice !== undefined ? String(assetPrice) : '');
      addDescription(
        `\n<div>\n  <h3>Цель теста</h3>\n  <p>Проверить создание инвестиционного актива типа "Квартира" в группе "Недвижимость".</p>\n  <ul>\n    <li>Email: <strong>${
          ownerEmail || ''
        }</strong></li>\n    <li>Пароль: <strong>${
          ownerPassword || ''
        }</strong></li>\n  </ul>\n</div>\n        `,
        'html',
      );
      break;
    }
    default:
      break;
  }
}
