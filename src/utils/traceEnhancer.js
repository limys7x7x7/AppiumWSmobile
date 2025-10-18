// ESM версия TraceEnhancer
// Stub TraceEnhancer: original heavy adb + pageSource debug removed.
export class TraceEnhancer {
  static async collectFullDebugInfo(_driver, testName, error) {
    return {
      timestamp: new Date().toISOString(),
      testName,
      error: error?.message || String(error || 'unknown'),
      stub: true,
    };
  }
  static formatDebugReport(info) {
    return [
      '=== DEBUG (stub) ===',
      `Time: ${info.timestamp}`,
      `Test: ${info.testName}`,
      `Error: ${info.error}`,
      'TraceEnhancer disabled',
    ].join('\n');
  }
}
