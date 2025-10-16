# Docker Image Build Instructions

## Основные проблемы и решения

### Проблема: "Cannot find module '@wdio/allure-reporter'"

**Причина:** Docker образ копирует проект и устанавливает зависимости во время сборки, но GitLab CI монтирует `/builds/...` поверх образа, стирая `node_modules`.

**Решение:** 
1. В Dockerfile устанавливаем только глобальные инструменты (Appium, драйвера)
2. В `.gitlab-ci.yml` в `before_script` устанавливаем зависимости проекта через `npm install`

## Пересборка образа

```bash
# Локально
docker build -t andreydocker777/whiteswan-mobile-test:latest .
docker push andreydocker777/whiteswan-mobile-test:latest

# Через GitLab CI (автоматически при коммите в main)
git add Dockerfile
git commit -m "Update Docker image"
git push origin main
```

## Структура Dockerfile

1. **Базовый образ**: Ubuntu 22.04
2. **Системные зависимости**: curl, wget, Java 17, KVM tools
3. **Android SDK**: Устанавливается в `/app/.android`
4. **Node.js**: Через NVM (версия 20)
5. **Appium**: Глобально через npm (`npm install -g appium`)
6. **Драйвер**: UiAutomator2 устанавливается глобально
7. **НЕ копируем проект и НЕ устанавливаем зависимости проекта**

## Ключевые переменные окружения в образе

- `ANDROID_HOME=/app/.android`
- `APPIUM_HOME=/app/.appium-home`
- `NVM_DIR=/root/.nvm`
- `PATH` включает Android tools и Node binaries

## GitLab CI workflow

1. **build_image** (stage 1): Собирает Docker образ при изменениях
2. **run_tests** (stage 2):
   - Использует собранный образ
   - Устанавливает проектные зависимости (`npm install`)
   - Создает и запускает эмулятор
   - Скачивает APK
   - Запускает тесты
   - Собирает артефакты

## Проверка образа

```bash
# Запустить контейнер
docker run -it --rm andreydocker777/whiteswan-mobile-test:latest bash

# Внутри контейнера
node --version  # Должен быть v20.x
npm --version
appium --version  # Должен быть 3.1.0
appium driver list --installed  # Должен показать uiautomator2
which emulator  # Должен быть /app/.android/emulator/emulator
kvm-ok  # Проверка KVM (может не работать без --device /dev/kvm)
```

## Troubleshooting

### Module not found
- Убедитесь что `npm install` выполняется в `before_script`
- Проверьте логи: `ls -la node_modules/@wdio/`

### Emulator не запускается
- Проверьте `/dev/kvm` доступность на runner
- Увеличьте таймаут в `before_script`
- Проверьте `emulator.log` в артефактах

### APK не скачивается
- Проверьте `APK_URL` в переменных
- Убедитесь что размер файла > 1KB
- Проверьте curl exit code

## Оптимизация скорости CI

1. **Кэширование AVD**: Используется `cache` в `.gitlab-ci.yml`
2. **Глобальный Appium**: Устанавливается один раз в образе
3. **Параллельные слои**: Docker layer caching
4. **npm install**: Только проектные зависимости, без optional

## Безопасность

- Docker Hub credentials в GitLab CI/CD Variables
- `DOCKERHUB_USERNAME` и `DOCKERHUB_PASSWORD`
