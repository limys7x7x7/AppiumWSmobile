import AllureDefault from '@wdio/allure-reporter';
import { browser } from '@wdio/globals';
import sharp from 'sharp';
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
        const buf = Buffer.from(png, 'base64');
        
        // Сжимаем скриншот для удобного просмотра в Allure
        const compressed = await sharp(buf)
          .resize(480, null, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 75 })
          .toBuffer();
        
        allure.addAttachment &&
          allure.addAttachment(`📸 ${name}`, compressed, 'image/jpeg');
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
        const buf = Buffer.from(png, 'base64');
        
        // Сжимаем скриншот для удобного просмотра в Allure
        const compressed = await sharp(buf)
          .resize(480, null, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 75 })
          .toBuffer();
        
        allure.addAttachment &&
          allure.addAttachment(`📸 FAILED ${name}`, compressed, 'image/jpeg');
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
