import { browser } from '@wdio/globals';
import AllureDefault from '@wdio/allure-reporter';
const allure = AllureDefault?.default || AllureDefault;

export async function attachScreenshot(name) {
  const screenshot = await browser.takeScreenshot();
  const buf = Buffer.from(screenshot, 'base64');
  if (allure && allure.addAttachment) allure.addAttachment(name, buf, 'image/png');
  else console.warn('[reportUtils] allure reporter не доступен для addAttachment');
}
export default attachScreenshot;
