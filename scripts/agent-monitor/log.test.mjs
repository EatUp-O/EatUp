import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { appendEvent, monitorPaths, readRecentEvents } from './log.mjs'

function tempPaths() {
  return monitorPaths({}, fs.mkdtempSync(join(tmpdir(), 'agent-log-')))
}

function throwMissing() {
  throw Object.assign(new Error('gone'), { code: 'ENOENT' })
}

describe('appendEvent', () => {
  it('appends lines that readRecentEvents reads back', () => {
    const paths = tempPaths()
    appendEvent({ ev: 'Stop' }, paths)
    appendEvent({ ev: 'SessionEnd' }, paths)
    assert.deepEqual(readRecentEvents(paths), [{ ev: 'Stop' }, { ev: 'SessionEnd' }])
  })

  it('still appends when another hook rotated the log first', () => {
    const paths = tempPaths()
    const racingFs = { ...fs, statSync: () => ({ size: 10 * 1024 * 1024 }), renameSync: throwMissing }
    appendEvent({ ev: 'Stop' }, paths, racingFs)
    assert.deepEqual(readRecentEvents(paths), [{ ev: 'Stop' }])
  })

  it('keeps the folder and log private to the owner', { skip: process.platform === 'win32' }, () => {
    const paths = tempPaths()
    appendEvent({ ev: 'Stop' }, paths)
    assert.equal(fs.statSync(paths.dir).mode & 0o777, 0o700)
    assert.equal(fs.statSync(paths.log).mode & 0o777, 0o600)
  })
})

describe('readRecentEvents', () => {
  it('reads no events before the first hook ran', () => {
    assert.deepEqual(readRecentEvents(tempPaths()), [])
  })

  it('reads no events when the log disappears between stat and open', () => {
    const racingFs = { ...fs, statSync: () => ({ size: 100 }), openSync: throwMissing }
    assert.deepEqual(readRecentEvents(tempPaths(), racingFs), [])
  })
})
