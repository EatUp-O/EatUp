import { describe, expect, it } from 'vitest'
import { accountChanged } from './accountChange'

describe('accountChanged', () => {
  it('is no change while the first answer is still loading', () => {
    expect(accountChanged(undefined, 'a@example.com')).toBe(false)
    expect(accountChanged('a@example.com', undefined)).toBe(false)
  })

  it('is no change when the same account is still signed in', () => {
    expect(accountChanged('a@example.com', 'a@example.com')).toBe(false)
    expect(accountChanged(null, null)).toBe(false)
  })

  it('is a change when another tab logs out or switches accounts', () => {
    expect(accountChanged('a@example.com', null)).toBe(true)
    expect(accountChanged('a@example.com', 'b@example.com')).toBe(true)
    expect(accountChanged(null, 'b@example.com')).toBe(true)
  })
})
