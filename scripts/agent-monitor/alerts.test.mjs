import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { alertFromOptions, decideNotification, desktopCommand, ntfyRequest, parseArgs } from './alerts.mjs'

const ALERT = { title: 'PR #7 ready', message: 'TASK-7 "quotes" & ümlauts', url: 'https://github.com/o/r/pull/7' }

describe('parseArgs', () => {
  it('reads title, message and url', () => {
    assert.deepEqual(parseArgs(['--title', 'T', '--message', 'M', '--url', 'https://x']), { title: 'T', message: 'M', url: 'https://x' })
  })

  it('ignores unknown flags and a flag without a value', () => {
    assert.deepEqual(parseArgs(['--other', 'x', '--title']), {})
  })
})

describe('alertFromOptions', () => {
  it('fills in defaults and drops a non-web url', () => {
    assert.deepEqual(alertFromOptions({ url: 'javascript:alert(1)' }), { title: 'EatUp agents', message: 'Your turn', url: undefined })
  })

  it('flattens whitespace', () => {
    assert.equal(alertFromOptions({ title: ' a\n b ' }).title, 'a b')
  })
})

describe('decideNotification', () => {
  const NOW = 1_000_000_000

  it('sends the first alert and remembers it', () => {
    const decision = decideNotification({}, 'k', NOW)
    assert.equal(decision.send, true)
    assert.deepEqual(decision.state, { lastSentMs: NOW, sent: { k: NOW } })
  })

  it('drops any alert during a burst', () => {
    const { state } = decideNotification({}, 'k', NOW)
    assert.equal(decideNotification(state, 'other', NOW + 5_000).send, false)
  })

  it('repeats the same alert only after a few minutes', () => {
    const { state } = decideNotification({}, 'k', NOW)
    assert.equal(decideNotification(state, 'k', NOW + 60_000).send, false)
    assert.equal(decideNotification(state, 'k', NOW + 5 * 60_000).send, true)
  })

  it('lets a different alert through after the burst', () => {
    const { state } = decideNotification({}, 'k', NOW)
    assert.equal(decideNotification(state, 'other', NOW + 11_000).send, true)
  })
})

describe('desktopCommand', () => {
  it('passes text to osascript as arguments on macOS', () => {
    const command = desktopCommand('darwin', ALERT)
    assert.equal(command.file, 'osascript')
    assert.deepEqual(command.args.slice(-2), [ALERT.title, ALERT.message])
    assert.equal(command.args.filter((arg) => arg.includes(ALERT.message)).length, 1)
  })

  it('passes text to the PowerShell toast through env vars on Windows', () => {
    const command = desktopCommand('win32', ALERT)
    assert.equal(command.file, 'powershell.exe')
    assert.deepEqual(command.env, { EATUP_ALERT_TITLE: ALERT.title, EATUP_ALERT_MESSAGE: ALERT.message })
    assert.ok(!command.args.join(' ').includes(ALERT.message))
  })
})

describe('ntfyRequest', () => {
  it('sends nothing without a topic', () => {
    assert.equal(ntfyRequest(undefined, ALERT), null)
    assert.equal(ntfyRequest('', ALERT), null)
  })

  it('refuses a topic that could change the address', () => {
    assert.equal(ntfyRequest('../x', ALERT), null)
  })

  it('publishes title, message and click link as JSON', () => {
    const request = ntfyRequest('eatup-x7k2', ALERT)
    assert.equal(request.url, 'https://ntfy.sh/')
    assert.equal(request.init.method, 'POST')
    assert.deepEqual(JSON.parse(request.init.body), { topic: 'eatup-x7k2', title: ALERT.title, message: ALERT.message, tags: ['bell'], click: ALERT.url })
  })

  it('leaves out the click link when there is none', () => {
    const request = ntfyRequest('eatup-x7k2', { ...ALERT, url: undefined })
    assert.equal('click' in JSON.parse(request.init.body), false)
  })
})
