export const updateCheckInterval = 60 * 60 * 1000

export type UpdatableApp = { update: () => Promise<unknown> }
type Page = EventTarget & { readonly visibilityState: DocumentVisibilityState }

/**
 * Looks for a new version whenever the app comes back into view and every hour while it stays open. A home-screen app
 * on iPhone resumes instead of reloading, so the browser's own look on page load can miss a release for days.
 * The service worker then installs the new version and reloads the app. Returns a function that stops looking.
 */
export function keepAppUpdated(registration: UpdatableApp, page: Page = document): () => void {
  const lookForNewVersion = () => {
    if (page.visibilityState !== 'visible') return
    // Offline or a sleeping server: the app keeps running as it is and the next look tries again.
    registration.update().catch(() => {})
  }
  page.addEventListener('visibilitychange', lookForNewVersion)
  const timer = setInterval(lookForNewVersion, updateCheckInterval)
  return () => {
    page.removeEventListener('visibilitychange', lookForNewVersion)
    clearInterval(timer)
  }
}
