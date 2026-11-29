import { describe, expect, it } from 'vitest'
import { en } from '../i18n/en'
import { kitchenRows } from './kitchenRows'

describe('kitchenRows', () => {
  // en.ts must name every urgency, so its keys are the full list the API can send.
  it('places every urgency in exactly one row, so no food is left off the kitchen', () => {
    expect(kitchenRows.flat().sort()).toEqual(Object.keys(en.urgency).sort())
  })

  it('puts the food to eat first and the clean-up groups after it', () => {
    expect(kitchenRows).toEqual([['Today', 'Soon', 'Later'], ['Expired', 'CheckPackage']])
  })
})
