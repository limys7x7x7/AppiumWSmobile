import { faker } from '@faker-js/faker';
import fs from 'fs';

class TestDataManager {
  static STORAGE_FILE = 'src/json-data/test-data.json';
  static BACKUP_FILE = 'src/json-data/test-data-backup.json';

  static updateOwnerPassword(newPassword) {
    const currentData = this.readData();
    if (!currentData || !currentData.owner)
      throw new Error('Нет сохраненного owner для обновления пароля');
    currentData.owner.password = newPassword;
    this.writeData(currentData);
  }

  static generateOwnerData() {
    return {
      email: faker.internet.email(),
      password: `Secure${faker.string.alphanumeric({ length: 12 })}!`,
    };
  }

  static readData() {
    try {
      if (!fs.existsSync(this.STORAGE_FILE)) return { owner: null };
      const raw = fs.readFileSync(this.STORAGE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) || {};
      return { owner: parsed.owner ?? null };
    } catch (e) {
      console.error('Ошибка чтения файла. Возвращаем null.', e);
      return null;
    }
  }

  static writeData(data) {
    try {
      const dir = this.STORAGE_FILE.substring(0, this.STORAGE_FILE.lastIndexOf('/'));
      if (dir && !fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const tempFile = `${this.STORAGE_FILE}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tempFile, this.STORAGE_FILE);
    } catch (e) {
      console.error('Ошибка записи файла:', e);
      throw e;
    }
  }

  static getTestData(type) {
    if (type !== 'owner') throw new Error('Поддерживается только тип owner');
    const data = this.readData();
    
    if (!data || !data.owner) {
      throw new Error('Данные владельца отсутствуют. Сначала вызовите generateOwnerData()');
    }
    
    return JSON.parse(JSON.stringify(data.owner));
  }

  static saveData(type, value) {
    if (type !== 'owner') throw new Error('Поддерживается только тип owner');
    const currentData = this.readData() || { owner: null };
    currentData.owner = JSON.parse(JSON.stringify(value));
    this.writeData(currentData);
  }

  static clearData(type) {
    if (type !== 'owner') throw new Error('Поддерживается только тип owner');
    const currentData = this.readData();
    if (!currentData) return;
    
    // Сохраняем бэкап только если в основном файле есть валидные данные
    // Это нужно для возможности запуска отдельных тестов после полного прогона
    if (currentData.owner && currentData.owner.email && currentData.owner.password) {
      const dir = this.STORAGE_FILE.substring(0, this.STORAGE_FILE.lastIndexOf('/'));
      if (dir && !fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      if (fs.existsSync(this.STORAGE_FILE)) {
        fs.copyFileSync(this.STORAGE_FILE, this.BACKUP_FILE);
        console.log('[TestDataManager] Создан бэкап данных владельца:', currentData.owner.email);
      }
    }
    
    currentData.owner = null;
    this.writeData(currentData);
  }
}

export { TestDataManager };
export default TestDataManager;
