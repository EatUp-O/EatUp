import { describe, expect, it, vi } from 'vitest'
import type { Language, Profile } from '../api'
import { syncDeviceSettings, type DeviceProfileSync } from './profileSync'

const oldAccountProfile = { timeZone: 'UTC', language: null } as Profile

function deviceSync(load: () => Promise<Profile>) {
  return {
    load,
    save: vi.fn<DeviceProfileSync['save']>(async (changes) => ({ ...oldAccountProfile, ...changes }) as Profile),
    applyLanguage: vi.fn<(language: Language) => void>(),
    deviceTimeZone: 'Europe/Oslo',
    deviceLanguage: () => 'Norwegian' as Language,
  } satisfies DeviceProfileSync
}

describe('syncDeviceSettings', () => {
  it("saves this device's time zone and language", async () => {
    const sync = deviceSync(async () => oldAccountProfile)

    const saved = await syncDeviceSettings(sync, new AbortController().signal)

    expect(sync.save).toHaveBeenCalledWith({ timeZone: 'Europe/Oslo', language: 'Norwegian' })
    expect(saved?.timeZone).toBe('Europe/Oslo')
  })

  it('writes nothing when the account changes while the old profile loads', async () => {
    const accountChange = new AbortController()
    const sync = deviceSync(async () => {
      accountChange.abort()
      return oldAccountProfile
    })

    expect(await syncDeviceSettings(sync, accountChange.signal)).toBeNull()
    expect(sync.save).not.toHaveBeenCalled()
    expect(sync.applyLanguage).not.toHaveBeenCalled()
  })

  it('hands back nothing to show when the account changes while saving', async () => {
    const accountChange = new AbortController()
    const sync = deviceSync(async () => oldAccountProfile)
    sync.save.mockImplementation(async (changes) => {
      accountChange.abort()
      return { ...oldAccountProfile, ...changes } as Profile
    })

    expect(await syncDeviceSettings(sync, accountChange.signal)).toBeNull()
  })
})
