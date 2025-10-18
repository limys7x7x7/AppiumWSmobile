/*
 * JS версия (миграция с TypeScript) универсальных утилит скролла для мобильных тестов.
 * Стратегия:
 * 1. Стараемся вызвать mobile: scrollGesture (nativeScrollGesture)
 * 2. Fallback: W3C pointer свайп (performActions)
 * 3. Обнаружение края через сравнение SHA1(pageSource) с доп. счётчиком стабильности
 * 4. scrollUntilVisible(selector) с таймаутом и защитой от зависания
 *
 * Отличия от исходного TS:
 * - Удалены типы / интерфейсы
 * - CommonJS export (module.exports)
 */
// Stub scroll.js: original scroll utilities removed.
async function swipe() { return false; }
async function scrollToEdge() { return; }
async function scrollUntilVisible() { return false; }
async function scrollAndTap() { return false; }
export { swipe, scrollToEdge, scrollUntilVisible, scrollAndTap };
export default { swipe, scrollToEdge, scrollUntilVisible, scrollAndTap };
