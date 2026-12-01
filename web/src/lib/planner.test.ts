import { describe, expect, it } from 'vitest'
import type { MealPlan, PlannedMeal } from '../api'
import { feedbackState, weekDays, weekStart } from './planner'

describe('weekStart', () => {
  it('is the Monday on or before the date', () => {
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
    expect(weekStart('2026-12-01')).toBe('2026-11-30')
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // Sunday ends the week
  })

  it('crosses a year boundary', () => {
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
  })
})

describe('weekDays', () => {
  it('lists Monday to Sunday', () => {
    expect(weekDays('2026-11-30')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
  })
})

describe('feedbackState', () => {
  const meal = (recipeTitle: string | null): PlannedMeal =>
    ({ id: 1, date: '2026-11-30', slot: 'Dinner', recipeKey: recipeTitle && 'soup', recipeTitle, freeText: recipeTitle ? null : 'Soup', fastFood: false })
  const plan = (meals: PlannedMeal[], feedback: MealPlan['feedback'] = []): MealPlan => ({ weekStart: '2026-11-30', meals, feedback })

  it('asks for meals in an empty week', () => {
    expect(feedbackState(plan([]))).toBe('empty')
  })

  it('shows feedback when there is some', () => {
    expect(feedbackState(plan([meal(null)], [{ kind: 'FastFood', count: 3, swap: 0, suggestions: [] }]))).toBe('feedback')
  })

  it("doesn't call a week balanced when no meal could be checked", () => {
    expect(feedbackState(plan([meal(null), meal(null)]))).toBe('notChecked')
  })

  it("says only the recipes look balanced when some meals couldn't be checked", () => {
    expect(feedbackState(plan([meal('Lentil soup'), meal(null)]))).toBe('partlyChecked')
  })

  it('calls a week balanced when every meal is a checked recipe without feedback', () => {
    expect(feedbackState(plan([meal('Lentil soup'), meal('Salmon')]))).toBe('balanced')
  })
})
