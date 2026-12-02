import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { browserCommand, shouldOpenKitchen, startDetached } from './open-kitchen.mjs'

describe('shouldOpenKitchen', () => {
  it('opens the kitchen when it is not running yet', () => {
    assert.equal(shouldOpenKitchen(false, {}), true)
  })

  it('leaves a running kitchen alone', () => {
    assert.equal(shouldOpenKitchen(true, {}), false)
  })

  it('stays closed when the developer turned it off', () => {
    assert.equal(shouldOpenKitchen(false, { EATUP_KITCHEN: 'off' }), false)
  })
})

describe('browserCommand', () => {
  const url = 'http://localhost:5090'

  it('uses open on macOS, the URL handler on Windows and xdg-open elsewhere', () => {
    assert.deepEqual(browserCommand('darwin', url), { file: 'open', args: [url] })
    assert.deepEqual(browserCommand('win32', url), { file: 'rundll32', args: ['url.dll,FileProtocolHandler', url] })
    assert.deepEqual(browserCommand('linux', url), { file: 'xdg-open', args: [url] })
  })
})

describe('startDetached', () => {
  it('skips quietly when the program is missing, such as xdg-open on a server', async () => {
    startDetached('eatup-no-such-browser-opener', [])
    await new Promise((resolve) => setTimeout(resolve, 300))
  })
})
