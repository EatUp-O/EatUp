import type { Language, Profile } from '../api'

/**
 * What the device should write back to the profile on start-up: the browser's time zone, and the
 * device's language only until one is chosen. After that the profile's language wins, so every
 * device (and the daily notification) uses the same one.
 */
export function profileChanges(profile: Profile, browserTimeZone: string, deviceLanguage: Language): Partial<Profile> {
  return {
    ...(profile.timeZone !== browserTimeZone && { timeZone: browserTimeZone }),
    ...(profile.language === null && { language: deviceLanguage }),
  }
}

export type DeviceProfileSync = {
  load: () => Promise<Profile>
  save: (changes: Partial<Profile>) => Promise<Profile>
  applyLanguage: (language: Language) => void
  deviceTimeZone: string
  deviceLanguage: () => Language
}

/**
 * Writes this device's settings to the signed-in profile and returns the saved profile, or null when nothing needed
 * saving or the account changed meanwhile: then nothing read from the old account is written or shown.
 */
export async function syncDeviceSettings(sync: DeviceProfileSync, accountChanged: AbortSignal): Promise<Profile | null> {
  const profile = await sync.load()
  if (accountChanged.aborted) return null
  if (profile.language) sync.applyLanguage(profile.language)

  const changes = profileChanges(profile, sync.deviceTimeZone, sync.deviceLanguage())
  if (Object.keys(changes).length === 0) return null
  const saved = await sync.save(changes)
  return accountChanged.aborted ? null : saved
}
