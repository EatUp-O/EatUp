import type { MealPlan } from '../api'
import { addDays, fromIsoDate } from './dates'

const daysInWeek = 7

/** The Monday of the date's week, as the API's meal plans count weeks. */
export function weekStart(isoDate: string): string {
  const daysSinceMonday = (fromIsoDate(isoDate).getDay() + 6) % daysInWeek
  return addDays(isoDate, -daysSinceMonday)
}

export function weekDays(monday: string): string[] {
  return Array.from({ length: daysInWeek }, (_, day) => addDays(monday, day))
}

export type FeedbackState = 'empty' | 'feedback' | 'notChecked' | 'balanced'

/**
 * What the feedback card can honestly say. Only recipes still in the catalogue (those with a title) carry nutrition
 * facts, so a week of free text gets no verdict rather than a "balanced" one.
 */
export function feedbackState(plan: MealPlan): FeedbackState {
  if (plan.meals.length === 0) return 'empty'
  if (plan.feedback.length > 0) return 'feedback'
  if (!plan.meals.some((m) => m.recipeTitle !== null)) return 'notChecked'
  return 'balanced'
}
