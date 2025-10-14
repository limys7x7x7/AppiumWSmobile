import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {};

class GoalsPage extends BasePage {}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(GoalsPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new GoalsPage();
