import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';
import CommonCatalogPage from './CommonCatalogPage.js';
import DatePickerPage from './DatePickerPage.js';
import IncomeExpensePage from './IncomeExpensePage.js';

const selectors = {
  rectViewElement:
    '(//android.widget.ScrollView)[2]//android.view.ViewGroup/android.view.ViewGroup/android.view.ViewGroup[3]',
  obligationTypeButton: 'android=new UiSelector().description("Обязательство")',
  investmentTypeInput: '~Тип инвестиции',
  autoLoanCategoryButton: '~Автокредит',
  loanCategoryButton: '~Займ',
  investmentDepositAccountInput: '~Счёт зачисления средств',
  debitAccountButton: '~Счёт списания средств',
  periodicPaymentTypeButton: '~Периодичный',
  incomeAmountInputField: 'id=income',
  frequencyInput: '~Периодичность',
  monthlyFrequencyButton: '~Месяц',
  creditAmountContainer: '~Сумма кредита',
  paymentTypeInput: '~Тип выплат',
  paymentAmountContainer: '~Сумма платежа',
  startDateAndTimeInput: '~Дата и время начала',
  accountButton: '-android uiautomator: new UiSelector().text("Счёт")',
  typeInput: '~Тип счёта',
  bankType: '~Банковский',
  undefinedInput: '-android uiautomator: new UiSelector().resourceId("undefined").instance(0)',
  bankInput: '~Название банка',
  sberbankButton: '~СберБанк',
  subAccountNameElement:
    '-android uiautomator: new UiSelector().resourceId("undefined").instance(1)',
  balanceInput: '-android uiautomator: new UiSelector().text("0")',
  createAccountButton: '~Создать счет',
  incomeEntryButton:
    '-android uiautomator: new UiSelector().className("android.view.ViewGroup").instance(11)',
  endDateAndTimeInput: '~Дата и время завершения',
  investmentGroupInput: '~Группа инвестиции',
  assetClassificationInput: '~Классификация',
  assetTypeInput: '~Тип актива',
  acquisitionMethodInput: '~Способ приобретения актива',
  purchaseAccountInput: 'android=new UiSelector().description("Счёт покупки")',
  purchasePriceInput: 'id=buy_sum',
  purchasePriceContainer: 'android=new UiSelector().description("Цена покупки")',
  purchaseDateTimeInput: '~Дата и время покупки',
  createAssetButton: '~Создать',
  investmentTypeApartmentOption: 'android=new UiSelector().description("Квартира")',
  investmentGroupRealEstateOption: 'android=new UiSelector().description("Недвижимость")',
  assetTypePersonalOption: 'android=new UiSelector().description("Личный актив")',
  acquisitionMethodPurchaseOption: 'android=new UiSelector().description("Покупка")',
  assetButton: 'android=new UiSelector().description("Актив")',
  assetNameContainer: 'android=new UiSelector().description("Название")',
  assetDescriptionContainer: 'android=new UiSelector().description("Описание")',
  comment: 'android=new UiSelector().resourceId("comment")',
};

class WealthPage extends BasePage {
  async tapRectView() {
    await this.click(this.rectViewElement);
  }
  async tapAccountButton() {
    await this.click(this.accountButton);
  }
  async tapTypeInput() {
    await this.click(this.typeInput);
  }
  async tapBankType() {
    await this.click(this.bankType);
  }
  async tapBankInput() {
    await this.click(this.bankInput);
  }
  async tapSberbank() {
    await this.click(this.sberbankButton);
  }
  async tapObligationType() {
    await this.click(this.obligationTypeButton);
  }
  async tapInvestmentType() {
    await this.click(this.investmentTypeInput);
  }
  async tapAutoLoanCategory() {
    await this.click(this.autoLoanCategoryButton);
  }
  async tapLoanCategory() {
    await this.click(this.loanCategoryButton);
  }
  async tapInvestmentDepositAccount() {
    await this.click(this.investmentDepositAccountInput);
  }
  async tapDebitAccountButton() {
    await this.click(this.debitAccountButton);
  }
  async tapPeriodicPaymentType() {
    await this.click(this.periodicPaymentTypeButton);
  }
  async tapFrequency() {
    await this.click(this.frequencyInput);
  }
  async tapMonthlyFrequency() {
    await this.click(this.monthlyFrequencyButton);
  }
  async tapCreditAmountContainer(amount) {
    await this.click(this.creditAmountContainer);
    await this.typeDigits(this.creditAmountContainer, amount);
  }
  async tapPaymentType() {
    await this.click(this.paymentTypeInput);
  }
  async tapPaymentAmountContainer(amount) {
    await this.click(this.paymentAmountContainer);
    await this.typeDigits(this.paymentAmountContainer, amount);
  }
  async tapStartDateAndTime() {
    await this.click(this.startDateAndTimeInput);
  }
  async tapIncomeEntryButton() {
    await this.click(this.incomeEntryButton);
  }
  async tapCreateButton() {
    await this.click(this.createAccountButton);
  }
  async tapEndDateAndTime() {
    await this.click(this.endDateAndTimeInput);
  }
  async setUndefinedInputText(text) {
    await this.setValue(this.undefinedInput, text);
  }
  async setSubAccountNameText(text) {
    await this.setValue(this.subAccountNameElement, text);
  }
  async setBalance(amount) {
    await this.typeDigits(this.balanceInput, amount);
  }
  async setIncomeAmountField(amount) {
    await this.typeDigits(this.incomeAmountInputField, amount);
  }
  async setCreditAmount(amount) {
    await this.typeDigits(this.creditAmountContainer, amount);
  }
  async setPaymentAmount(amount) {
    await this.typeDigits(this.paymentAmountContainer, amount);
  }
  async verifyAccountDisplayed(accountName, accountAmount) {
    const formattedAmount = accountAmount.toLocaleString('ru-RU');
    const accountElement = $(`~Account ${accountName}`);
    await accountElement.waitForExist({ timeout: 15000 });
    await accountElement.waitForDisplayed({ timeout: 15000 });
    const nameElement = accountElement.$(`android=new UiSelector().text("${accountName}")`);
    await nameElement.waitForExist({ timeout: 5000 });
    await nameElement.waitForDisplayed({ timeout: 5000 });
    const textViews = await accountElement.$$(`android.widget.TextView`);
    let foundAmount = false;
    for (const tv of textViews) {
      let text = await tv.getText();
      text = text.replace(/\s|\u00A0/g, '');
      if (text.startsWith(formattedAmount.replace(/\s/g, '')) && /[₽РP]$/i.test(text)) {
        foundAmount = true;
        break;
      }
    }
    if (!foundAmount)
      throw new Error(`Сумма аккаунта не найдена: ожидалось "${formattedAmount} ₽/Р"`);
    return true;
  }
  async verifyAutoLoanObligation(expectedCreditAmount, expectedPaymentAmount) {
    const expectedLeft = expectedCreditAmount - 2 * expectedPaymentAmount;
    const formattedLeft = `- ${expectedLeft.toLocaleString('ru-RU')} ₽`;
    const expectedCounter = '2 / 38';
    const autoLoanElement = await $('android=new UiSelector().descriptionStartsWith("Автокредит")');
    await autoLoanElement.waitForExist({ timeout: 15000 });
    await autoLoanElement.waitForDisplayed({ timeout: 15000 });
    const contentDesc = await autoLoanElement.getAttribute('contentDescription');
    if (!contentDesc.includes(formattedLeft))
      throw new Error(`Ожидался остаток "${formattedLeft}" в content-desc, но: "${contentDesc}"`);
    if (!contentDesc.includes(expectedCounter))
      throw new Error(`Ожидался счетчик "${expectedCounter}" в content-desc, но: "${contentDesc}"`);
    return true;
  }
  async tapAssetButton() {
    await this.click(this.assetButton);
  }
  async tapInvestmentTypeApartment() {
    await this.click(this.investmentTypeInput);
    await this.click(this.investmentTypeApartmentOption);
  }
  async tapInvestmentGroupRealEstate() {
    await this.click(this.investmentGroupInput);
    await this.click(this.investmentGroupRealEstateOption);
  }
  async tapAssetTypePersonal() {
    await this.click(this.assetTypeInput);
    await this.click(this.assetTypePersonalOption);
  }
  async tapAcquisitionMethodPurchase() {
    await this.click(this.acquisitionMethodInput);
    await this.click(this.acquisitionMethodPurchaseOption);
  }
  async setAssetName(name) {
    let containerEl;
    try {
      containerEl = await this.click(this.assetNameContainer);
    } catch (e) {
      console.log('[assetName] container click fail:', e.message);
    }
    const candidateSelectors = [
      'android=new UiSelector().resourceIdMatches(".*name.*")',
      'android=new UiSelector().className("android.widget.EditText").focused(true)',
    ];
    let target;
    for (const sel of candidateSelectors) {
      try {
        const el = await $(sel);
        if (await el.isExisting()) {
          if ((await el.isDisplayed().catch(() => false)) || sel.includes('focused')) {
            target = el;
            break;
          }
        }
      } catch {}
    }
    if (!target && containerEl) {
      target = containerEl;
    }
    if (!target) throw new Error('[assetName] не удалось найти поле ввода');
    try {
      await target.click();
      await browser.pause(80);
      await target.clearValue();
    } catch {}
    try {
      await target.setValue(name);
    } catch {
      for (const ch of name.split('')) {
        await driver.keys([ch]);
        await browser.pause(50);
      }
    }
    await browser.pause(150);
    try {
      const txt = (await target.getText())?.trim();
      if (!txt) {
        await target.click();
        await browser.pause(80);
        for (const ch of name.split('')) {
          await driver.keys([ch]);
          await browser.pause(50);
        }
      }
    } catch {}
  }
  async setAssetDescription(description) {
    let containerEl;
    try {
      containerEl = await this.click(this.assetDescriptionContainer);
    } catch (e) {
      console.log('[assetDesc] container click fail:', e.message);
    }
    const candidateSelectors = [
      'android=new UiSelector().resourceIdMatches(".*comment.*")',
      'android=new UiSelector().className("android.widget.EditText").focused(true)',
    ];
    let target;
    for (const sel of candidateSelectors) {
      try {
        const el = await $(sel);
        if (await el.isExisting()) {
          if ((await el.isDisplayed().catch(() => false)) || sel.includes('focused')) {
            target = el;
            break;
          }
        }
      } catch {}
    }
    if (!target && containerEl) {
      target = containerEl;
    }
    if (!target) throw new Error('[assetDesc] не удалось найти поле ввода');
    try {
      await target.click();
      await browser.pause(80);
      await target.clearValue();
    } catch {}
    try {
      await target.setValue(description);
    } catch {
      for (const ch of description.split('')) {
        await driver.keys([ch]);
        await browser.pause(50);
      }
    }
    await browser.pause(150);
    try {
      const txt = (await target.getText())?.trim();
      if (!txt) {
        await target.click();
        await browser.pause(80);
        for (const ch of description.split('')) {
          await driver.keys([ch]);
          await browser.pause(50);
        }
      }
    } catch {}
  }
  async setObligationDescription(description) {
    await this.setValue(this.comment, description);
  }
  async setPurchaseAccountMain() {
    await this.tapPurchaseAccount();
    await this.chooseMainAccountForPurchase();
  }
  async tapPurchaseAccount() {
    await this.click(this.purchaseAccountInput);
  }
  async chooseMainAccountForPurchase() {
    await CommonCatalogPage.tapMainAccountItem();
  }
  async setPurchasePrice(amount) {
    await this.click(this.purchasePriceContainer).catch(() => {});
    const candidateSelectors = [
      'android=new UiSelector().resourceId("buy_sum")',
      'android=new UiSelector().className("android.widget.EditText").focused(true)',
    ];
    let target;
    for (const sel of candidateSelectors) {
      try {
        const el = await $(sel);
        if (await el.isExisting()) {
          if ((await el.isDisplayed().catch(() => false)) || sel.includes('focused')) {
            target = el;
            break;
          }
        }
      } catch {}
    }
    if (!target) throw new Error('[purchasePrice] поле не найдено');
    try {
      await target.click();
      await browser.pause(60);
      await target.clearValue();
    } catch {}
    const digits = amount.toString();
    try {
      await target.setValue(digits);
    } catch {
      for (const d of digits) {
        await driver.keys([d]);
        await browser.pause(50);
      }
    }
    await browser.pause(120);
    try {
      const txt = (await target.getText())?.replace(/\D/g, '');
      if (txt !== digits) {
        await target.click().catch(() => {});
        for (const ch of digits) {
          await driver.keys([ch]);
          await browser.pause(40);
        }
      }
    } catch {}
  }
  async setPurchaseDateThreeMonthsAgo() {
    await this.click(this.purchaseDateTimeInput);
    await DatePickerPage.selectCurrentDate();
    await DatePickerPage.tapPreviousMonthThreeTimes();
    await DatePickerPage.selectDayInCalendar();
    await DatePickerPage.clickOkButton();
    await IncomeExpensePage.tapDoneButton();
  }
  async tapCreateAssetButton() {
    await this.click(this.createAssetButton);
  }
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(WealthPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new WealthPage();
