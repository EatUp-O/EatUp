import type { Ingredient, Item, StorageLocation } from '../api'
import { addDays } from './dates'

/** Today plus the food's typical shelf life in that place, or '' when the catalogue has none to suggest. */
export function suggestedExpiryDate(match: Ingredient | undefined, location: StorageLocation, today: string): string {
  const days = match?.shelfLifeDays[location]
  if (days === undefined) return ''
  return addDays(today, days)
}

/** The form's date: the one the user set, or until they set one, the current suggestion for the food and place. */
export function formExpiryDate(
  enteredDate: string, expiryTouched: boolean, match: Ingredient | undefined, location: StorageLocation, today: string,
): string {
  if (expiryTouched) return enteredDate
  return suggestedExpiryDate(match, location, today)
}

/**
 * Whether the form's date is a shelf-life estimate: a new item's untouched suggestion, or an existing item's estimate
 * until the user edits the date (even back to the same day) or confirms it matches the package. A new item without a
 * date is left to the backend, which estimates it anyway.
 */
export function sentExpiryEstimated(
  existing: Item | undefined, expiryDate: string, expiryTouched: boolean, dateConfirmed: boolean,
): boolean {
  if (dateConfirmed) return false
  if (existing) return existing.expiryEstimated && expiryDate === existing.expiryDate
  return !expiryTouched && expiryDate !== ''
}
