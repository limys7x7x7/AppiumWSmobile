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

  if (process.env.ENABLE_WDIO_VIDEO_REPORTER === 'true') {
    reporters.push([
      'video',
      {
        saveAllVideos: false,
        videoSlowdownMultiplier: 3,
        outputDir: videosDir,
      },
    ]);
  }

  return reporters;
}

export default {
  createReporters,
};
