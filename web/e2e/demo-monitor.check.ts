// The hourly Checkly browser check of the public demo (TASK-32). Paste it into the check in Checkly as it is: it imports
// nothing from the repo. The login comes from Checkly's secret environment variables, never from here; GETTING_STARTED.md
// § "Optional: a demo deploy" says how to set them.
import { expect, test } from '@playwright/test'

const demoUrl = process.env.EATUP_DEMO_URL
const email = process.env.EATUP_DEMO_EMAIL
const password = process.env.EATUP_DEMO_PASSWORD

test.use({ locale: 'en-GB' })

test('the demo kitchen shows the test food in its groups', async ({ page }) => {
  await test.step('Sign in as the test login', async () => {
    if (!demoUrl || !email || !password)
      throw new Error('Sign-in step: set EATUP_DEMO_URL, EATUP_DEMO_EMAIL and EATUP_DEMO_PASSWORD in Checkly.')
    await page.goto(demoUrl)
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    await expect(page.getByRole('heading', { name: "What's in the kitchen?" }),
      'Sign-in step: the kitchen did not open after logging in as the test login').toBeVisible({ timeout: 30_000 })
  })

  await test.step('Kitchen shows the test food in its groups', async () => {
    const group = (name: string) => page.locator('section', { has: page.getByRole('heading', { name, exact: true }) })
    await expect(group('Within 2 days').getByText('Baby spinach', { exact: true }).first(), 'Baby spinach is not under Within 2 days').toBeVisible()
    await expect(group('Later').getByText('Cheddar', { exact: true }).first(), 'Cheddar is not under Later').toBeVisible()
  })
})
