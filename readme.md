# Appium JS Tests - Mobile Automation

Автоматизированное тестирование мобильного приложения White Swan с использованием Appium + WebdriverIO.

## 📋 Возможности

- ✅ Автоматизация Android приложения через Appium
- ✅ Генерация Allure отчётов
- ✅ CI/CD интеграция с GitLab
- ✅ Telegram уведомления о результатах
- ✅ Docker контейнеризация
- ✅ Публикация отчётов через GitLab Pages

## 🚀 Быстрый старт (локально)

### Требования

- Node.js 20+
- Android SDK (для эмулятора)
- Appium 3.x
- Java 17+ (для Allure)

### Установка

```bash
# Клонирование репозитория
git clone <your-repo-url>
cd appium-js-tests

# Установка зависимостей
npm install

# Установка драйвера Appium
npm run appium:driver:install
```

### Запуск тестов

```bash
# Локальный запуск с открытием отчёта
npm run test:local

# Только запуск тестов
npm test

# Генерация отчёта
npm run allure:generate

# Открытие отчёта
npm run allure:open
```

## 🐳 Docker

### Сборка образа

```bash
docker build -t appium-mobile-test:latest .
```

### Запуск в контейнере

```bash
docker run -it --privileged \
  -v $(pwd):/app \
  -e ANDROID_HOME=/app/.android \
  appium-mobile-test:latest \
  bash
```

## 🔧 CI/CD Setup

### 1. Настройка GitLab CI/CD

Проект использует многоступенчатый пайплайн:

```
stages:
  - manual_build   # Сборка Docker образа (вручную)
  - test           # Запуск тестов
  - report         # Отправка Telegram уведомлений
  - deploy         # Публикация Allure отчёта
```

### 2. Необходимые переменные в GitLab

Перейдите в **Settings → CI/CD → Variables** и добавьте:

| Переменная | Описание | Пример |
|------------|----------|--------|
| `CI_REGISTRY_IMAGE` | Путь к Docker образу | `registry.gitlab.com/your-group/appium-tests` |
| `CI_REGISTRY_USER` | GitLab Registry username | `gitlab-ci-token` (авто) |
| `CI_REGISTRY_PASSWORD` | GitLab Registry password | `$CI_JOB_TOKEN` (авто) |
| `TELEGRAM_BOT_TOKEN` | Токен Telegram бота | `123456789:ABCdefGHIjklMNOpqrsTUVwxyz` |
| `TELEGRAM_CHAT_ID` | ID чата для уведомлений | `-1001234567890` |
| `GITLAB_TOKEN` | Personal Access Token | `glpat-xxxxxxxxxxxx` |

### 3. Создание Telegram бота

```bash
# 1. Найдите @BotFather в Telegram
# 2. Отправьте /newbot и следуйте инструкциям
# 3. Сохраните токен, который даст BotFather
# 4. Добавьте бота в группу
# 5. Получите chat_id: https://api.telegram.org/bot<TOKEN>/getUpdates
```

### 4. Создание репозитория для Allure отчётов

```bash
# 1. Создайте новый пустой репозиторий в GitLab
# Например: your-group/alluremobile

# 2. Включите GitLab Pages:
# Settings → Pages → Everyone (или Access Control)

# 3. Обновите URL в .gitlab-ci.yml (job: allure):
ALLURE_REPO_URL="https://oauth2:${GITLAB_TOKEN}@gitlab.your-domain.com/your-group/alluremobile.git"
```

### 5. Настройка раннера с тегом `android`

Убедитесь, что у вас есть GitLab Runner с:
- Тегом `android`
- Docker executor или Shell executor
- Доступом к `/dev/kvm` (для эмулятора)

```bash
# Проверка KVM на раннере
kvm-ok
ls -l /dev/kvm
```

### 6. Первый запуск

```bash
# 1. Загрузите APK в Package Registry (один раз)
# Запустите вручную job "store_apk_internal" на ветке main

# 2. Соберите Docker образ (один раз или при изменениях)
# Запустите вручную job "build-image" на ветке main

# 3. Запустите тесты
# Вручную через GitLab UI или по расписанию/триггеру
```

## 📊 Структура проекта

```
appium-js-tests/
├── .gitlab-ci.yml              # CI/CD конфигурация
├── Dockerfile                  # Docker образ с Appium + Android SDK
├── send-telegram-notification.sh # Скрипт для Telegram уведомлений
├── wdio.conf.js               # Конфигурация WebdriverIO
├── package.json               # Зависимости и скрипты
├── src/
│   ├── Pages/                 # Page Objects
│   ├── helpers/               # Вспомогательные утилиты
│   ├── utils/                 # Общие утилиты
│   └── apps/                  # APK файл приложения
└── tests/
    └── first-test.js          # Тестовые сценарии
```

## 📱 Отчёты

### Локально

После запуска `npm run test:local` отчёт автоматически откроется в браузере.

### CI/CD

Отчёты публикуются в двух местах:

1. **Артефакты пайплайна** (5 дней)
   - `Pipeline → Jobs → appium-tests → Browse → allure-report-*`

2. **GitLab Pages** (постоянно)
   - `http://alluremobile.your-domain.com/reports/pipeline-<ID>/`

### Telegram уведомления

После каждого запуска тестов в Telegram приходит сообщение с:
- ✅ Статус выполнения
- 📊 Статистика тестов
- 📈 Процент успешности
- 🔗 Ссылка на отчёт
- 🔗 Ссылка на пайплайн

## 🔄 Workflow

### Ручной запуск

```bash
# В GitLab UI:
CI/CD → Pipelines → Run Pipeline
# Выберите ветку main
```

### По расписанию

```bash
# В GitLab UI:
CI/CD → Schedules → New schedule
# Например: каждый день в 03:00
# Cron: 0 3 * * *
```

### По триггеру (webhook)

```bash
# Создайте Pipeline trigger token:
Settings → CI/CD → Pipeline triggers

# Используйте curl для запуска:
curl -X POST \
  --form token=<TOKEN> \
  --form ref=main \
  https://gitlab.your-domain.com/api/v4/projects/<PROJECT_ID>/trigger/pipeline
```

## 🐛 Troubleshooting

### Эмулятор не запускается

```bash
# Проверьте KVM
kvm-ok
ls -l /dev/kvm

# Должно быть: /dev/kvm с правами 666 или группой kvm
```

### Тесты не находят элементы

```bash
# Включите debug режим в wdio.conf.js
logLevel: 'debug'

# Проверьте UI Hierarchy
adb shell uiautomator dump /sdcard/ui.xml
adb pull /sdcard/ui.xml
```

### Allure отчёт не генерируется

```bash
# Проверьте Java
java -version

# Проверьте Allure
allure --version

# Переустановите
npm install -g allure-commandline@2.27.0
```

## 📝 License

MIT

## 👥 Authors

- Your Team
