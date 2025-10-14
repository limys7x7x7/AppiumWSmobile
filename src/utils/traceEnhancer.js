// ESM версия TraceEnhancer
import { execSync } from 'child_process';

export class TraceEnhancer {
  static getActiveDeviceId() {
    try {
      const devicesOutput = execSync('adb devices', {
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: 5000,
      }).toString();
      const lines = devicesOutput.split('\n');
      for (const line of lines) {
        if (line.includes('\tdevice')) {
          const deviceId = line.split('\t')[0].trim();
          console.log(`[TraceEnhancer] Using device: ${deviceId}`);
          return deviceId;
        }
      }
      console.warn('[TraceEnhancer] No active device found');
      return '';
    } catch (error) {
      console.warn('[TraceEnhancer] Failed to get device list:', error);
      return '';
    }
  }

  static execAdbCommand(command, timeout = 5000) {
    const deviceId = this.getActiveDeviceId();
    const deviceFlag = deviceId ? `-s ${deviceId}` : '';
    const fullCommand = `adb ${deviceFlag} ${command}`;
    console.log(`[TraceEnhancer] Executing: ${fullCommand}`);
    return execSync(fullCommand, { stdio: ['pipe', 'pipe', 'pipe'], timeout }).toString();
  }

  static extractElementInfoFromError(error) {
    const enhancedError = error;
    if (enhancedError.selector || enhancedError.method || enhancedError.elementInfo) {
      return {
        selector: enhancedError.selector,
        method: enhancedError.method,
        elementDetails: enhancedError.elementInfo,
      };
    }
    const message = error.message;
    const elementInfo = {};
    const selectorMatch = message.match(/element "([^"]+)"/);
    if (selectorMatch) elementInfo.selector = selectorMatch[1];
    const methodMatch = message.match(/method "([^"]+)"/);
    if (methodMatch) elementInfo.method = methodMatch[1];
    if (elementInfo.selector || elementInfo.method) return elementInfo;
    return undefined;
  }

  static async collectFullDebugInfo(driver, testName, error) {
    console.log('[TraceEnhancer] Собираем полную отладочную информацию...');
    const debugInfo = { timestamp: new Date().toISOString(), testName, error: error.message };
    debugInfo.elementInfo = this.extractElementInfoFromError(error);
    const promises = [
      this.getUIHierarchy(driver).catch((e) => `Ошибка получения UI: ${e.message}`),
      this.getAppContext(driver).catch((e) => ({ error: e.message })),
      this.getSystemInfo().catch((e) => ({ error: e.message })),
      this.getFilteredLogs().catch((e) => `Ошибка получения логов: ${e.message}`),
      this.getPerformanceMetrics().catch((e) => ({ error: e.message })),
    ];
    try {
      const [uiHierarchy, appContext, systemInfo, filteredLogs, performanceMetrics] =
        await Promise.all(promises);
      debugInfo.uiHierarchy = uiHierarchy;
      debugInfo.appContext = appContext;
      debugInfo.systemInfo = systemInfo;
      debugInfo.filteredLogs = filteredLogs;
      debugInfo.performanceMetrics = performanceMetrics;
    } catch (e) {
      console.warn('[TraceEnhancer] Ошибка при сборе информации:', e);
    }
    console.log('[TraceEnhancer] Сбор информации завершен');
    return debugInfo;
  }

  static async getUIHierarchy(driver) {
    try {
      return await driver.getPageSource();
    } catch (error) {
      return `Не удалось получить UI hierarchy: ${error}`;
    }
  }

  static async getAppContext(driver) {
    const context = { currentActivity: 'unknown', currentPackage: 'unknown' };
    try {
      context.currentActivity = await driver.getCurrentActivity();
      context.currentPackage = await driver.getCurrentPackage();
      try {
        const networkState = await driver.getNetworkConnection();
        context.networkConnectivity = this.parseNetworkState(networkState);
      } catch {
        context.networkConnectivity = 'unknown';
      }
    } catch (error) {
      console.warn('[TraceEnhancer] Ошибка получения контекста приложения:', error);
    }
    return context;
  }

  static async getSystemInfo() {
    const info = { deviceModel: 'unknown', androidVersion: 'unknown', memoryUsage: 'unknown' };
    try {
      try {
        const deviceInfo = this.execAdbCommand('shell getprop ro.product.model').trim();
        info.deviceModel = deviceInfo || 'unknown';
      } catch (e) {
        console.warn('[TraceEnhancer] Failed to get device model:', e);
        info.deviceModel = 'adb_error';
      }
      try {
        const androidVer = this.execAdbCommand('shell getprop ro.build.version.release').trim();
        info.androidVersion = androidVer || 'unknown';
      } catch (e) {
        console.warn('[TraceEnhancer] Failed to get Android version:', e);
        info.androidVersion = 'adb_error';
      }
      try {
        const memInfo = this.execAdbCommand('shell cat /proc/meminfo | head -3');
        info.memoryUsage = memInfo || 'unknown';
      } catch (e) {
        console.warn('[TraceEnhancer] Failed to get memory info:', e);
        info.memoryUsage = 'adb_error';
      }
      try {
        const batteryLevel = this.execAdbCommand('shell dumpsys battery | grep level');
        const match = batteryLevel.match(/level: (\d+)/);
        if (match) info.batteryLevel = parseInt(match[1]);
      } catch (e) {
        console.warn('[TraceEnhancer] Failed to get battery level:', e);
      }
    } catch (error) {
      console.warn('[TraceEnhancer] Ошибка получения системной информации:', error);
    }
    return info;
  }

  static async getFilteredLogs() {
    try {
      const appPackage = process.env.APP_PACKAGE || 'com.fin.whiteswan';
      const deviceId = this.getActiveDeviceId();
      const deviceFlag = deviceId ? `-s ${deviceId}` : '';
      console.log('[TraceEnhancer] Getting device logs...');
      const allLogs = execSync(`adb ${deviceFlag} logcat -d -t 1000`, {
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: 10000,
      }).toString();
      const lines = allLogs.split('\n');
      const filteredLines = lines.filter((line) => {
        const lowerLine = line.toLowerCase();
        return (
          lowerLine.includes(appPackage.toLowerCase()) ||
          lowerLine.includes('reactnativejs') ||
          lowerLine.includes('fatal') ||
          lowerLine.includes('androidruntime')
        );
      });
      const filteredLogs = filteredLines.join('\n');
      console.log(`[TraceEnhancer] Filtered ${filteredLines.length} relevant log lines`);
      return filteredLogs || 'Релевантные логи не найдены';
    } catch (error) {
      console.warn('[TraceEnhancer] Error getting filtered logs:', error);
      return `Ошибка получения логов: ${error}`;
    }
  }

  static async getPerformanceMetrics() {
    const metrics = { memoryMB: 0 };
    try {
      const appPackage = process.env.APP_PACKAGE || 'com.fin.whiteswan';
      try {
        const memInfo = this.execAdbCommand(`shell dumpsys meminfo ${appPackage}`, 8000);
        let match = memInfo.match(/TOTAL\s+(\d+)/);
        if (match) {
          metrics.memoryMB = Math.round(parseInt(match[1]) / 1024);
        } else {
          match = memInfo.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/m);
          if (match) metrics.memoryMB = Math.round(parseInt(match[1]) / 1024);
          else metrics.memoryMB = -1;
        }
      } catch (memError) {
        console.warn('[TraceEnhancer] Failed to get memory metrics:', memError);
        metrics.memoryMB = -1;
      }
    } catch (error) {
      console.warn('[TraceEnhancer] Ошибка получения метрик производительности:', error);
    }
    return metrics;
  }

  static parseNetworkState(networkState) {
    const states = {
      0: 'None',
      1: 'Airplane Mode',
      2: 'Wifi Only',
      4: 'Data Only',
      6: 'All Network On',
    };
    return states[networkState] || `Unknown (${networkState})`;
  }

  static formatDebugReport(debugInfo) {
    const formatValue = (value, def = 'недоступно') => {
      if (value === undefined || value === null || value === 'unknown') return def;
      if (value === 'adb_error') return 'ошибка adb';
      return value;
    };
    const batteryText = debugInfo.systemInfo?.batteryLevel
      ? `${debugInfo.systemInfo.batteryLevel}%`
      : formatValue(debugInfo.systemInfo?.batteryLevel);
    const memoryText =
      debugInfo.performanceMetrics?.memoryMB !== undefined
        ? debugInfo.performanceMetrics.memoryMB === -1
          ? 'ошибка получения'
          : `${debugInfo.performanceMetrics.memoryMB}MB`
        : 'недоступно';
    const lines = [
      '=== ОТЛАДОЧНАЯ ИНФОРМАЦИЯ ===',
      `Время: ${debugInfo.timestamp}`,
      `Тест: ${debugInfo.testName}`,
      `Ошибка: ${debugInfo.error}`,
      '',
    ];
    if (debugInfo.elementInfo) {
      lines.push('=== ИНФОРМАЦИЯ ОБ ЭЛЕМЕНТЕ ===');
      if (debugInfo.elementInfo.selector) lines.push(`Селектор: ${debugInfo.elementInfo.selector}`);
      if (debugInfo.elementInfo.method) lines.push(`Метод: ${debugInfo.elementInfo.method}`);
      if (debugInfo.elementInfo.elementDetails)
        lines.push(`Детали элемента: ${debugInfo.elementInfo.elementDetails}`);
      lines.push('');
    }
    lines.push(
      '=== КОНТЕКСТ ПРИЛОЖЕНИЯ ===',
      `Activity: ${formatValue(debugInfo.appContext?.currentActivity)}`,
      `Package: ${formatValue(debugInfo.appContext?.currentPackage)}`,
      `Сеть: ${formatValue(debugInfo.appContext?.networkConnectivity)}`,
      '',
      '=== СИСТЕМНАЯ ИНФОРМАЦИЯ ===',
      `Устройство: ${formatValue(debugInfo.systemInfo?.deviceModel)}`,
      `Android: ${formatValue(debugInfo.systemInfo?.androidVersion)}`,
      `Батарея: ${batteryText}`,
      `Память приложения: ${memoryText}`,
      '',
      '=== ПАМЯТЬ УСТРОЙСТВА ===',
      formatValue(debugInfo.systemInfo?.memoryUsage, 'Информация о памяти недоступна'),
      '',
      '=== СТАТУС СБОРА ДАННЫХ ===',
      `UI Hierarchy: ${debugInfo.uiHierarchy ? 'получена' : 'ошибка'}`,
      `Логи приложения: ${debugInfo.filteredLogs ? 'получены' : 'ошибка'}`,
      `Системная информация: ${debugInfo.systemInfo ? 'частично получена' : 'ошибка'}`,
    );
    return lines.join('\n');
  }
}
