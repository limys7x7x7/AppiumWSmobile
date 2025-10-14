import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {};

class PortfolioPage extends BasePage {
  assetCardByName(name) {
    return $(`//android.view.ViewGroup[contains(@content-desc, "${name}")]`);
  }
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(PortfolioPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new PortfolioPage();
