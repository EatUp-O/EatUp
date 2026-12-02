import { join } from 'node:path'
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import type { ExpiryKind, MealSlot } from '../src/api'
import { en as text } from '../src/i18n/en'
import { addDays, fromIsoDate, localIsoDate } from '../src/lib/dates'
import { weekStart } from '../src/lib/planner'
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

test('logging out and back in to the same kitchen', async ({ page }) => {
  await test.step('Profile ends with the account and a way to log out', async () => {
    await page.goto('/profile')
    await expect(page.getByText(text.auth.signedInAs('demo@eatup.local'))).toBeVisible()
    await page.getByRole('button', { name: text.auth.logOut }).scrollIntoViewIfNeeded()
    await screenshot(page, 'profile-account')
  })

  await test.step('after logging out, the login page asks for email and password', async () => {
    await page.getByRole('button', { name: text.auth.logOut }).click()
    await expect(page.getByRole('heading', { name: text.auth.logInTitle })).toBeVisible()
    await screenshot(page, 'login-page')
  })

  await test.step('a wrong password says so without saying which part was wrong', async () => {
    await page.getByLabel(text.auth.email).fill('demo@eatup.local')
    await page.getByLabel(text.auth.password).fill('not the password')
    await page.getByRole('button', { name: text.auth.logIn, exact: true }).click()
    await expect(page.getByRole('alert')).toHaveText(text.auth.wrongPassword)
    await screenshot(page, 'login-wrong-password')
  })

  await test.step('creating an account asks for a longer password', async () => {
    await page.getByRole('button', { name: text.auth.toRegister }).click()
    await expect(page.getByRole('heading', { name: text.auth.registerTitle })).toBeVisible()
    await expect(page.getByText(text.auth.passwordHint)).toBeVisible()
    await screenshot(page, 'register-page')
  })

  await test.step('the demo button opens the same kitchen again', async () => {
    await page.getByRole('button', { name: text.auth.toLogIn }).click()
    await screenshot(page, 'login-with-demo-button')
    await page.getByRole('button', { name: text.auth.continueAsDemo }).click()
    await visible(page.getByRole('link', { name: text.nav.food })).click()
    await expect(row(group(page, text.urgency.Soon), 'Eggs')).toBeVisible()
    await screenshot(page, 'logged-back-in')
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
    await page.getByRole('button', { name: text.confirm.eaten, exact: true }).click()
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
    await page.getByRole('button', { name: text.confirm.throwOut, exact: true }).click()
    await expect(throwAway).toHaveCount(0)
    expect(await width(checkThePackage), 'width of the lone group').toBeCloseTo(await width(eatNow), 0)
    await screenshot(page, 'lone-group')
  })
})

test('the eaten buttons show a knife and fork', async ({ page }) => {
  await test.step('both eaten buttons on the edit screen, scrolled to as the user would', async () => {
    await page.goto('/')
    await row(group(page, text.urgency.Later), 'Rice').getByRole('link').click()
    const eatenButtons = [text.form.markAmountUsed, text.form.markAllUsed].map((name) => page.getByRole('button', { name, exact: true }))
    for (const button of eatenButtons) await expect(button).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    for (const button of eatenButtons) {
      await expect(button.locator('svg[data-icon="knife-and-fork"]')).toBeVisible()
      await expectNotCovered(button, visible(page.getByRole('navigation', { name: 'Main' })))
    }
    // What the user sees after scrolling: a full-page capture would draw the fixed bottom bar over the page.
    await screenshot(page, 'eaten-buttons', { fullPage: false })
  })
})

test('eating, throwing out and deleting ask first', async ({ page, isMobile }) => {
  // A tap on a phone, a mouse click on desktop.
  const press = (target: Locator) => (isMobile ? target.tap() : target.click())
  const kitchenRow = (name: string) => page.getByRole('listitem').filter({ has: page.getByText(name, { exact: true }) })
  const button = (within: Locator, name: string) => within.getByRole('button', { name, exact: true })

  await test.step('the first tap on eaten asks "Eaten?" and records nothing', async () => {
    await page.goto('/')
    const eatenBefore = await eatenThisMonth(page)
    await press(button(kitchenRow('Bread'), text.inventory.markUsed('Bread')))
    await expect(button(kitchenRow('Bread'), text.confirm.eaten)).toBeVisible()
    expect(await eatenThisMonth(page), 'eaten after one tap').toBe(eatenBefore)
    await screenshot(page, 'row-confirm-eaten')
  })

  await test.step('a second tap records it', async () => {
    await press(button(kitchenRow('Bread'), text.confirm.eaten))
    await expect(kitchenRow('Bread')).toHaveCount(0)
  })

  await test.step('the first tap on the bin asks "Throw out?"', async () => {
    await press(button(kitchenRow('Rice'), text.inventory.markTossed('Rice')))
    await expect(button(kitchenRow('Rice'), text.confirm.throwOut)).toBeVisible()
    // What the user sees: a full-page capture would draw the fixed Add food button over this row.
    await kitchenRow('Rice').evaluate((row) => row.scrollIntoView({ block: 'center' }))
    await screenshot(page, 'row-confirm-throw-out', { fullPage: false })
  })

  await test.step('tapping elsewhere puts it back without recording', async () => {
    await press(page.getByRole('heading', { name: text.inventory.heading }))
    await expect(button(kitchenRow('Rice'), text.inventory.markTossed('Rice'))).toBeVisible()
  })

  await test.step('left alone, it goes back after a few seconds', async () => {
    await press(button(kitchenRow('Rice'), text.inventory.markTossed('Rice')))
    await expect(button(kitchenRow('Rice'), text.confirm.throwOut)).toBeVisible()
    await expect(button(kitchenRow('Rice'), text.inventory.markTossed('Rice'))).toBeVisible({ timeout: 6000 })
  })

  await test.step('the keyboard asks the same way, and Escape cancels', async () => {
    const eaten = kitchenRow('Rice').getByRole('button').first()
    await eaten.focus()
    await page.keyboard.press('Enter')
    await expect(button(kitchenRow('Rice'), text.confirm.eaten)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(button(kitchenRow('Rice'), text.inventory.markUsed('Rice'))).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(kitchenRow('Rice')).toHaveCount(0)
  })

  await test.step('every button on the edit screen that records or deletes asks first', async () => {
    await press(kitchenRow('Yoghurt').getByRole('link'))
    const card = outcomeCard(page)
    const asks: [string, string][] = [
      [text.form.markAmountUsed, text.confirm.eatenAmount(1, text.form.units.pcs)],
      [text.form.markAllUsed, text.confirm.eatenAll],
      [text.form.markTossed, text.confirm.throwOut],
      [text.form.delete, text.confirm.delete],
    ]
    for (const [label, confirm] of asks) {
      await press(button(card, label))
      await expect(button(card, confirm)).toBeVisible()
      // Only the button tapped last waits for its second tap.
      await expect(card.locator('.btn-confirm')).toHaveCount(1)
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await screenshot(page, 'edit-confirm-delete', { fullPage: false })
  })

  await test.step('a second tap on delete removes the item', async () => {
    await press(button(outcomeCard(page), text.confirm.delete))
    await expect(page.getByRole('heading', { name: text.inventory.heading })).toBeVisible()
    await expect(kitchenRow('Yoghurt')).toHaveCount(0)
  })
})

// The edit screen's card of buttons that record what happened to the item.
function outcomeCard(page: Page): Locator {
  return page.locator('.card', { has: page.getByLabel(text.form.useSome) })
}

test('planning a week shows feedback that follows each change', async ({ page, request }) => {
  const monday = weekStart(localIsoDate())
  await clearWeek(request, monday)
  const feedback = page.getByRole('region', { name: text.planner.feedbackTitle })
  const dayCard = (offset: number) => page.getByRole('region', { name: dayName(addDays(monday, offset)) })
  const fastFood = (meals: number) => feedback.getByText(text.weeklyFeedback.kind.FastFood(meals))

  await test.step('the planner opens on this week and asks for meals', async () => {
    await page.goto('/')
    await visible(page.getByRole('link', { name: text.nav.plan })).click()
    await expect(page.getByRole('heading', { name: text.planner.title })).toBeVisible()
    await expect(feedback.getByText(text.planner.verdict.empty)).toBeVisible()
    await screenshot(page, 'planner-empty')
  })

  await test.step('three takeaway dinners bring fast-food feedback', async () => {
    for (const day of [0, 1, 2]) await addMeal(dayCard(day), addDays(monday, day), 'Dinner', { freeText: 'Takeaway pizza', fastFood: true })
    await expect(fastFood(3)).toBeVisible()
    await screenshot(page, 'planner-feedback')
  })

  await test.step('a recipe from the list fills a lunch', async () => {
    await addMeal(dayCard(3), addDays(monday, 3), 'Lunch', { recipe: true })
    await expect(dayCard(3).getByRole('listitem')).toHaveCount(1)
  })

  await test.step('removing a takeaway updates the feedback at once', async () => {
    await dayCard(2).getByRole('button', { name: text.planner.remove('Takeaway pizza') }).click()
    await expect(fastFood(3)).toHaveCount(0)
    await screenshot(page, 'planner-removed')
  })
})

type Meal = { freeText?: string; fastFood?: boolean; recipe?: boolean }

async function addMeal(day: Locator, date: string, slot: MealSlot, meal: Meal) {
  await day.getByRole('button', { name: text.planner.addTo(text.planner.slot[slot], dayName(date)) }).click()
  if (meal.recipe) await day.getByLabel(text.planner.recipe).selectOption({ index: 1 })
  if (meal.freeText) await day.getByLabel(text.planner.orWrite).fill(meal.freeText)
  if (meal.fastFood) await day.getByRole('checkbox', { name: text.planner.fastFood }).check()
  await day.getByRole('button', { name: text.planner.save }).click()
  await expect(day.getByRole('button', { name: text.planner.save })).toHaveCount(0)
}

function dayName(date: string): string {
  return text.planner.day(fromIsoDate(date))
}

// Phone and desktop walk the same database, so each starts the week empty.
async function clearWeek(request: APIRequestContext, monday: string) {
  const plan: { meals: { id: number }[] } = await (await request.get(`/api/meal-plans/${monday}`)).json()
  for (const meal of plan.meals) {
    expect((await request.delete(`/api/meal-plans/${monday}/meals/${meal.id}`, { headers: { 'X-EatUp': '1' } })).ok()).toBe(true)
  }
}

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
