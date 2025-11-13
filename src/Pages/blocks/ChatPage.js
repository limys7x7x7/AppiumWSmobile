import BasePage from '../BasePage.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// ESM эмуляция __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const selectors = {
  // Контейнер поля ввода сообщения
  messageInputContainer: 'android=new UiSelector().resourceId("container-message-input")',
  // Поле ввода сообщения (EditText внутри контейнера)
  messageInput: 'android=new UiSelector().resourceId("message-input")',
  // Кнопка отправки сообщения
  sendMessageButton: 'android=new UiSelector().resourceId("send-button")',
  // Кнопка прикрепления файла
  attachButton: 'android=new UiSelector().resourceId("attach-button")',
};

class ChatPage extends BasePage {
  
  // === МЕТОД: ВВОД СООБЩЕНИЯ В ЧАТ ===
  // Сначала клик по контейнеру, затем ввод в EditText
  async setChatMessage(message) {
    console.log(`[ChatPage.setChatMessage] Ввод сообщения: "${message}"`);
    
    // Шаг 1: Кликаем по контейнеру для активации поля
    await this.click(this.messageInputContainer);
    await browser.pause(1000); // Ждем открытия клавиатуры
    
    // Шаг 2: Скрываем клавиатуру перед вводом (на реальных устройствах)
    await this.hideKeyboard();
    
    // Шаг 3: Находим элемент и вводим текст программно (клавиатура не нужна)
    const inputElement = await $(this.messageInput);
    await inputElement.setValue(message);
    await browser.pause(300);
    
    console.log(`[ChatPage.setChatMessage] ✅ Сообщение введено успешно`);
  }

  // === МЕТОД: ОТПРАВКА СООБЩЕНИЯ ===
  async tapSendMessageButton() {
    await this.click(this.sendMessageButton);
  }

  // === МЕТОД: КЛИК ПО КНОПКЕ ПРИКРЕПЛЕНИЯ ФАЙЛА ===
  async tapAttachButton() {
    await this.click(this.attachButton);
  }

  // === МЕТОД: ВЫБОР "Photos" В ДИАЛОГЕ ВЫБОРА ТИПА ФАЙЛА ===
  async selectPhotosTab() {
    console.log('[ChatPage.selectPhotosTab] Выбираем вкладку Photos');
    const photosTab = $('android=new UiSelector().text("Photos")');
    await photosTab.waitForDisplayed({ timeout: 5000 });
    await photosTab.click();
    await browser.pause(1000);
    console.log('[ChatPage.selectPhotosTab] ✅ Вкладка Photos выбрана');
  }

  // === МЕТОД: НАЖАТЬ "Dismiss" (ЗАКРЫТЬ ИНФОРМАЦИОННОЕ СООБЩЕНИЕ) ===
  async dismissPermissionInfo() {
    console.log('[ChatPage.dismissPermissionInfo] Нажимаем кнопку Dismiss');
    try {
      const dismissButton = $('android=new UiSelector().text("Dismiss")');
      const isDisplayed = await dismissButton.waitForDisplayed({ timeout: 3000 }).catch(() => false);
      
      if (isDisplayed) {
        await dismissButton.click();
        await browser.pause(500);
        console.log('[ChatPage.dismissPermissionInfo] ✅ Кнопка Dismiss нажата');
      } else {
        console.log('[ChatPage.dismissPermissionInfo] Кнопка Dismiss не найдена, пропускаем');
      }
    } catch (error) {
      console.log('[ChatPage.dismissPermissionInfo] Информационное сообщение не обнаружено');
    }
  }

  // === МЕТОД: ЗАГРУЗКА ИЗОБРАЖЕНИЯ НА УСТРОЙСТВО ===
  async uploadImageToDevice() {
    console.log('[ChatPage.uploadImageToDevice] Загружаем изображение на устройство');
    const imagePath = path.join(__dirname, '..', '..', '..', 'src', 'jpg', '1.jpg');
    const imageData = fs.readFileSync(imagePath, 'base64');
    
    // Загружаем файл на устройство в папку Pictures
    await driver.pushFile('/sdcard/Pictures/chat_image.jpg', imageData);
    console.log('[ChatPage.uploadImageToDevice] ✅ Изображение загружено на устройство');
  }

  // === МЕТОД: ВЫБОР ПЕРВОГО ИЗОБРАЖЕНИЯ ===
  async selectFirstImage() {
    console.log('[ChatPage.selectFirstImage] Выбираем первое изображение');
    
    // Ждем загрузки галереи
    await browser.pause(1500);
    
    // Находим первое изображение - оно будет с content-desc "Photo taken"
    const firstImage = $('//android.view.View[contains(@content-desc, "Photo taken")]');
    await firstImage.waitForDisplayed({ timeout: 5000 });
    await firstImage.click();
    
    console.log('[ChatPage.selectFirstImage] ✅ Первое изображение выбрано, ожидаем отправки');
    
    // Ждем 7 секунд для отправки изображения
    await browser.pause(7000);
    console.log('[ChatPage.selectFirstImage] ✅ Изображение отправлено');
  }
}

// Добавляем селекторы как геттеры в прототип (как в LoginPage)
for (const [name, selector] of Object.entries(selectors)) {
  Object.defineProperty(ChatPage.prototype, name, {
    get() {
      return selector; // Возвращаем строку селектора, а не $(selector)
    },
  });
}

export default new ChatPage();
