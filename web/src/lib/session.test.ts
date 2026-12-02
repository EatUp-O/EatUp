// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, type Account, type AuthConfig } from '../api'
import { forgetLoggedOut, rememberLoggedOut, signedInAccount, type SessionApi } from './session'

const demo: Account = { email: 'demo@eatup.local' }
const config = (demoAutoSignIn: boolean): AuthConfig => ({ googleClientId: null, signUpsEnabled: true, demoAutoSignIn })

function fakeAuth({ signedIn, demoAutoSignIn }: { signedIn: boolean; demoAutoSignIn: boolean }) {
  let session = signedIn
  const auth = {
    me: vi.fn<SessionApi['me']>(async () => {
      if (!session) throw new ApiError('Unauthorized', 401)
      return demo
    }),
    config: vi.fn<SessionApi['config']>(async () => config(demoAutoSignIn)),
    demo: vi.fn<SessionApi['demo']>(async () => {
      session = true
    }),
  } satisfies SessionApi
  return auth
}

describe('signedInAccount', () => {
  afterEach(() => forgetLoggedOut())

  it('returns the signed-in account without touching the demo', async () => {
    const auth = fakeAuth({ signedIn: true, demoAutoSignIn: true })

    expect(await signedInAccount(auth)).toEqual(demo)
    expect(auth.demo).not.toHaveBeenCalled()
  })

  it('signs in as the demo when the server offers it', async () => {
    const auth = fakeAuth({ signedIn: false, demoAutoSignIn: true })

    expect(await signedInAccount(auth)).toEqual(demo)
    expect(auth.demo).toHaveBeenCalledOnce()
  })

  it('shows the login page when the server offers no demo', async () => {
    const auth = fakeAuth({ signedIn: false, demoAutoSignIn: false })

    expect(await signedInAccount(auth)).toBeNull()
    expect(auth.demo).not.toHaveBeenCalled()
  })

  it('stays logged out after the user logs out, until they sign in again', async () => {
    rememberLoggedOut()
    const auth = fakeAuth({ signedIn: false, demoAutoSignIn: true })

    expect(await signedInAccount(auth)).toBeNull()
    expect(auth.demo).not.toHaveBeenCalled()

    forgetLoggedOut()
    expect(await signedInAccount(auth)).toEqual(demo)
  })

  it('passes on errors other than not signed in, such as being offline', async () => {
    const auth = { ...fakeAuth({ signedIn: false, demoAutoSignIn: true }), me: vi.fn<SessionApi['me']>(async () => Promise.reject(new Error('offline'))) }

    await expect(signedInAccount(auth)).rejects.toThrow('offline')
  })
})
