import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {
  okButton: '//android.widget.Button[@resource-id="android:id/button1"]',
  datePickerYearHeader:
    '//android.widget.TextView[@resource-id="android:id/date_picker_header_year"]',
  previousMonthButton: 'android=new UiSelector().resourceId("android:id/prev")', // Более надёжный селектор через resource-id
};

class DatePickerPage extends BasePage {
  getDynamicDateButton(dateString) {
    return $(`~${dateString}`);
  }
  calendarDayButton(day) {
    return $(
      `//android.view.View[@resource-id="android:id/month_view"]//android.view.View[@text="${day}" and @clickable="true"]`,
    );
  }
  getNextDayNumber() {
    const today = new Date().getDate();
    const lastDay = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    return String(today === lastDay ? 1 : today + 1);
  }
  getTargetYear() {
    return new Date().getFullYear() + 3;
  }
  getNextYear() {
    return new Date().getFullYear() + 1;
  }
  getCurrentDay() {
    return String(new Date().getDate());
  }
  yearOption(year) {
    return $(`//android.widget.TextView[@resource-id="android:id/text1" and @text="${year}"]`);
  }
  async selectCurrentDate() {
    const t = new Date();
    const d = String(t.getDate()).padStart(2, '0');
    const m = String(t.getMonth() + 1).padStart(2, '0');
    const y = t.getFullYear();
    const formatted = `${d}.${m}.${y}`;
    await this.click(this.getDynamicDateButton(formatted));
  }
  /**
   * Нажать кнопку "Предыдущий месяц" заданное количество раз
   * @param {number} count - Количество месяцев назад (по умолчанию 3)
   */
  async tapPreviousMonth(count = 3) {
    for (let i = 0; i < count; i++) {
      await this.click(this.previousMonthButton);
      await browser.pause(1000);  // Оригинальная пауза - НЕ ОПТИМИЗИРОВАТЬ! Календарю нужно время для анимации
    }
  }
  
  /**
   * @deprecated Используйте tapPreviousMonth(3) вместо этого
   */
  async tapPreviousMonthThreeTimes() {
    await this.tapPreviousMonth(3);
  }
  async selectDayInCalendar() {
    await this.click(this.calendarDayButton(this.getNextDayNumber()));
  }
  async clickOkButton() {
    await this.click(this.okButton);
  }
  async clickDatePickerYearHeader() {
    console.log('[DatePickerPage] Клик по заголовку года...');

    let isYearListOpened = false;
    const maxRetries = 5;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`[DatePickerPage] Попытка ${attempt}/${maxRetries}: Клик по элементу года...`);

      try {
        // Получаем СВЕЖИЙ элемент на каждой итерации
        const yearHeader = this.datePickerYearHeader;

        // Используем BasePage.click() с самого начала - он делает все проверки
        await this.click(yearHeader);
        console.log(`[DatePickerPage] ✅ Клик ${attempt} выполнен через BasePage.click()`);

        // Даем время на открытие списка
        await browser.pause(1500);

        // Проверяем открылся ли список годов по самому ListView
        const yearListView = await $('//android.widget.ListView[@resource-id="android:id/date_picker_year_picker"]');
        isYearListOpened = await yearListView.isDisplayed().catch(() => false);

        console.log(`[DatePickerPage] Проверка после попытки ${attempt}: список годов открыт = ${isYearListOpened}`);

        if (isYearListOpened) {
          console.log(`[DatePickerPage] ✅ Список годов успешно открылся на попытке ${attempt}`);
          break;
        } else {
          console.log(`[DatePickerPage] ⚠️ Список годов НЕ открылся, повторяем клик...`);
        }
      } catch (error) {
        console.log(`[DatePickerPage] ❌ Ошибка на попытке ${attempt}: ${error.message}`);
      }
    }

    if (!isYearListOpened) {
      throw new Error('[DatePickerPage] ❌ КРИТИЧНО: Список годов НЕ открылся после всех попыток!');
    }

    console.log('[DatePickerPage] ✅ Список годов открыт, готово к выбору года');
  }
  async selectYearOffset(offset) {
    const targetYear = new Date().getFullYear() + offset;
    await this.click(this.yearOption(targetYear));
  }
  async selectYearPlusThree() {
    await this.selectYearOffset(3);
  }
  async selectNextYear() {
    await this.selectYearOffset(1);
  }
  async selectCurrentDay() {
    await this.click(this.calendarDayButton(this.getCurrentDay()));
  }
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(DatePickerPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new DatePickerPage();
