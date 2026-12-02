import { expect, test as setup } from '@playwright/test'
import { signedInState } from './signed-in'

// The test API runs in Development, where the demo account signs in without a password; every test then starts signed in.
setup('sign in as the demo account', async ({ request }) => {
  expect((await request.post('/api/auth/demo', { headers: { 'X-EatUp': '1' } })).status()).toBe(204)
  await request.storageState({ path: signedInState })
})
