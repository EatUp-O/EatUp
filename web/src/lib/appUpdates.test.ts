import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { keepAppUpdated, updateCheckInterval, type UpdatableApp } from './appUpdates'

function fakePage(visibilityState: DocumentVisibilityState) {
  const page = Object.assign(new EventTarget(), { visibilityState })
  const turn = (state: DocumentVisibilityState) => {
    page.visibilityState = state
    page.dispatchEvent(new Event('visibilitychange'))
  }
  return { page, show: () => turn('visible'), hide: () => turn('hidden') }
}

const fakeRegistration = (update: UpdatableApp['update'] = async () => undefined) => ({
  update: vi.fn<UpdatableApp['update']>(update),
})

describe('keepAppUpdated', () => {
  let stop: () => void = () => {}

  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    stop()
    vi.useRealTimers()
  })

  it('looks for a new version when the app comes back into view', () => {
    const { page, hide, show } = fakePage('visible')
    const registration = fakeRegistration()
    stop = keepAppUpdated(registration, page)

    hide()
    expect(registration.update).not.toHaveBeenCalled()
    show()
    expect(registration.update).toHaveBeenCalledOnce()
  })

  it('looks every hour while the app stays open', () => {
    const registration = fakeRegistration()
    stop = keepAppUpdated(registration, fakePage('visible').page)

    vi.advanceTimersByTime(updateCheckInterval - 1)
    expect(registration.update).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(registration.update).toHaveBeenCalledOnce()
  })

  it('does not look while the app is hidden', () => {
    const registration = fakeRegistration()
    stop = keepAppUpdated(registration, fakePage('hidden').page)

    vi.advanceTimersByTime(updateCheckInterval * 3)
    expect(registration.update).not.toHaveBeenCalled()
  })

  it('keeps the app running as it is when a look fails, and looks again next time', async () => {
    vi.useRealTimers()
    const { page, hide, show } = fakePage('visible')
    // A plain function, not vi.fn: a mock watches how its promise settles, which would hide a failure nobody caught.
    let looks = 0
    const offline: UpdatableApp = {
      update: () => {
        looks++
        return Promise.reject(new TypeError('Failed to fetch'))
      },
    }
    stop = keepAppUpdated(offline, page)

    hide()
    show()
    // Vitest fails the run on a rejection nobody caught, so letting the failed look settle proves it was caught.
    await new Promise((resolve) => setTimeout(resolve, 0))
    hide()
    show()
    expect(looks).toBe(2)
  })
})
