import BasePage from '../BasePage.js';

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
    await browser.pause(300);
    
    // Шаг 2: Вводим текст в EditText
    const inputElement = await this.waitForElement(this.messageInput);
    await inputElement.setValue(message);
    await browser.pause(300);
    
    console.log(`[ChatPage.setChatMessage] ✅ Сообщение введено успешно`);
  }

  // === МЕТОД: ОТПРАВКА СООБЩЕНИЯ ===
  async tapSendMessageButton() {
    await this.click(this.sendMessageButton);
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
