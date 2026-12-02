import { defineConfig, devices } from '@playwright/test'
import base, { signInProject } from './playwright.config'
import { signedInState } from './e2e/signed-in'

// Same isolated API, web app and fresh database as the e2e tests, walked at phone and desktop size.
// Playwright empties outputDir at the start of every walk, so the screenshots are always from the latest one.
export default defineConfig({
  ...base,
  testMatch: '*.walk.ts',
  outputDir: 'flow-walk-results',
  reporter: [['list'], ['./e2e/flow-walk-reporter.ts']],
  // The walk page shows the screen at the moment a step failed.
  use: { ...base.use, screenshot: 'only-on-failure' },
  projects: [
    signInProject,
    { name: 'phone', dependencies: [signInProject.name], use: { ...devices['Pixel 7'], storageState: signedInState } },
    {
      name: 'desktop',
      dependencies: [signInProject.name],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, storageState: signedInState },
    },
  ],
})
