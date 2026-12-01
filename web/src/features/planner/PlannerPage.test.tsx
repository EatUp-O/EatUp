// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { MealPlan, PlannedMeal, PlannedMealInput, WeeklyFeedback } from '../../api'
import { en as text } from '../../i18n/en'
import { PlannerPage } from './PlannerPage'

const monday = '2026-11-30'

type Api = typeof import('../../api').api

// An in-memory meal plan in place of the backend.
const backend = vi.hoisted(() => ({ meals: [] as PlannedMeal[], feedback: [] as WeeklyFeedback[], nextId: 1 }))

vi.mock('../../api', () => ({
  api: {
    recipes: vi.fn<Api['recipes']>(async () => [{ key: 'lentil-soup', title: 'Lentil soup', minutes: 30 }]),
    mealPlan: vi.fn<Api['mealPlan']>(async (week: string): Promise<MealPlan> => ({ weekStart: week, meals: [...backend.meals], feedback: backend.feedback })),
    addMeal: vi.fn<Api['addMeal']>(async (_week: string, input: PlannedMealInput): Promise<PlannedMeal> => {
      const meal = { id: backend.nextId++, date: input.date, slot: input.slot, recipeKey: input.recipeKey ?? null,
        recipeTitle: input.recipeKey ? 'Lentil soup' : null, freeText: input.freeText ?? null, fastFood: input.fastFood ?? false }
      backend.meals.push(meal)
      return meal
    }),
    deleteMeal: vi.fn<Api['deleteMeal']>(async (_week: string, id: number) => {
      backend.meals = backend.meals.filter((m) => m.id !== id)
    }),
  },
}))

const { api } = await import('../../api')

function renderPlanner() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={queryClient}><PlannerPage /></QueryClientProvider>)
}

const mondayCard = () => screen.getByRole('region', { name: text.planner.day(new Date(2026, 10, 30)) })

describe('PlannerPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 2, 12, 0)) // a Wednesday in the week of 30 November
    Object.assign(backend, { meals: [], feedback: [], nextId: 1 })
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('adds a free-text meal to a day and slot', async () => {
    renderPlanner()
    const day = await waitFor(mondayCard)

    fireEvent.click(within(day).getByRole('button', { name: text.planner.addTo(text.planner.slot.Dinner, text.planner.day(new Date(2026, 10, 30))) }))
    fireEvent.change(within(day).getByLabelText(text.planner.orWrite), { target: { value: 'Takeaway pizza' } })
    fireEvent.click(within(day).getByRole('checkbox', { name: text.planner.fastFood }))
    fireEvent.click(within(day).getByRole('button', { name: text.planner.save }))

    expect(await within(day).findByText('Takeaway pizza')).toBeTruthy()
    expect(api.addMeal).toHaveBeenCalledWith(monday, { date: monday, slot: 'Dinner', recipeKey: null, freeText: 'Takeaway pizza', fastFood: true })
  })

  it('adds a recipe chosen from the list', async () => {
    renderPlanner()
    const day = await waitFor(mondayCard)

    fireEvent.click(within(day).getByRole('button', { name: text.planner.addTo(text.planner.slot.Lunch, text.planner.day(new Date(2026, 10, 30))) }))
    await within(day).findByRole('option', { name: 'Lentil soup' })
    fireEvent.change(within(day).getByLabelText(text.planner.recipe), { target: { value: 'lentil-soup' } })
    fireEvent.click(within(day).getByRole('button', { name: text.planner.save }))

    expect(await within(day).findByText('Lentil soup')).toBeTruthy()
    expect(api.addMeal).toHaveBeenCalledWith(monday, { date: monday, slot: 'Lunch', recipeKey: 'lentil-soup', freeText: null, fastFood: false })
  })

  it("can't be cancelled while the meal is being saved, so the plan never shows a meal the user cancelled", async () => {
    vi.mocked(api.addMeal).mockReturnValueOnce(new Promise(() => {}))
    renderPlanner()
    const day = await waitFor(mondayCard)

    fireEvent.click(within(day).getByRole('button', { name: text.planner.addTo(text.planner.slot.Dinner, text.planner.day(new Date(2026, 10, 30))) }))
    fireEvent.change(within(day).getByLabelText(text.planner.orWrite), { target: { value: 'Soup' } })
    fireEvent.click(within(day).getByRole('button', { name: text.planner.save }))

    await waitFor(() => expect(within(day).getByRole('button', { name: text.planner.cancel }).hasAttribute('disabled')).toBe(true))
  })

  it('removes a meal', async () => {
    backend.meals.push({ id: 7, date: monday, slot: 'Dinner', recipeKey: null, recipeTitle: null, freeText: 'Fish soup', fastFood: false })
    renderPlanner()
    const day = await waitFor(mondayCard)
    await within(day).findByText('Fish soup')

    fireEvent.click(within(day).getByRole('button', { name: text.planner.remove('Fish soup') }))

    await waitFor(() => expect(within(day).queryByText('Fish soup')).toBeNull())
    expect(api.deleteMeal).toHaveBeenCalledWith(monday, 7)
  })

  it("shows the week's feedback with its suggestions", async () => {
    backend.meals.push({ id: 1, date: monday, slot: 'Dinner', recipeKey: 'pasta', recipeTitle: 'Pasta', freeText: null, fastFood: false })
    backend.feedback = [
      { kind: 'NoOmega3', count: 0, swap: 0, suggestions: ['Walnuts', 'Flaxseed'] },
      { kind: 'FastFood', count: 3, swap: 0, suggestions: [] },
    ]
    renderPlanner()

    const feedback = await screen.findByRole('region', { name: text.planner.feedbackTitle })
    expect(within(feedback).getByText(text.weeklyFeedback.kind.NoOmega3())).toBeTruthy()
    expect(within(feedback).getByText(text.weeklyFeedback.tryFoods(['walnuts', 'flaxseed']))).toBeTruthy()
    expect(within(feedback).getByText(text.weeklyFeedback.kind.FastFood(3))).toBeTruthy()
    expect(within(feedback).queryAllByText(/^Try /)).toHaveLength(1)
  })

  it('says why a meal could not be removed', async () => {
    backend.meals.push({ id: 7, date: monday, slot: 'Dinner', recipeKey: null, recipeTitle: null, freeText: 'Fish soup', fastFood: false })
    vi.mocked(api.deleteMeal).mockRejectedValueOnce(new Error('Offline'))
    renderPlanner()
    const day = await waitFor(mondayCard)
    await within(day).findByText('Fish soup')

    fireEvent.click(within(day).getByRole('button', { name: text.planner.remove('Fish soup') }))

    expect(await within(day).findByText('Offline')).toBeTruthy()
  })

  it("says when the recipes couldn't be loaded instead of showing an empty list", async () => {
    vi.mocked(api.recipes).mockRejectedValueOnce(new Error('Offline'))
    renderPlanner()
    const day = await waitFor(mondayCard)

    fireEvent.click(within(day).getByRole('button', { name: text.planner.addTo(text.planner.slot.Lunch, text.planner.day(new Date(2026, 10, 30))) }))

    expect(await within(day).findByText('Offline')).toBeTruthy()
  })

  it('moves between weeks', async () => {
    renderPlanner()
    await waitFor(mondayCard)

    fireEvent.click(screen.getByRole('button', { name: text.planner.nextWeek }))

    await waitFor(() => expect(api.mealPlan).toHaveBeenLastCalledWith('2026-12-07'))
    expect(screen.getByRole('button', { name: text.planner.thisWeek })).toBeTruthy()
  })
})
