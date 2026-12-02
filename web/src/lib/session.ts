import { ApiError, type Account, type AuthConfig } from '../api'

const signedOutKey = 'eatup.signedOut'

export type SessionApi = {
  me: () => Promise<Account>
  config: () => Promise<AuthConfig>
  demo: () => Promise<unknown>
}

/**
 * Who is signed in, or null for the login page. Locally the server may offer the demo account: the app signs in as it,
 * unless the user logged out on this device, so logging out stays logged out.
 */
export async function signedInAccount(auth: SessionApi): Promise<Account | null> {
  const account = await accountOrNull(auth)
  if (account || loggedOutHere()) return account

  const config = await auth.config()
  if (!config.demoAutoSignIn) return null
  await auth.demo()
  return auth.me()
}

/** Remembered per device, so the demo doesn't sign the user back in after they log out. */
export function rememberLoggedOut() {
  setFlag(true)
}

export function forgetLoggedOut() {
  setFlag(false)
}

async function accountOrNull(auth: SessionApi): Promise<Account | null> {
  try {
    return await auth.me()
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

// Storage can be blocked (private mode); then the device simply doesn't remember the log-out.
function loggedOutHere(): boolean {
  try {
    return globalThis.localStorage?.getItem(signedOutKey) === '1'
  } catch {
    return false
  }
}

function setFlag(on: boolean) {
  try {
    if (on) globalThis.localStorage?.setItem(signedOutKey, '1')
    else globalThis.localStorage?.removeItem(signedOutKey)
  } catch {
    // Not remembered on this device.
  }
}
