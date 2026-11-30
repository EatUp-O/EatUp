import { describe, expect, it } from 'vitest'
import type { Ingredient, Item } from '../api'
import { formExpiryDate, sentExpiryEstimated, suggestedExpiryDate } from './expiryEstimate'

const estimatedMilk = { expiryDate: '2026-12-03', expiryEstimated: true } as Item
const enteredMilk = { expiryDate: '2026-12-03', expiryEstimated: false } as Item
const pasta: Ingredient = {
  key: 'pasta', name: 'Pasta', aliases: [], category: 'Dry goods', allergens: [], animal: 'None',
  shelfLifeDays: { Cupboard: 365 }, openedShelfLifeDays: null, expiryKind: 'BestBefore',
}

describe('suggestedExpiryDate', () => {
  it('suggests today plus the typical shelf life for the place', () => {
    expect(suggestedExpiryDate(pasta, 'Cupboard', '2026-11-30')).toBe('2027-11-30')
  })

  it('suggests nothing when the food has no shelf life for the place', () => {
    expect(suggestedExpiryDate(pasta, 'Fridge', '2026-11-30')).toBe('')
  })

  it('suggests nothing for a food the catalogue doesn’t know', () => {
    expect(suggestedExpiryDate(undefined, 'Fridge', '2026-11-30')).toBe('')
  })
})

describe('formExpiryDate', () => {
  it('shows the suggestion until the user sets a date, so a scan that resets the date gets it back for the same food', () => {
    expect(formExpiryDate('', false, pasta, 'Cupboard', '2026-11-30')).toBe('2027-11-30')
  })

  it('drops a date the user hasn’t set once it no longer fits the food or place', () => {
    expect(formExpiryDate('2027-11-30', false, pasta, 'Fridge', '2026-11-30')).toBe('')
  })

  it('keeps the date the user set, whatever the catalogue suggests', () => {
    expect(formExpiryDate('2026-12-24', true, pasta, 'Cupboard', '2026-11-30')).toBe('2026-12-24')
    expect(formExpiryDate('', true, pasta, 'Cupboard', '2026-11-30')).toBe('')
  })
})

describe('sentExpiryEstimated', () => {
  it('counts a new item’s untouched suggestion as estimated, and a typed date as entered', () => {
    expect(sentExpiryEstimated(undefined, '2026-12-03', false, false)).toBe(true)
    expect(sentExpiryEstimated(undefined, '2026-12-03', true, false)).toBe(false)
  })

  it('leaves a new item without a date to the backend, which estimates it anyway', () => {
    expect(sentExpiryEstimated(undefined, '', false, false)).toBe(false)
  })

  it('keeps a stored estimate until the date changes', () => {
    expect(sentExpiryEstimated(estimatedMilk, '2026-12-03', true, false)).toBe(true)
    expect(sentExpiryEstimated(estimatedMilk, '2026-12-05', true, false)).toBe(false)
  })

  it('counts a date the user edited or confirmed as entered, even when it ends up the same', () => {
    expect(sentExpiryEstimated(estimatedMilk, '2026-12-03', true, true)).toBe(false)
    expect(sentExpiryEstimated(undefined, '2026-12-03', true, true)).toBe(false)
  })

  it('never turns an entered date into an estimate', () => {
    expect(sentExpiryEstimated(enteredMilk, '2026-12-03', true, false)).toBe(false)
  })
})
