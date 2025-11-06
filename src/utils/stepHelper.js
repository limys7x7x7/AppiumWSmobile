import { runStep } from './steps.js';
import { attachScreenshot } from './reportUtils.js';
import PageLoadTimer from './pageLoadTimer.js';

let stepCounter = 0;
export function resetStepCounter() {
  stepCounter = 0;
}

const inlineScreenshots = process.env.INLINE_STEP_SCREENSHOTS !== 'false';
const numberingEnabled = process.env.STEP_NUMBERING === 'true';

export async function stepSS(label, fn, opts = {}) {
  if (numberingEnabled) stepCounter += 1;
  const numberPrefix = numberingEnabled && !opts.noNumber ? `${stepCounter}. ` : '';
  const finalLabel = opts.customLabel ?? `${numberPrefix}${label}`;
  
  await runStep(finalLabel, async () => {
    // Измеряем время выполнения действия если включено
    if (opts.measurePageLoad) {
      const timer = new PageLoadTimer();
      const { duration } = await timer.measure(label, fn);
      
      // Добавляем метрику в Allure
      const timingLabel = opts.pageLoadLabel || `Время загрузки: ${label}`;
      PageLoadTimer.attachToAllure(timingLabel, duration, finalLabel);
    } else {
      await fn();
    }
    
    // Скриншот (как обычно)
    if (!inlineScreenshots || opts.forceScreenshot) {
      await attachScreenshot(label);
    }
  });
}

export default stepSS;
