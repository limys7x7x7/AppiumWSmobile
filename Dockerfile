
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
    psmisc \
    xvfb \
    file \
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

## Make node, npm, npx globally available
# NOTE: Wildcards in PATH/env are not expanded at runtime, causing `which appium` to fail in CI.
# We resolve the actual installed Node directory dynamically and symlink binaries.
RUN NODE_INSTALLED_DIR=$(find /root/.nvm/versions/node -maxdepth 1 -type d -name "v${NODE_VERSION}.*" | head -n1) && \
    echo "Resolved Node install dir: $NODE_INSTALLED_DIR" && \
    ln -s "$NODE_INSTALLED_DIR/bin/node" /usr/local/bin/node && \
    ln -s "$NODE_INSTALLED_DIR/bin/npm" /usr/local/bin/npm && \
    ln -s "$NODE_INSTALLED_DIR/bin/npx" /usr/local/bin/npx

# Set Node path (prepend /usr/local/bin and resolved Node directory)
ENV NVM_DIR=/root/.nvm
RUN NODE_RESOLVED=$(find /root/.nvm/versions/node -maxdepth 1 -type d -name "v${NODE_VERSION}.*" | head -n1) && echo "NODE_RESOLVED=$NODE_RESOLVED" > /tmp/node_path && cat /tmp/node_path
ENV NODE_RESOLVED_DIR=$(grep NODE_RESOLVED /tmp/node_path | cut -d'=' -f2)
ENV PATH=/usr/local/bin:$NODE_RESOLVED_DIR/bin:$PATH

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

# Default command (will be overridden in CI)
CMD ["echo", "Docker image ready"]