# Copilot Instructions for AI Agents

## Project Overview
- This is a mobile automation test suite using **WebdriverIO + Appium + Allure** in pure JavaScript (ES Modules).
- The project is fully migrated to ESM. All imports must use explicit `.js` extensions. No `require`/`module.exports` except for legacy dependencies.
- Main configuration: `wdio.conf.js` (uses ESM imports, see `src/config-utils/` for helpers).
- Test sources: `src/tests/`, page objects: `src/Pages/`, utilities: `src/utils/`, config helpers: `src/config-utils/`.

## Key Workflows
- **Local run:** `npm run test:local` (cleans, runs tests, generates and opens Allure report)
- **CI run:** `npm run test:ci` (for Jenkins/CI, cleans, runs, generates report)
- **Install Appium driver:** `npm run appium:driver:install`
- **List Appium drivers:** `npm run appium:driver:list`
- **Allure report:**
  - Clean: `npm run allure:clean`
  - Generate: `npm run allure:generate`
  - Open: `npm run allure:open`

## Environment Variables
- Many behaviors are controlled by ENV vars (see `README.md` for full table):
  - Device selection: `REAL_DEVICE`, `UDID`, `DEVICE_NAME`
  - Appium: `APPIUM_PORT`, `APPIUM_HOST`, `WDIO_APPIUM_SERVICE`
  - App under test: `APK_PATH`, `APP_PACKAGE`, `APP_ACTIVITY`
  - Test/reporting: `ENHANCED_DEBUG`, `INLINE_STEP_SCREENSHOTS`, `ALWAYS_ATTACH_VIDEO`, `SCREENSHOT_ON_PASS`, `LOGS_ON_PASS`, etc.
- For CI, see `jenkinsfile` for full environment setup and Docker/Emulator orchestration.

## Project Conventions
- **Imports:** Always use explicit `.js` extension for local files. Use `import * as pkg from 'pkg'` for CJS-only packages.
- **No mixing** `require` and `import` in the same file.
- **__dirname**: Use ESM pattern with `import.meta.url` and `fileURLToPath`.
- **Test steps:** Use the custom `stepSS` helper from `src/utils/stepHelper.js` for business steps. This provides auto-numbering, inline screenshots, and concise Allure steps.
- **Artifacts:** Allure results and attachments are in `allure-results/` and `allure-report/`.
- **Recovery:** Test recovery and app lifecycle logic is in `src/utils/testRecovery.js` and config helpers.

## Integration & Structure
- **Appium** is run as a service or externally (see `WDIO_APPIUM_SERVICE`).
- **Allure** is used for reporting, with custom attachments for screenshots, logs, and debug info.
- **GitLab CI** pipeline (`.gitlab-ci.yml`) manages Docker image build, emulator setup, APK download, test execution, and artifact collection.
- **Dockerfile** provides a CI-ready base environment with Android SDK, Node.js, and Appium pre-installed globally.
- **IMPORTANT**: Project dependencies (`node_modules`) are installed in CI `before_script`, NOT baked into Docker image, to avoid mount conflicts.

## Docker & CI Patterns
- Docker image contains only base tooling (Android SDK, Node.js, global Appium).
- Project files are mounted at runtime by GitLab CI into `/builds/...` directory.
- Dependencies must be installed in `before_script` via `npm install` to populate `node_modules` in the mounted directory.
- Never rely on `node_modules` from Docker image - they get overwritten by CI mount.

## Examples
- See `src/tests/first-test.js` for test structure.
- Use `stepSS('Action', async () => { ... })` for each logical step in a test.
- For new helpers, place in `src/utils/` or `src/config-utils/` and use ESM import style.

## Troubleshooting
- If tests fail with missing artifacts, check `afterTest` hooks and Allure attachments.
- For emulator/device issues, review CI logs and ensure environment variables are set correctly.
- For ESM import errors, verify all local imports use `.js` and no CJS/ESM mixing.

---
For more, see `README.md` and comments in `wdio.conf.js`, `jenkinsfile`, and `src/utils/stepHelper.js`.
