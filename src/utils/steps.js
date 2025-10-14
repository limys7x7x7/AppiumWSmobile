import AllureDefault from '@wdio/allure-reporter';
import { browser } from '@wdio/globals';
// поддержка default/named
const allure = AllureDefault?.default || AllureDefault;

const inlineScreenshots = process.env.INLINE_STEP_SCREENSHOTS !== 'false';

export async function runStep(label, fn, opts = {}) {
  const name = opts.name || label;
  let started = false;
  try {
    allure.startStep && allure.startStep(name);
    started = true;
  } catch (e) {
    console.warn('[runStep] startStep failed:', e && e.message);
  }
  try {
    const result = await fn();
    if (inlineScreenshots && opts.screenshot !== false) {
      try {
        const png = await browser.takeScreenshot();
        allure.addAttachment &&
          allure.addAttachment(`📸 ${name}`, Buffer.from(png, 'base64'), 'image/png');
      } catch (e) {
        console.warn('[runStep] screenshot failed', e && e.message);
      }
    }
    if (started) {
      try {
        allure.endStep && allure.endStep('passed');
      } catch (e) {
        console.warn('[runStep] endStep(passed) failed:', e && e.message);
      }
    }
    return result;
  } catch (e) {
    if (inlineScreenshots) {
      try {
        const png = await browser.takeScreenshot();
        allure.addAttachment &&
          allure.addAttachment(`📸 FAILED ${name}`, Buffer.from(png, 'base64'), 'image/png');
      } catch {}
    }
    if (started) {
      try {
        allure.endStep && allure.endStep('failed');
      } catch (ee) {
        console.warn('[runStep] endStep(failed) failed:', ee && ee.message);
      }
    }
    throw e;
  }
}

export default runStep;
