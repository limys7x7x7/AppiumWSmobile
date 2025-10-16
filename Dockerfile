
# Dockerfile for Appium Android CI (локальные пути, как в рабочем before_script)
FROM ubuntu:22.04

# Install basic dependencies
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    unzip \
    openjdk-17-jdk \
    kmod \
    cpu-checker \
    procps \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Install Android SDK to локальный путь
RUN mkdir -p /app/.android/cmdline-tools && \
    wget -q https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -O /tmp/cmdline.zip && \
    unzip -q /tmp/cmdline.zip -d /tmp/ && \
    mv /tmp/cmdline-tools /app/.android/cmdline-tools/latest && \
    rm /tmp/cmdline.zip

ENV ANDROID_HOME=/app/.android
ENV PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator

# Accept SDK licenses
RUN yes | sdkmanager --licenses > /dev/null 2>&1 || true

# Install Android API 31 system image and tools
RUN sdkmanager "system-images;android-31;google_apis;x86_64" "platform-tools" "emulator"

# Check emulator binary
RUN ls -l /app/.android/emulator/emulator || echo "Emulator binary not found!"

# Install Node.js (через переменную NODE_VERSION)
ARG NODE_VERSION=20
RUN curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash && \
    export NVM_DIR="$HOME/.nvm" && \
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" && \
    nvm install $NODE_VERSION && \
    nvm use $NODE_VERSION && \
    nvm alias default $NODE_VERSION

# Make node, npm, npx globally available
RUN ln -s /root/.nvm/versions/node/v$NODE_VERSION.*/bin/node /usr/local/bin/node && \
    ln -s /root/.nvm/versions/node/v$NODE_VERSION.*/bin/npm /usr/local/bin/npm && \
    ln -s /root/.nvm/versions/node/v$NODE_VERSION.*/bin/npx /usr/local/bin/npx

# Set Node path
ENV NVM_DIR=/root/.nvm
ENV PATH=$NVM_DIR/versions/node/v$NODE_VERSION.*/bin:$PATH

# Копировать весь проект сразу
COPY . .

# Установить все зависимости, включая devDependencies, typescript, appium-uiautomator2-driver
RUN export NVM_DIR="$HOME/.nvm" && [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" && \
    npm install --include=dev && \
    npm install typescript --save-dev && \
    npm install appium-uiautomator2-driver@5.0.5 --save-dev && \
    npm audit fix || true

# Set Appium home (локальный путь)
ENV APPIUM_HOME=/app/.appium-home
RUN mkdir -p /app/.appium-home

# Install Appium driver (локально)
RUN export NVM_DIR="$HOME/.nvm" && [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" && npx appium driver install uiautomator2 || true

# Добавить node_modules/.bin в PATH для npm-скриптов
ENV NODE_PATH=/app/node_modules
ENV PATH=/app/node_modules/.bin:$PATH

# Default command (will be overridden in CI)
CMD ["echo", "Docker image ready"]