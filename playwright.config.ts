// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  // Test file location
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',

  // Run tests in parallel
  fullyParallel: true,
  forbidOnly: !!process.env.CI,   // fail fast in CI
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  // Reporter: HTML report + console
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  // Shared settings for all tests
  use: {
    // Base URL — the dev server must be running
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',

    // Capture trace on first retry for debugging
    trace: 'on-first-retry',

    // Screenshots on failure
    screenshot: 'only-on-failure',

    // Video on failure (CI only)
    video: process.env.CI ? 'on-first-retry' : 'off',
  },

  // Browser matrix
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],

  // Auto-start the dev server before tests
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },

  // Output folder for screenshots and videos
  outputDir: 'test-results/',
})
