# Dockerfile for Appium Android CI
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

# Set JAVA_HOME
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PATH=$JAVA_HOME/bin:$PATH

# Install Android SDK
RUN mkdir -p /opt/android-sdk/cmdline-tools && \
    wget -q https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -O /tmp/cmdline.zip && \
    unzip -q /tmp/cmdline.zip -d /tmp/ && \
    mv /tmp/cmdline-tools /opt/android-sdk/cmdline-tools/latest && \
    rm /tmp/cmdline.zip

ENV ANDROID_HOME=/opt/android-sdk
ENV PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools

# Accept SDK licenses
RUN yes | sdkmanager --licenses > /dev/null 2>&1 || true

# Install Android API 31 system image and tools
RUN sdkmanager "system-images;android-31;google_apis;x86_64" "platform-tools" "emulator"

# Set emulator path
ENV PATH=$PATH:$ANDROID_HOME/emulator

# Install Node.js
RUN curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash && \
    export NVM_DIR="$HOME/.nvm" && \
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" && \
    nvm install 20 && \
    nvm use 20 && \
    nvm alias default 20

# Make node, npm, npx globally available
RUN ln -s /root/.nvm/versions/node/v20.*/bin/node /usr/local/bin/node && \
    ln -s /root/.nvm/versions/node/v20.*/bin/npm /usr/local/bin/npm && \
    ln -s /root/.nvm/versions/node/v20.*/bin/npx /usr/local/bin/npx

# Set Node path
ENV NVM_DIR=/root/.nvm
ENV PATH=$NVM_DIR/versions/node/v20.*/bin:$PATH

# Set working directory
WORKDIR /app


# Копировать весь проект сразу
COPY . .



# Установить все зависимости, включая devDependencies, и повторить шаги из рабочего CI
RUN export NVM_DIR="$HOME/.nvm" && [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" && \
    npm install --include=dev && \
    npm install typescript --save-dev && \
    npm install appium-uiautomator2-driver@5.0.5 --save-dev && \
    npx appium driver install uiautomator2 || true && \
    npm audit fix || true


# Set Appium home
ENV APPIUM_HOME=/app/.appium-home
RUN mkdir -p $APPIUM_HOME

# Install Appium driver
RUN export NVM_DIR="$HOME/.nvm" && [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" && npx appium driver install uiautomator2 || true


# Добавить node_modules/.bin в PATH для npm-скриптов
ENV NODE_PATH=/app/node_modules
ENV PATH=/app/node_modules/.bin:$PATH

# Default command (will be overridden in CI)
CMD ["echo", "Docker image ready"]