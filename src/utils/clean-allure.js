// ESM версия clean-allure
import fs from 'fs';
import path from 'path';
import { rimraf } from 'rimraf';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const ALLURE_RESULTS = path.join(ROOT, 'allure-results');
const MINUS_P_DIR = path.join(ROOT, '-p');

function removeIfExists(dirPath, label) {
  if (fs.existsSync(dirPath)) {
    rimraf.sync(dirPath);
    console.log(`🗑️  Удалена папка: ${label}`);
  }
}

function ensureDir(dirPath, label) {
  fs.mkdirSync(dirPath, { recursive: true });
  console.log(`✅ Создана папка: ${label}`);
}

export function cleanAllure() {
  removeIfExists(ALLURE_RESULTS, 'allure-results');
  removeIfExists(MINUS_P_DIR, '-p');
  ensureDir(ALLURE_RESULTS, 'allure-results');
  if (process.env.CI) {
    console.log('ℹ️  Режим CI: только Node.js, без mkdir -p (поведение эквивалентно)');
  }
}
// запуск как скрипт: node src/utils/clean-allure.js
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    cleanAllure();
  } catch (err) {
    console.error('❌ Ошибка очистки Allure директорий', err);
    process.exit(1);
  }
}
