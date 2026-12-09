import path from 'node:path';
import { defineConfig } from '@playwright/test';
import { API_PORT, DB, ROOT, TODAY, WEB_PORT } from './settings';

const env = {
  ...process.env,
  ACCOUNTABLE_DB: DB,
  ACCOUNTABLE_TODAY: TODAY,
  ACCOUNTABLE_API_PORT: String(API_PORT),
  PYTHONPATH: path.join(ROOT, 'backend'),
} as Record<string, string>;

export default defineConfig({
  testDir: '.',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 5_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  // The HTML report is what CI uploads when a run fails; open it locally with `npx playwright show-report playwright-report`.
  reporter: [['list'], ['html', { open: 'never', outputFolder: path.join(ROOT, 'playwright-report') }]],
  snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}-{platform}{ext}',
  use: {
    channel: 'chrome',
    baseURL: `http://localhost:${WEB_PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      // A fresh copy of the sample data, then the API on the test port.
      command: `uv run python -m accountable.seed --yes && uv run uvicorn accountable.main:app --host 127.0.0.1 --port ${API_PORT} --log-level warning`,
      cwd: ROOT,
      env,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npm run dev --workspace frontend -- --port ${WEB_PORT} --strictPort --bypass-lock`,
      cwd: ROOT,
      env,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
