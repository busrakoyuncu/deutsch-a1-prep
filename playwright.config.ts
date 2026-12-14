import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  // Uses the installed Chrome, so no extra browser has to be downloaded.
  use: { baseURL: 'http://localhost:4179', channel: 'chrome', locale: 'en-US' },
  projects: [
    { name: 'laptop', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome', viewport: { width: 375, height: 760 } } },
  ],
  webServer: { command: 'npx vite build --logLevel error && npx vite preview --port 4179 --strictPort', url: 'http://localhost:4179', reuseExistingServer: false },
});
