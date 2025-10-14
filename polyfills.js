// Полифиллы для Node.js окружения
import { webcrypto } from 'node:crypto';

// Добавляем глобальные объекты Web API для Node.js
if (typeof globalThis.File === 'undefined') {
  globalThis.File = class File {
    constructor(bits, name, options = {}) {
      this.bits = bits;
      this.name = name;
      this.type = options.type || '';
      this.lastModified = options.lastModified || Date.now();
    }
  };
}

if (typeof globalThis.crypto === 'undefined') {
  globalThis.crypto = webcrypto;
}

// Полифилл для FormData если нужен
if (typeof globalThis.FormData === 'undefined') {
  globalThis.FormData = class FormData {
    constructor() {
      this.data = new Map();
    }
    
    append(name, value) {
      this.data.set(name, value);
    }
    
    get(name) {
      return this.data.get(name);
    }
  };
}