import { join } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import type { ExpiryKind } from '../src/api'
import { en as text } from '../src/i18n/en'
import { addDays, localIsoDate } from '../src/lib/dates'
import { screenshotAnnotation } from './flow-walk-page'
import { addItem, removeAllItems } from './kitchen'

// Every inventory column has something in it. Chicken is use by, so it is to throw away; the yoghurt is
// best before and still worth a check, so it sits with the food to eat today. The catalogue doesn't know
// kimchi, so it waits for a look at the package.
const kitchen = [
  { name: 'Chicken', daysLeft: -1 },
  { name: 'Yoghurt', daysLeft: -1 },
  { name: 'Kimchi', daysLeft: -1 },
  { name: 'Bread', daysLeft: 0 },
  { name: 'Eggs', daysLeft: 2 },
  { name: 'Rice', daysLeft: 30 },
]

let shotNumber = 0

test.beforeEach(async ({ request }) => {
  shotNumber = 0
  await removeAllItems(request)
  for (const item of kitchen) await addItem(request, item.name, item.daysLeft)
})

test("a new user's first kitchen: the demo data", async ({ page, request }) => {
  await test.step("after a demo reset, yesterday's yoghurt is to eat after a check and nothing is to throw away", async () => {
    expect((await request.post('/api/dev/reset-demo-data', { headers: { 'X-EatUp': '1' } })).ok()).toBe(true)
    await page.goto('/')
    await expect(row(group(page, text.urgency.Today), 'Yogurt').getByText(text.inventory.lookSmellTaste)).toBeVisible()
    await expect(group(page, text.urgency.Expired)).toHaveCount(0)
    await screenshot(page, 'first-run-kitchen')
  })
})

test('the main loop: see the kitchen, add food, cook, eat it, see the month', async ({ page }) => {
  await test.step('the kitchen shows every urgency group', async () => {
    await page.goto('/')
    for (const urgency of Object.values(text.urgency)) await expect(page.getByRole('heading', { name: urgency, exact: true })).toBeVisible()
    await screenshot(page, 'kitchen')
  })

  await test.step('adding milk suggests its expiry date', async () => {
    await visible(page.getByRole('link', { name: text.inventory.add })).click()
    await page.getByLabel(text.form.name).fill('Milk')
    await page.getByRole('button', { name: text.location.Fridge }).click()
    await expect(page.getByText(text.form.expiryHint)).toBeVisible()
    await expect(page.getByLabel(text.form.expiry)).not.toHaveValue('')
    await screenshot(page, 'add-milk')
    await page.getByRole('button', { name: text.form.save }).click()
  })

  await test.step('the milk is in the kitchen', async () => {
    await expect(page.getByRole('button', { name: text.inventory.markUsed('Milk') })).toBeVisible()
    await screenshot(page, 'milk-added')
  })

  await test.step('cook now suggests a recipe with the eggs', async () => {
    await visible(page.getByRole('link', { name: text.nav.cook })).click()
    await expect(page.locator('article').filter({ hasText: `Eggs (${text.daysLeft(2).toLowerCase()})` }).first()).toBeVisible()
    await screenshot(page, 'cook-now')
  })

  // Phone and desktop share one database, so the count is checked against what was there before.
  const eatenBefore = await eatenThisMonth(page)

  await test.step('marking the eggs eaten takes them off the list', async () => {
    await visible(page.getByRole('link', { name: text.nav.food })).click()
    await page.getByRole('button', { name: text.inventory.markUsed('Eggs') }).click()
    await expect(page.getByRole('button', { name: text.inventory.markUsed('Eggs') })).toHaveCount(0)
    await screenshot(page, 'eggs-eaten')
  })

  await test.step('the profile counts what was eaten this month', async () => {
    await visible(page.getByRole('link', { name: text.nav.profile })).click()
    await expect(page.getByRole('heading', { name: text.waste.title })).toBeVisible()
    await expect(page.getByText(text.waste.used(eatenBefore + 1), { exact: true })).toBeVisible()
    await screenshot(page, 'profile-stats')
  })
})

test('an estimated date says to check the package until a date is entered', async ({ page, request }) => {
  // No date sent, so the API fills in carrots' typical shelf life.
  const carrots = { name: 'Carrots', ingredientKey: null, quantity: 1, unit: 'pcs', location: 'Fridge', expiryDate: null, openedDate: null }
  expect((await request.post('/api/items', { data: carrots, headers: { 'X-EatUp': '1' } })).ok()).toBe(true)
  const carrotsRow = page.getByRole('listitem').filter({ has: page.getByText('Carrots', { exact: true }) })

  await test.step('the row says the date is estimated', async () => {
    await page.goto('/')
    await expect(carrotsRow.getByText(text.inventory.estimated)).toBeVisible()
    await screenshot(page, 'estimated-row')
  })

  await test.step('the edit screen keeps the shelf-life hint for the estimated date', async () => {
    await carrotsRow.getByRole('link').click()
    await expect(page.getByText(text.form.expiryHint)).toBeVisible()
    await screenshot(page, 'estimated-edit')
  })

  await test.step('entering the date from the package makes it entered', async () => {
    await page.getByLabel(text.form.expiry).fill(addDays(localIsoDate(), 12))
    await expect(page.getByText(text.form.expiryHint)).toHaveCount(0)
    await page.getByRole('button', { name: text.form.save }).click()
    await expect(page.getByRole('button', { name: text.inventory.markUsed('Carrots') })).toBeVisible()
    await expect(carrotsRow.getByText(text.inventory.estimated)).toHaveCount(0)
    await screenshot(page, 'entered-row')
  })

  await test.step('a package that shows the suggested date confirms it with one tap', async () => {
    const cucumber = { ...carrots, name: 'Cucumber' }
    expect((await request.post('/api/items', { data: cucumber, headers: { 'X-EatUp': '1' } })).ok()).toBe(true)
    const cucumberRow = page.getByRole('listitem').filter({ has: page.getByText('Cucumber', { exact: true }) })
    await page.goto('/')
    await cucumberRow.getByRole('link').click()
    await page.getByRole('button', { name: text.form.matchesPackage }).click()
    await expect(page.getByText(text.form.expiryHint)).toHaveCount(0)
    await screenshot(page, 'matches-package')
    await page.getByRole('button', { name: text.form.save }).click()
    await expect(page.getByRole('button', { name: text.inventory.markUsed('Cucumber') })).toBeVisible()
    await expect(cucumberRow.getByText(text.inventory.estimated)).toHaveCount(0)
  })
})

test('the shelf-life hint shows only with a suggested date', async ({ page }) => {
  const expiry = page.getByLabel(text.form.expiry)
  const hint = page.getByText(text.form.expiryHint)

  await test.step('pasta in the fridge gets no suggested date and no hint', async () => {
    await page.goto('/')
    await visible(page.getByRole('link', { name: text.inventory.add })).click()
    await page.getByLabel(text.form.name).fill('Pasta')
    // The catalogue's best before shows the match has arrived, so the empty date isn't just a slow lookup.
    await expect(kindButton(page, 'BestBefore')).toHaveAttribute('aria-pressed', 'true')
    await expect(expiry).toHaveValue('')
    await expect(hint).toHaveCount(0)
    await screenshot(page, 'no-shelf-life-no-hint')
  })

  await test.step('in the cupboard it gets a year and the hint', async () => {
    await page.getByRole('button', { name: text.location.Cupboard }).click()
    await expect(expiry).toHaveValue(addDays(localIsoDate(), 365))
    await expect(hint).toBeVisible()
    await screenshot(page, 'shelf-life-hint')
  })

  await test.step('back in the fridge the suggestion and the hint go away', async () => {
    await page.getByRole('button', { name: text.location.Fridge }).click()
    await expect(expiry).toHaveValue('')
    await expect(hint).toHaveCount(0)
  })
})

test('the "eating soon" banner shows every name in full', async ({ page, request }) => {
  // With the kitchen's yoghurt, bread and eggs: four urgent items, the case the ticket names.
  await addItem(request, 'Mushrooms', 0)

  await test.step('four things want eating soon, and none of the names is cut off', async () => {
    await page.goto('/')
    const names = page.getByText(/ and 1 more$/)
    await expect(names).toBeVisible()
    expect(await names.evaluate((line) => line.scrollWidth <= line.clientWidth), 'names cut off').toBe(true)
    await screenshot(page, 'urgent-banner')
  })
})

test('food past its date: check the best-before food, throw out the rest', async ({ page }) => {
  const throwAway = group(page, text.urgency.Expired)
  const checkThePackage = group(page, text.urgency.CheckPackage)
  const eatToday = group(page, text.urgency.Today)

  await test.step('use-by food is to throw away, unknown food to check the package, best-before food to eat after a check', async () => {
    await page.goto('/')
    await expect(row(throwAway, 'Chicken')).toBeVisible()
    await expect(row(throwAway, 'Chicken').getByText(text.inventory.checkPackage)).toHaveCount(0)
    await expect(row(checkThePackage, 'Kimchi').getByText(text.inventory.checkPackage)).toBeVisible()
    await expect(row(throwAway, 'Kimchi')).toHaveCount(0)
    await expect(row(eatToday, 'Yoghurt').getByText(text.pastBestBefore(-1))).toBeVisible()
    await expect(row(eatToday, 'Yoghurt').getByText(text.inventory.lookSmellTaste)).toBeVisible()
    await screenshot(page, 'past-date-groups')
  })

  await test.step('the add form takes the expiry kind from the catalogue', async () => {
    await visible(page.getByRole('link', { name: text.inventory.add })).click()
    await page.getByLabel(text.form.name).fill('Pasta')
    await expect(kindButton(page, 'BestBefore')).toHaveAttribute('aria-pressed', 'true')
    await screenshot(page, 'past-date-kind-from-catalogue')
    await page.getByLabel(text.form.name).fill('Chicken')
    await expect(kindButton(page, 'UseBy')).toHaveAttribute('aria-pressed', 'true')
  })

  await test.step('switching the unknown food to best before moves it to the food to eat after a check', async () => {
    await visible(page.getByRole('link', { name: text.nav.food })).click()
    await row(checkThePackage, 'Kimchi').getByRole('link').click()
    await expect(kindButton(page, 'UseBy')).toHaveAttribute('aria-pressed', 'true')
    await kindButton(page, 'BestBefore').click()
    await screenshot(page, 'past-date-kimchi-best-before')
    await page.getByRole('button', { name: text.form.save }).click()
    await expect(row(eatToday, 'Kimchi').getByText(text.inventory.lookSmellTaste)).toBeVisible()
    await screenshot(page, 'past-date-kimchi-to-check')
  })
})

test('the clean-up groups sit apart from the food to eat', async ({ page }) => {
  const toEat = [text.urgency.Today, text.urgency.Soon, text.urgency.Later].map((heading) => group(page, heading))
  const cleanUp = [text.urgency.Expired, text.urgency.CheckPackage].map((heading) => group(page, heading))
  const [eatNow] = toEat
  const [throwAway, checkThePackage] = cleanUp

  await test.step('the food to eat comes first, throw away and check the package below it', async () => {
    await page.goto('/')
    await expect(throwAway.getByRole('list')).toHaveCSS('border-top-style', 'dashed')
    await expect(eatNow.getByRole('list')).toHaveCSS('border-top-style', 'solid')
    expect(await top(cleanUp), 'clean-up groups start below the food to eat').toBeGreaterThanOrEqual(await bottom(toEat))
    await screenshot(page, 'groups')
  })

  await test.step('a group alone on its row keeps the width of the others', async () => {
    await page.getByRole('button', { name: text.inventory.markTossed('Chicken') }).click()
    await expect(throwAway).toHaveCount(0)
    expect(await width(checkThePackage), 'width of the lone group').toBeCloseTo(await width(eatNow), 0)
    await screenshot(page, 'lone-group')
  })
})

test('the eaten buttons show a knife and fork', async ({ page }) => {
  await test.step('both eaten buttons on the edit screen, scrolled to as the user would', async () => {
    await page.goto('/')
    await row(group(page, text.urgency.Later), 'Rice').getByRole('link').click()
    const eatenButtons = page.getByRole('button', { name: text.form.markUsed, exact: true })
    await expect(eatenButtons).toHaveCount(2)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    for (const button of await eatenButtons.all()) {
      await expect(button.locator('svg[data-icon="knife-and-fork"]')).toBeVisible()
      await expectNotCovered(button, visible(page.getByRole('navigation', { name: 'Main' })))
    }
    // What the user sees after scrolling: a full-page capture would draw the fixed bottom bar over the page.
    await screenshot(page, 'eaten-buttons', { fullPage: false })
  })
})

// Visible to Playwright isn't the same as visible to the user: a fixed bar can sit on top of a button.
async function expectNotCovered(target: Locator, cover: Locator) {
  const [a, b] = [await target.boundingBox(), await cover.boundingBox()]
  if (!a || !b) throw new Error('Both elements must be on screen')
  const overlaps = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  expect(overlaps, 'covered by the navigation').toBe(false)
}

async function width(locator: Locator): Promise<number> {
  const [box] = await boxes([locator])
  return box.width
}

async function top(locators: Locator[]): Promise<number> {
  return Math.min(...(await boxes(locators)).map((box) => box.y))
}

async function bottom(locators: Locator[]): Promise<number> {
  return Math.max(...(await boxes(locators)).map((box) => box.y + box.height))
}

async function boxes(locators: Locator[]) {
  const found = await Promise.all(locators.map((locator) => locator.boundingBox()))
  if (found.some((box) => box === null)) throw new Error('Every group must be on screen')
  return found.filter((box) => box !== null)
}

function group(page: Page, heading: string): Locator {
  return page.locator('section', { has: page.getByRole('heading', { name: heading, exact: true }) })
}

function row(section: Locator, name: string): Locator {
  return section.getByRole('listitem').filter({ has: section.page().getByText(name, { exact: true }) })
}

function kindButton(page: Page, kind: ExpiryKind): Locator {
  return page.getByRole('button', { name: text.form.kind[kind], exact: true })
}

// Phone and desktop render some links twice (bottom bar and sidebar, floating and header button).
function visible(locator: Locator): Locator {
  return locator.filter({ visible: true }).first()
}

async function eatenThisMonth(page: Page): Promise<number> {
  const stats: { thisMonth: { used: number } } = await (await page.request.get('/api/stats/waste')).json()
  return stats.thisMonth.used
}

// Named after the test's line and the step's place in it, so files sort in walk order and never clash between tests.
async function screenshot(page: Page, step: string, { fullPage = true } = {}) {
  shotNumber += 1
  const { project, line } = test.info()
  const file = `${project.name}/${String(line).padStart(4, '0')}-${String(shotNumber).padStart(2, '0')}-${step}.png`
  await page.screenshot({ path: join(project.outputDir, file), fullPage })
  test.info().annotations.push({ type: screenshotAnnotation, description: JSON.stringify({ step, file }) })
}
