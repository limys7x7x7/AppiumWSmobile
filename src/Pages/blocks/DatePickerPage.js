import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {
  okButton: '//android.widget.Button[@resource-id="android:id/button1"]',
  datePickerYearHeader:
    '//android.widget.TextView[@resource-id="android:id/date_picker_header_year"]',
  previousMonthButton: '~Previous month',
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
  async tapPreviousMonthThreeTimes() {
    for (let i = 0; i < 3; i++) {
      await this.click(this.previousMonthButton);
      await browser.pause(1000);
    }
  }
  async selectDayInCalendar() {
    await this.click(this.calendarDayButton(this.getNextDayNumber()));
  }
  async clickOkButton() {
    await this.click(this.okButton);
  }
  async clickDatePickerYearHeader() {
    await this.click(this.datePickerYearHeader);
  }
  async selectYearPlusThree() {
    await this.click(this.yearOption(this.getTargetYear()));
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
