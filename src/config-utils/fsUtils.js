import fs from 'fs';

export function ensureDirectories(...dirs) {
  dirs.forEach((dir) => {
    if (!dir) return;
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

export function writeEnvironmentProperties(filePath, envMap) {
  if (!filePath) throw new Error('writeEnvironmentProperties: filePath is required');
  if (!envMap || typeof envMap !== 'object') {
    throw new Error('writeEnvironmentProperties: envMap must be an object');
  }
  const envLines = Object.entries(envMap).map(([key, value]) => `${key}=${value}`);
  fs.writeFileSync(filePath, envLines.join('\n'));
}

export default {
  ensureDirectories,
  writeEnvironmentProperties,
};
