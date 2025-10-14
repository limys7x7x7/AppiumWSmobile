// ESM версия глобальных флагов состояния между тестами
let onboardingCompleted = false;
let environmentPrepared = false;

export function isOnboardingCompleted() {
  return onboardingCompleted;
}
export function markOnboardingCompleted() {
  onboardingCompleted = true;
}
export function isEnvironmentPrepared() {
  return environmentPrepared;
}
export function markEnvironmentPrepared() {
  environmentPrepared = true;
}
export function resetAppStateFlags() {
  onboardingCompleted = false;
  environmentPrepared = false;
}
