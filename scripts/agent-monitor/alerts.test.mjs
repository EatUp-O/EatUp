import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { REPEAT_MS, alertFromOptions, claimAlert, desktopCommand, ntfyRequest, parseArgs } from './alerts.mjs'

const ALERT = { title: 'PR #7 ready', message: 'TASK-7 "quotes" & ümlauts', url: 'https://github.com/o/r/pull/7' }

describe('parseArgs', () => {
  it('reads title, message, url and key', () => {
    assert.deepEqual(parseArgs(['--title', 'T', '--message', 'M', '--url', 'https://x', '--key', 'k']), { title: 'T', message: 'M', url: 'https://x', key: 'k' })
  })

  it('ignores unknown flags and a flag without a value', () => {
    assert.deepEqual(parseArgs(['--other', 'x', '--title']), {})
  })
})

describe('alertFromOptions', () => {
  it('fills in defaults and drops a non-web url', () => {
    assert.deepEqual(alertFromOptions({ url: 'javascript:alert(1)' }), { title: 'EatUp agents', message: 'Your turn', url: undefined, key: 'EatUp agents\nYour turn\n' })
  })

  it('keys an alert by its text and link unless given a key', () => {
    assert.equal(alertFromOptions({ title: 'PR #7 ready', message: 'm', url: 'https://x/7' }).key, 'PR #7 ready\nm\nhttps://x/7')
    assert.equal(alertFromOptions({ title: 't', key: 's1:permission_prompt' }).key, 's1:permission_prompt')
  })

  it('flattens whitespace', () => {
    assert.equal(alertFromOptions({ title: ' a\n b ' }).title, 'a b')
  })
})

describe('claimAlert', () => {
  const NOW = Math.floor(Date.now() / REPEAT_MS) * REPEAT_MS

  function alertsDir() {
    return join(fs.mkdtempSync(join(tmpdir(), 'agent-alerts-')), 'alerts')
  }

  it('claims an alert once within the repeat window', () => {
    const dir = alertsDir()
    assert.equal(claimAlert(dir, 'k', NOW), true)
    assert.equal(claimAlert(dir, 'k', NOW + 1000), false)
  })

  it('always lets a different alert through', () => {
    const dir = alertsDir()
    assert.equal(claimAlert(dir, 's1:permission_prompt', NOW), true)
    assert.equal(claimAlert(dir, 's2:permission_prompt', NOW), true)
    assert.equal(claimAlert(dir, 'PR #7 ready', NOW), true)
  })

  it('claims the same alert again once its marker is stale', () => {
    const dir = alertsDir()
    claimAlert(dir, 'k', NOW)
    assert.equal(claimAlert(dir, 'k', NOW + REPEAT_MS + 1000), true)
    assert.equal(claimAlert(dir, 'k', NOW + REPEAT_MS + 2000), false)
  })

  it('lets only one of two racing processes claim an expired alert', () => {
    const dir = alertsDir()
    claimAlert(dir, 'k', NOW)
    assert.equal(claimAlert(dir, 'k', NOW + REPEAT_MS + 1000), true)
    const sawOldMarkerFs = { ...fs, statSync: (path, ...rest) => ({ ...fs.statSync(path, ...rest), mtimeMs: NOW }) }
    assert.equal(claimAlert(dir, 'k', NOW + REPEAT_MS + 1500, sawOldMarkerFs), false)
  })

  it('clears markers from earlier windows', () => {
    const dir = alertsDir()
    claimAlert(dir, 'k', NOW)
    claimAlert(dir, 'k', NOW + REPEAT_MS * 3)
    assert.equal(fs.readdirSync(dir).length, 1)
  })

  it('keeps the markers private to the owner', { skip: process.platform === 'win32' }, () => {
    const dir = alertsDir()
    claimAlert(dir, 'k', NOW)
    assert.equal(fs.statSync(dir).mode & 0o777, 0o700)
    assert.equal(fs.statSync(join(dir, fs.readdirSync(dir)[0])).mode & 0o777, 0o600)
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
