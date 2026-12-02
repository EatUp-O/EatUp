import { expect, test } from '@playwright/test'
import { en as text } from '../src/i18n/en'
import { addItem, removeAllItems } from './kitchen'

test('logging out shows the login page, and the demo button opens the same kitchen again', async ({ page, request }) => {
  await removeAllItems(request)
  await addItem(request, 'Leftover curry', 1)
  await page.goto('/profile')

  await page.getByRole('button', { name: text.auth.logOut }).click()
  await expect(page.getByRole('heading', { name: text.auth.logInTitle })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: text.auth.logInTitle })).toBeVisible()

  await page.getByLabel(text.auth.email).fill('demo@eatup.local')
  await page.getByLabel(text.auth.password).fill('wrong password')
  await page.getByRole('button', { name: text.auth.logIn, exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText(text.auth.wrongPassword)

  await page.getByRole('button', { name: text.auth.continueAsDemo }).click()
  await page.getByRole('link', { name: text.nav.food }).first().click()
  await expect(page.getByRole('button', { name: text.inventory.markUsed('Leftover curry') })).toBeVisible()
})

test('a new account starts with an empty kitchen of its own', async ({ page, request }) => {
  await addItem(request, 'Demo-only cheese', 5)
  await page.goto('/profile')
  await page.getByRole('button', { name: text.auth.logOut }).click()

  await page.getByRole('button', { name: text.auth.toRegister }).click()
  const email = `e2e-${Date.now()}@example.com`
  await page.getByLabel(text.auth.email).fill(email)
  await page.getByLabel(text.auth.password).fill('a long enough password')
  await page.getByRole('button', { name: text.auth.register, exact: true }).click()
  await page.getByRole('link', { name: text.nav.food }).first().click()

  await expect(page.getByText(text.inventory.empty)).toBeVisible()
  await expect(page.getByText('Demo-only cheese', { exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: text.nav.profile }).first().click()
  await expect(page.getByText(text.auth.signedInAs(email))).toBeVisible()
})

test('another open tab follows a log-out and shows no food from the old account', async ({ context, request }) => {
  await addItem(request, 'Tab-two yoghurt', 3)
  const kitchenTab = await context.newPage()
  await kitchenTab.goto('/')
  await expect(kitchenTab.getByRole('button', { name: text.inventory.markUsed('Tab-two yoghurt') })).toBeVisible()

  const profileTab = await context.newPage()
  await profileTab.goto('/profile')
  await profileTab.getByRole('button', { name: text.auth.logOut }).click()

  await expect(kitchenTab.getByRole('heading', { name: text.auth.logInTitle })).toBeVisible()
  await expect(kitchenTab.getByText('Tab-two yoghurt')).toHaveCount(0)
  await kitchenTab.getByRole('button', { name: text.auth.continueAsDemo }).click()
  await expect(profileTab.getByRole('heading', { name: text.auth.logInTitle })).toHaveCount(0)
})

test("a tab told about another tab's log-out hides the old account while it checks who is signed in", async ({ context, request }) => {
  await addItem(request, 'Slow-check soup', 3)
  const kitchenTab = await context.newPage()
  await kitchenTab.goto('/')
  await expect(kitchenTab.getByRole('button', { name: text.inventory.markUsed('Slow-check soup') })).toBeVisible()
  await kitchenTab.route('**/api/auth/me', () => {}) // the check never answers

  const profileTab = await context.newPage()
  await profileTab.goto('/profile')
  await profileTab.getByRole('button', { name: text.auth.logOut }).click()

  await expect(kitchenTab.getByText('Slow-check soup')).toHaveCount(0)
  await expect(kitchenTab.getByRole('link', { name: text.nav.food })).toHaveCount(0)
})
