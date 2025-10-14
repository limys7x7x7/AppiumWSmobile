import { runStep } from './steps.js';
import { attachScreenshot } from './reportUtils.js';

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
    await fn();
    if (!inlineScreenshots || opts.forceScreenshot) {
      await attachScreenshot(label);
    }
  });
}

export default stepSS;
