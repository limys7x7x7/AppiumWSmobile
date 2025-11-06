export function createReporters({
  outputDir,
  videosDir,
  verboseCmds = false,
  reporterEnvVars = {},
} = {}) {
  const reporters = [
    'spec',
    [
      'allure',
      {
        outputDir,
        disableWebdriverStepsReporting: !verboseCmds,
        disableWebdriverScreenshotsReporting: !verboseCmds,
        useCucumberStepReporter: false,
        addConsoleLogs: verboseCmds,
        reportedEnvironmentVars: reporterEnvVars,
      },
    ],
  ];

  // Всегда включаем video reporter для корректной работы видео в отчетах
  reporters.push([
    'video',
    {
      saveAllVideos: false, // Записывать только упавшие тесты
      videoSlowdownMultiplier: 3,
      outputDir: videosDir,
      videoScale: '480:trunc(ow/a/2)*2', // Масштаб 480px по ширине как у скриншотов
    },
  ]);

  return reporters;
}

export default {
  createReporters,
};
