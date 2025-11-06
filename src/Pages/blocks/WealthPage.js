import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';
import CommonCatalogPage from './CommonCatalogPage.js';
import DatePickerPage from './DatePickerPage.js';
import IncomeExpensePage from './IncomeExpensePage.js';

const selectors = {
  rectViewElement:
    'android=new UiSelector().className("android.view.ViewGroup").instance(18)',
  obligationTypeButton: 'android=new UiSelector().description("Обязательство")',
  investmentTypeInput: '~Тип обязательства', // Для обязательств
  investmentTypeInputAsset: '~Тип инвестиции', // Для активов
  autoLoanCategoryButton: '~Автокредит',
  loanCategoryButton: '~Займ',
  alimonyCategoryButton: '~Алименты',
  investmentDepositAccountInput: '~Счёт зачисления средств',
  debitAccountButton: '~Счёт списания средств',
  periodicPaymentTypeButton: '~Периодичный',
  incomeAmountInputField: 'id=income',
  paymentAmountInputField: 'id=income', // Сумма платежа для обязательств
  frequencyInput: '~Периодичность',
  frequencyDropdown: 'id=income_period_type', // Селектор выпадающего списка периодичности
  monthlyFrequencyButton: '~Месяц',
  creditAmountContainer: '~Сумма кредита',
  paymentTypeInput: '~Тип выплат',
  paymentAmountContainer: '~Сумма платежа',
  startDateAndTimeInput: '~Дата и время начала',
  accountButton: '~Счёт',
  typeInput: '~Тип счёта',
  bankType: '~Банковский',
  accountNameInput: 'android=new UiSelector().description("Название счета").childSelector(new UiSelector().className("android.widget.EditText"))',
  bankInput: '~Название банка',
  sberbankButton: '~СберБанк',
  subAccountNameInput: 'android=new UiSelector().description("Название субсчета").childSelector(new UiSelector().className("android.widget.EditText"))',
  balanceInput: '~Баланс',
  createAccountButton: '~Создать счет',
  incomeEntryButton: 'android=new UiSelector().resourceId("back-button")',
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
  assetNameInput: 'android=new UiSelector().resourceId("name")',
  assetDescriptionContainer: 'android=new UiSelector().description("Описание")',
  comment: 'android=new UiSelector().resourceId("comment")',
  createdAssetCard: (name, amount) => `android=new UiSelector().description("${name}, ${amount} ₽")`,
  createdAssetName: 'android=new UiSelector().className("android.widget.TextView").textContains("Квартира")',
  createdAssetAmount: 'android=new UiSelector().className("android.widget.TextView").text("10 000 000 ₽")',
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
  async tapAlimonyCategory() {
    await this.click(this.alimonyCategoryButton);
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
  async setAccountName(text) {
    await this.setValue(this.accountNameInput, text);
  }
  async setSubAccountName(text) {
    await this.setValue(this.subAccountNameInput, text);
  }
  async setBalance(amount) {
    await this.typeDigits(this.balanceInput, amount);
  }
  async setIncomeAmountField(amount) {
    await this.typeDigits(this.incomeAmountInputField, amount);
  }
  async setPaymentAmount(amount) {
    // Используем тот же подход что и tapPaymentAmountContainer - клик + ввод в контейнер
    await this.click(this.paymentAmountContainer);
    await this.typeDigits(this.paymentAmountContainer, amount);
  }
  async setCreditAmount(amount) {
    await this.typeDigits(this.creditAmountContainer, amount);
  }
  async setObligationDescription(text) {
    await this.setValue(this.comment, text);
  }
  async tapFrequencyDropdown() {
    await this.click(this.frequencyDropdown);
  }
  async verifyAccountDisplayed(accountName, accountAmount) {
    const formattedAmount = accountAmount.toLocaleString('ru-RU');
    const accountElement = $(`~Account ${accountName}`);
    await accountElement.waitForExist({ timeout: 8000 });  // ОПТИМИЗИРОВАНО: 8000ms вместо 15000ms
    await accountElement.waitForDisplayed({ timeout: 8000 });  // ОПТИМИЗИРОВАНО: 8000ms вместо 15000ms
    const nameElement = accountElement.$(`android=new UiSelector().text("${accountName}")`);
    await nameElement.waitForExist({ timeout: 3000 });  // ОПТИМИЗИРОВАНО: 3000ms вместо 5000ms
    await nameElement.waitForDisplayed({ timeout: 3000 });  // ОПТИМИЗИРОВАНО: 3000ms вместо 5000ms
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
    const formattedAmount = expectedLeft.toLocaleString('ru-RU');
    const autoLoanElement = await $('android=new UiSelector().descriptionStartsWith("Автокредит")');
    await autoLoanElement.waitForExist({ timeout: 8000 });  // ОПТИМИЗИРОВАНО: 8000ms вместо 15000ms
    await autoLoanElement.waitForDisplayed({ timeout: 8000 });  // ОПТИМИЗИРОВАНО: 8000ms вместо 15000ms
    const contentDesc = await autoLoanElement.getAttribute('contentDescription');
    // content-desc формат: "Автокредит, -1 428 000 ₽, 2 / 38"
    // Нормализуем пробелы для корректного сравнения
    const normalizedDesc = contentDesc.replace(/\s+/g, ' ');
    const normalizedExpected = `-${formattedAmount} ₽`.replace(/\s+/g, ' ');
    
    if (!normalizedDesc.includes(normalizedExpected))
      throw new Error(`Ожидался остаток "${normalizedExpected}" в content-desc, но: "${contentDesc}"`);
    // Проверяем наличие счетчика платежей (гибкая проверка через regex)
    if (!/\d+\s*\/\s*\d+/.test(contentDesc))
      throw new Error(`Счетчик платежей не найден в content-desc: "${contentDesc}"`);
    return true;
  }
  async tapAssetButton() {
    await this.click(this.assetButton);
  }
  async tapInvestmentTypeApartment() {
    await this.click(this.investmentTypeInputAsset); // Используем селектор для актива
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
    await this.setValue(this.assetNameInput, name);
  }
  async setAssetDescription(description) {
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
    await this.click(this.purchasePriceContainer);
    await this.typeDigits(this.purchasePriceContainer, amount);
  }
  /**
   * Установить дату покупки на N месяцев назад
   * @param {number} monthsAgo - Количество месяцев назад (по умолчанию 3)
   */
  async setPurchaseDate(monthsAgo = 3) {
    await this.click(this.purchaseDateTimeInput);
    await browser.pause(1000);
    await DatePickerPage.selectCurrentDate();
    await DatePickerPage.tapPreviousMonth(monthsAgo);
    await DatePickerPage.selectDayInCalendar();
    await DatePickerPage.clickOkButton();
    await IncomeExpensePage.tapDoneButton();
  }
  
  /**
   * @deprecated Используйте setPurchaseDate(3) вместо этого
   */
  async setPurchaseDateThreeMonthsAgo() {
    await this.setPurchaseDate(3);
  }
  async tapCreateAssetButton() {
    await this.click(this.createAssetButton);
  }
  
  /**
   * Проверяет, что актив создан с правильными данными
   * @param {string} name - Название актива (например, "Квартира")
   * @param {number} amount - Сумма актива (например, 10000000)
   */
  async verifyAssetCreated(name, amount) {
    const formattedAmount = amount.toLocaleString('ru-RU').replace(/\s/g, ' ');
    const contentDesc = `${name}, ${formattedAmount} ₽`;
    
    console.log(`[verifyAssetCreated] Проверяем актив с content-desc: "${contentDesc}"`);
    
    const assetCardSelector = `android=new UiSelector().description("${contentDesc}")`;
    const assetCard = await $(assetCardSelector);
    
    const isDisplayed = await assetCard.isDisplayed();
    if (!isDisplayed) {
      throw new Error(`Актив с описанием "${contentDesc}" не отображается на экране`);
    }
    
    console.log(`[verifyAssetCreated] ✅ Актив "${name}" с суммой ${formattedAmount} ₽ успешно создан`);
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
