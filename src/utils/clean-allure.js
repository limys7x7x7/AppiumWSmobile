// ESM версия clean-allure
import fs from 'fs';
import path from 'path';
import { rimraf } from 'rimraf';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const ALLURE_RESULTS = path.join(ROOT, 'allure-results');
const ALLURE_REPORT = path.join(ROOT, 'allure-report');
const MINUS_P_DIR = path.join(ROOT, '-p');

console.log('🧹 Начинаем очистку Allure директорий...');

function removeIfExists(dirPath, label) {
  if (fs.existsSync(dirPath)) {
    console.log(`🔍 Найдена папка ${label}: ${dirPath}`);
    try {
      rimraf.sync(dirPath);
      console.log(`🗑️  Удалена папка: ${label}`);
    } catch (err) {
      console.error(`❌ Ошибка удаления ${label}:`, err);
    }
  } else {
    console.log(`ℹ️  Папка ${label} отсутствует: ${dirPath}`);
  }
}

function ensureDir(dirPath, label) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✅ Создана папка: ${label}`);
  } catch (err) {
    console.error(`❌ Ошибка создания ${label}:`, err);
  }
}

export function cleanAllure() {
  console.log(`📁 Рабочая директория: ${ROOT}`);
  removeIfExists(ALLURE_RESULTS, 'allure-results');
  removeIfExists(ALLURE_REPORT, 'allure-report');
  removeIfExists(MINUS_P_DIR, '-p');
  ensureDir(ALLURE_RESULTS, 'allure-results');
  console.log('✨ Очистка завершена!');
}

// запуск как скрипт: node src/utils/clean-allure.js
cleanAllure();
