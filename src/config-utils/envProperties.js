export function buildEnvironmentProperties(reporterEnvVars = {}) {
  const extra = {
    'Test DB Version': process.env.TEST_DB_VERSION || 'N/A',
    User: process.env.TEST_USER || 'N/A',
  };
  return { ...reporterEnvVars, ...extra };
}

export default {
  buildEnvironmentProperties,
};
