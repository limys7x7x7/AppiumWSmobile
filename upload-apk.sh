#!/bin/bash

# Скрипт для загрузки APK в GitLab Package Registry
# Использование: ./upload-apk.sh

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 APK Upload to GitLab Package Registry${NC}"
echo ""

# Загрузка переменных из .env файла если он существует
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
  echo -e "${GREEN}✅ Loaded variables from .env file${NC}"
fi

# Проверка наличия GITLAB_TOKEN
if [ -z "$GITLAB_TOKEN" ]; then
  echo -e "${RED}❌ ERROR: GITLAB_TOKEN environment variable is not set${NC}"
  echo "Please set your GitLab Personal Access Token:"
  echo "export GITLAB_TOKEN=your_token_here"
  exit 1
fi

# Поиск APK файла в src/apps/
APK_FILE=$(ls src/apps/*.apk 2>/dev/null | head -n 1)

if [ -z "$APK_FILE" ]; then
  echo -e "${RED}❌ ERROR: No APK file found in src/apps/${NC}"
  echo "Please place your APK file in src/apps/ directory"
  echo "Example: src/apps/build-1762424827577.apk"
  exit 1
fi

echo -e "${GREEN}✅ Found APK file: $APK_FILE${NC}"

# Извлечение имени файла и версии
APK_FILENAME=$(basename "$APK_FILE")
PACKAGE_VERSION=$(echo "$APK_FILENAME" | sed 's/build-//;s/.apk//')

echo -e "${YELLOW}📦 Package version: $PACKAGE_VERSION${NC}"

# Параметры загрузки
GITLAB_URL="https://gitlab.whiteswan.finance"
PROJECT_ID="31"
PACKAGE_NAME="whiteswan-apk"
UPLOAD_URL="$GITLAB_URL/api/v4/projects/$PROJECT_ID/packages/generic/$PACKAGE_NAME/$PACKAGE_VERSION/app.apk"

echo -e "${YELLOW}🔗 Upload URL: $UPLOAD_URL${NC}"
echo ""
echo -e "${YELLOW}📤 Uploading APK...${NC}"

# Загрузка APK
if curl --fail --header "PRIVATE-TOKEN: $GITLAB_TOKEN" \
     --upload-file "$APK_FILE" \
     "$UPLOAD_URL"; then
  echo ""
  echo -e "${GREEN}✅ APK uploaded successfully!${NC}"
  echo ""
  echo -e "${YELLOW}📝 Next step: Update .gitlab-ci.yml${NC}"
  echo "Change PACKAGE_VERSION=\"1761924328199\" to PACKAGE_VERSION=\"$PACKAGE_VERSION\""
  echo "Change APK_URL version from 1761924328199 to $PACKAGE_VERSION"
  echo ""
  
  # Автоматическое обновление .gitlab-ci.yml
  read -p "Do you want to update .gitlab-ci.yml automatically? (y/n) " -n 1 -r
  echo
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Обновляем PACKAGE_VERSION
    sed -i "s/PACKAGE_VERSION=\"[0-9]*\"/PACKAGE_VERSION=\"$PACKAGE_VERSION\"/" .gitlab-ci.yml
    # Обновляем APK_URL (ищем паттерн в любом формате)
    sed -i "s|whiteswan-apk/[0-9]\+/app\.apk|whiteswan-apk/$PACKAGE_VERSION/app.apk|g" .gitlab-ci.yml
    echo -e "${GREEN}✅ .gitlab-ci.yml updated (PACKAGE_VERSION and APK_URL)${NC}"
    echo ""
    echo "Now commit and push the changes:"
    echo "git add .gitlab-ci.yml"
    echo "git commit -m \"ci: update APK version to $PACKAGE_VERSION\""
    echo "git push origin main"
  fi
else
  echo ""
  echo -e "${RED}❌ Upload failed${NC}"
  exit 1
fi
