import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  /** One browser at a time: the machine is shared (AGENTS.md). */
  workers: 1,
  use: {
    baseURL: 'http://localhost:2526',
    locale: 'fr-FR',
    /** It would fetch the pictures past the fake answers. Allowed in offline.spec.ts. */
    serviceWorkers: 'block',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  /** The production build on a port of its own, never a `make start` left running. */
  webServer: {
    command: 'npm run build && npx vite preview --port 2526 --strictPort',
    url: 'http://localhost:2526',
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
