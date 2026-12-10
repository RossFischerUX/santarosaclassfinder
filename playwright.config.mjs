// Accessibility checks (build task 9): axe-core in a real browser against the built site.
// `npm run test:a11y` builds, serves dist/ with `vite preview` and runs tests/a11y.spec.mjs at a
// phone (390x844) and a desktop (1280x800) size. `npm test` stays node --test only.
import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.A11Y_PORT || 4179);

export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.mjs$/,
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'chromium',
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: false } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
