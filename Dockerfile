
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

# Make node, npm, npx globally available
RUN ln -s /root/.nvm/versions/node/v$NODE_VERSION.*/bin/node /usr/local/bin/node && \
    ln -s /root/.nvm/versions/node/v$NODE_VERSION.*/bin/npm /usr/local/bin/npm && \
    ln -s /root/.nvm/versions/node/v$NODE_VERSION.*/bin/npx /usr/local/bin/npx

# Set Node path
ENV NVM_DIR=/root/.nvm
ENV PATH=$NVM_DIR/versions/node/v$NODE_VERSION.*/bin:$PATH

# Set Appium home (локальный путь)
ENV APPIUM_HOME=/app/.appium-home
RUN mkdir -p /app/.appium-home

# Pre-install global Appium (optional, for faster CI runs)
# This will be available system-wide even when project is mounted
RUN npm install -g appium@3.1.0

# Update PATH to include global npm binaries
ENV PATH=/root/.nvm/versions/node/v20.*/bin:$PATH

# Install UiAutomator2 driver using npx
RUN npx appium driver install uiautomator2@5.0.5

# Default command (will be overridden in CI)
CMD ["echo", "Docker image ready"]