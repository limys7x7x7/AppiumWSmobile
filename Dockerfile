
# Dockerfile for Appium Android CI (локальные пути, как в рабочем before_script)
FROM ubuntu:22.04

# Install basic dependencies including Java for Allure
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    unzip \
    openjdk-17-jdk \
    openjdk-17-jre-headless \
    kmod \
    cpu-checker \
    procps \
    psmisc \
    xvfb \
    file \
    git \
    bash \
    && rm -rf /var/lib/apt/lists/*

# Set Java environment
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PATH=$JAVA_HOME/bin:$PATH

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

# Install Android API 36 (Android 16) system image and tools only (dropped 34)
RUN sdkmanager \
    "platform-tools" \
    "emulator" \
    "platforms;android-36" \
    "build-tools;34.0.0" \
    "system-images;android-36;google_apis;x86_64"

# Verify apksigner presence (provided by build-tools)
RUN ls -1 /app/.android/build-tools/*/apksigner || echo "apksigner not found"

# Add build-tools to PATH (wildcard for version installed)
ENV PATH=$PATH:$ANDROID_HOME/build-tools/34.0.0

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

## Make node, npm, npx globally available
# NOTE: Wildcards in PATH/env are not expanded at runtime, causing `which appium` to fail in CI.
# We resolve the actual installed Node directory dynamically and symlink binaries.
RUN NODE_INSTALLED_DIR=$(find /root/.nvm/versions/node -maxdepth 1 -type d -name "v${NODE_VERSION}.*" | head -n1) && \
    echo "Resolved Node install dir: $NODE_INSTALLED_DIR" && \
    ln -s "$NODE_INSTALLED_DIR/bin/node" /usr/local/bin/node && \
    ln -s "$NODE_INSTALLED_DIR/bin/npm" /usr/local/bin/npm && \
    ln -s "$NODE_INSTALLED_DIR/bin/npx" /usr/local/bin/npx

# Set Node path (простой вариант: используем /usr/local/bin, где уже есть симлинки node/npm/npx/appium)
ENV NVM_DIR=/root/.nvm
ENV PATH=/usr/local/bin:$PATH

# Set Appium home (локальный путь)
ENV APPIUM_HOME=/app/.appium-home
RUN mkdir -p /app/.appium-home

# Pre-install global Appium (optional, for faster CI runs)
# This will be available system-wide even when project is mounted
RUN npm install -g appium@3.1.0 && \
    NODE_INSTALLED_DIR=$(find /root/.nvm/versions/node -maxdepth 1 -type d -name "v${NODE_VERSION}.*" | head -n1) && \
    ln -s "$NODE_INSTALLED_DIR/bin/appium" /usr/local/bin/appium || echo "Appium global symlink failed"

# (PATH уже установлен выше через NODE_RESOLVED_DIR; удаляем wildcard, чтобы не путать диагностику)

# Install UiAutomator2 driver using npx
RUN npx appium driver install uiautomator2@5.0.5

# Install allure-commandline globally for report generation
RUN npm install -g allure-commandline@2.27.0 --omit=dev && \
    NODE_INSTALLED_DIR=$(find /root/.nvm/versions/node -maxdepth 1 -type d -name "v${NODE_VERSION}.*" | head -n1) && \
    ln -s "$NODE_INSTALLED_DIR/bin/allure" /usr/local/bin/allure || echo "Allure symlink failed"

# Install Playwright dependencies for Chromium browser
RUN apt-get update && apt-get install -y \
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libdbus-1-3 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libpango-1.0-0 \
    libcairo2 \
    libasound2 \
    libatspi2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Pre-install Playwright and browsers globally
RUN npm install -g playwright@1.48.2 && \
    NODE_INSTALLED_DIR=$(find /root/.nvm/versions/node -maxdepth 1 -type d -name "v${NODE_VERSION}.*" | head -n1) && \
    ln -s "$NODE_INSTALLED_DIR/bin/playwright" /usr/local/bin/playwright || echo "Playwright symlink failed" && \
    npx playwright install chromium --with-deps

# Verification step - check Java, Allure and Playwright are available
RUN java -version && allure --version && playwright --version

# Default command (will be overridden in CI)
CMD ["echo", "Docker image ready"]