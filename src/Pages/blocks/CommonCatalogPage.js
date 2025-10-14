import BasePage from '../BasePage.js';
import { $ } from '@wdio/globals';

const selectors = {
  mainAccountItem: '//android.view.ViewGroup[contains(@content-desc, "Основной")]',
};

class CommonCatalogPage extends BasePage {
  async tapMainAccountItem() {
    await this.click(this.mainAccountItem);
  }
}

for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(CommonCatalogPage.prototype, name, {
    get() {
      return $(selector);
    },
  });
}

export default new CommonCatalogPage();
