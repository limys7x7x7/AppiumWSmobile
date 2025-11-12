import BasePage from './BasePage.js';

const selectors = {
  // Используем XPath для надежного поиска на странице редактирования профиля
  // Страница содержит несколько ScrollView с полями ввода
  editProfileContainer: 'android=new UiSelector().className("android.widget.ScrollView")',
  
  // EditText элементы по индексам (после открытия страницы профиля)
  lastNameInput: '//android.view.ViewGroup[@content-desc="Введите фамилию"]/android.widget.EditText',
  firstNameInput: '//android.view.ViewGroup[@content-desc="Введите имя"]/android.widget.EditText',
  middleNameInput: '//android.view.ViewGroup[@content-desc="Введите отчество"]/android.widget.EditText',
  phoneInput: '//android.view.ViewGroup[@content-desc="Введите телефон"]/android.widget.EditText', // Надёжный селектор по контейнеру
  
  // Дата рождения - используем точный селектор по content-desc
  birthDateField: 'android=new UiSelector().description("Дата рождения")',
  
  // Кнопка сохранения
  saveButton: 'android=new UiSelector().description("Сохранить")',
  
  // Настройки и сброс аккаунта
  startOverButton: 'android=new UiSelector().description("Начать заново")',
  confirmDialogButton: 'android=new UiSelector().resourceId("android:id/button1")',
};

class ProfilePage extends BasePage {
  
  // === МЕТОД: ВВОД ФАМИЛИИ ===
  async setLastName(lastName) {
    console.log(`[ProfilePage.setLastName] Ввод фамилии: "${lastName}"`);
    await this.setValue(this.lastNameInput, lastName);
  }

  // === МЕТОД: ВВОД ИМЕНИ ===
  async setFirstName(firstName) {
    console.log(`[ProfilePage.setFirstName] Ввод имени: "${firstName}"`);
    await this.setValue(this.firstNameInput, firstName);
  }

  // === МЕТОД: ВВОД ОТЧЕСТВА ===
  async setMiddleName(middleName) {
    console.log(`[ProfilePage.setMiddleName] Ввод отчества: "${middleName}"`);
    await this.setValue(this.middleNameInput, middleName);
  }

  // === МЕТОД: ВЫБОР ДАТЫ РОЖДЕНИЯ ===
  async setBirthDate(year = 2000) {
    console.log(`[ProfilePage.setBirthDate] Выбор даты рождения, год: ${year}`);
    const dateField = await $(this.birthDateField);
    await dateField.waitForDisplayed({ timeout: 5000 });
    await dateField.click();
    await browser.pause(1000);
    
    const DatePickerPage = (await import('./blocks/DatePickerPage.js')).default;
    
    await DatePickerPage.clickDatePickerYearHeader();
    await browser.pause(1500);
    
    const targetYear = year.toString();
    console.log(`[ProfilePage.setBirthDate] Скроллим вниз к году: ${targetYear}`);
    
    // Делаем 4 свайпа вниз для доступа к старым годам
    for (let i = 0; i < 2; i++) {
      await driver.execute('mobile: swipeGesture', {
        left: 500,
        top: 1500,
        width: 200,
        height: 800,
        direction: 'down',
        percent: 0.75
      });
      await browser.pause(300);
    }
    
    // Теперь ищем нужный год
    const scrollSelector = 
      'android=new UiScrollable(new UiSelector().scrollable(true)).setAsVerticalList()' +
      `.scrollIntoView(new UiSelector().text("${targetYear}"))`;
    
    try {
      const yearElement = await $(scrollSelector);
      await browser.pause(500);
      await yearElement.click();
      console.log(`[ProfilePage.setBirthDate] ✅ Год ${targetYear} выбран`);
    } catch (error) {
      console.log(`[ProfilePage.setBirthDate] ❌ Ошибка выбора года: ${error.message}`);
      throw error;
    }
    
    await browser.pause(500);
    
    await DatePickerPage.clickOkButton();
    await browser.pause(500);
  }

  // === МЕТОД: ВВОД ТЕЛЕФОНА ===
  async setPhone(phone) {
    console.log(`[ProfilePage.setPhone] Ввод телефона: "${phone}"`);
    
    // Импортируем LoginPage для использования scrollBySteps
    const LoginPage = (await import('./LoginPage.js')).default;
    
    // Прокручиваем вверх один раз, чтобы поле телефона стало видимым
    await LoginPage.scrollBySteps('up', 1);
    await browser.pause(500);
    
    await this.typeDigits(this.phoneInput, phone);
  }

  // === МЕТОД: СОХРАНЕНИЕ ПРОФИЛЯ ===
  async tapSaveButton() {
    await this.click(this.saveButton);
  }

  // === МЕТОД: ЗАПОЛНЕНИЕ ВСЕГО ПРОФИЛЯ ===
  async fillProfile(profileData) {
    console.log(`[ProfilePage.fillProfile] Заполнение профиля:`, profileData);
    
    await this.setLastName(profileData.lastName);
    await this.setFirstName(profileData.firstName);
    await this.setMiddleName(profileData.middleName);
    await this.setBirthDate(profileData.birthYear);
    await this.setPhone(profileData.phone);
    
    console.log('[ProfilePage.fillProfile] ✅ Профиль заполнен');
  }

  // === МЕТОД: НАЧАТЬ ЗАНОВО (СБРОС АККАУНТА) ===
  async tapStartOverButton() {
    console.log('[ProfilePage.tapStartOverButton] Нажатие кнопки "Начать заново"');
    await this.click(this.startOverButton);
  }

  // === МЕТОД: ПОДТВЕРЖДЕНИЕ ДИАЛОГА ===
  async tapConfirmDialogButton() {
    console.log('[ProfilePage.tapConfirmDialogButton] Подтверждение диалога');
    await this.click(this.confirmDialogButton);
  }
}

// Добавляем селекторы как геттеры в прототип (как в LoginPage)
for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(ProfilePage.prototype, name, {
    get() {
      return selector; // Возвращаем строку селектора, а не $(selector)
    },
  });
}

export default new ProfilePage();
