// Centralized helpers for dealing with Android activities
// Normalize and validate activity names, and decide whether current activity is acceptable

export function normalizeActivity(appPackage, raw) {
  if (!raw) return `${appPackage}.MainActivity`;
  if (raw.startsWith('.')) return `${appPackage}${raw}`; // .MainActivity => com.pkg.MainActivity
  if (!raw.includes('.')) return `${appPackage}.${raw}`; // MainActivity => com.pkg.MainActivity
  return raw; // already fully qualified
}

export function activitySimpleName(activity) {
  if (!activity) return '';
  // Can be ".MainActivity" or full "com.pkg.MainActivity"
  if (activity.startsWith('.')) return activity.slice(1);
  const parts = activity.split('.');
  return parts[parts.length - 1];
}

export function isExpectedActivity(currentActivity, currentPackage, appPackage, acceptableSet) {
  if (!currentActivity || !currentPackage) return false;
  if (currentPackage !== appPackage) return false;
  const simple = activitySimpleName(currentActivity);
  return acceptableSet.has(simple);
}

export function parseAcceptableActivities(envValue) {
  const base =
    envValue ||
    process.env.APP_ACCEPTABLE_ACTIVITIES ||
    'MainActivity,SplashActivity,OnboardingActivity';
  return new Set(
    base
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
  );
}
