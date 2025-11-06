import { browser } from '@wdio/globals';
import AllureDefault from '@wdio/allure-reporter';
import sharp from 'sharp';

const allure = AllureDefault?.default || AllureDefault;

export async function attachScreenshot(name) {
  console.log(`[reportUtils] ===== НАЧАЛО attachScreenshot: ${name} =====`);
  try {
    // Проверяем что сессия активна перед попыткой скриншота
    const sessionId = await browser.getSessionId();
    if (!sessionId) {
      console.warn('[reportUtils] Сессия не активна, скриншот пропущен');
      return;
    }
    
    console.log('[reportUtils] Делаем скриншот...');
    const screenshot = await browser.takeScreenshot();
    const buf = Buffer.from(screenshot, 'base64');
    console.log(`[reportUtils] Оригинальный размер скриншота: ${(buf.length / 1024).toFixed(0)}KB`);
    
    console.log('[reportUtils] Сжимаем через sharp...');
    // Сжимаем скриншот в 3 раза (уменьшаем разрешение для удобного просмотра)
    const compressed = await sharp(buf)
      .resize(480, null, { // Ширина 480px - оптимальный размер для отчетов
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 75 }) // Качество 75% - баланс размера и четкости
      .toBuffer();
    
    console.log(`[reportUtils] Сжатый размер: ${(compressed.length / 1024).toFixed(0)}KB (в ${(buf.length / compressed.length).toFixed(1)}x меньше)`);
    
    console.log('[reportUtils] Добавляем в Allure...');
    if (allure && allure.addAttachment) {
      allure.addAttachment(name, compressed, 'image/jpeg');
      console.log('[reportUtils] Скриншот успешно добавлен в Allure');
    } else {
      console.warn('[reportUtils] allure reporter не доступен для addAttachment');
    }
  } catch (err) {
    // Если сессия завершена или ошибка - просто логируем и продолжаем
    if (err.message && (err.message.includes('session') || err.message.includes('terminated'))) {
      console.warn(`[reportUtils] Невозможно сделать скриншот "${name}" - сессия завершена`);
    } else {
      console.warn(`[reportUtils] Ошибка при создании скриншота "${name}":`, err.message);
      console.warn(`[reportUtils] Stack:`, err.stack);
    }
  }
  console.log(`[reportUtils] ===== КОНЕЦ attachScreenshot: ${name} =====`);
}
export default attachScreenshot;
