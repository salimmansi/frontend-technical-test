import { defineConfig, devices } from '@playwright/test'

const API_PORT = 3006
const APP_PORT = 3200
export const API_URL = `http://localhost:${API_PORT}`

/*
 * End-to-end tests: the real app (production build) against the mock API.
 * Dedicated ports + build folder, so they never collide with `npm run dev`
 * or `npm run start-server` running at the same time.
 * Uses the installed Google Chrome (also preinstalled on GitHub runners):
 * no browser download needed.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // tests share one API: run them one by one
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel: 'chrome' },
      grep: /@mobile/,
    },
  ],
  webServer: [
    {
      command: 'node e2e/start-test-server.js',
      url: `${API_URL}/users`,
      env: { API_PORT: String(API_PORT) },
      reuseExistingServer: false,
    },
    {
      command: `npx next build && npx next start -p ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}`,
      env: { NEXT_DIST_DIR: '.next-e2e', NEXT_PUBLIC_API_URL: API_URL },
      timeout: 180_000,
      reuseExistingServer: false,
    },
  ],
})
