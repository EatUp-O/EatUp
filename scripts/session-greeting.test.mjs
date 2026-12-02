import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { OPENERS, undimmedOnItsOwnLine, greeting, readyTaskCount } from './session-greeting.mjs'

describe('readyTaskCount', () => {
  it('counts the ready tasks still to do', () => {
    const tasks = [{ status: 'To Do' }, { status: 'To Do' }, { status: 'In Progress' }]
    const run = () => ({ status: 0, stdout: JSON.stringify({ tasks }) })
    assert.equal(readyTaskCount(run), 2)
  })

  // On Windows the arguments go through a shell, which would split one with a space in it.
  it('passes backlog no argument with a space in it', () => {
    let passed = []
    readyTaskCount((args) => ((passed = args), { status: 0, stdout: '{"tasks":[]}' }))
    assert.ok(passed.length > 0)
    assert.ok(passed.every((arg) => !/\s/.test(arg)), passed.join(' | '))
  })

  it('is unknown when backlog fails or prints something else', () => {
    assert.equal(readyTaskCount(() => ({ status: 1, stdout: '' })), undefined)
    assert.equal(readyTaskCount(() => ({ status: 0, stdout: 'not json' })), undefined)
  })
})

describe('greeting', () => {
  it('opens with a hello, then the ready tasks, the loop, the kitchen and the phone tip', () => {
    const [opener, ready, loop, kitchen, phone] = greeting(3, () => 0).split('\n')
    assert.equal(opener, OPENERS[0])
    assert.match(ready, /3 orders are on the rail, prepped and ready-for-agent/)
    assert.match(loop, /\/loop 15m \/agent-run/)
    assert.match(kitchen, /http:\/\/localhost:5090/)
    assert.match(phone, /Remote Control/)
  })

  it('picks every opener somewhere in the random range', () => {
    const openers = [0, 0.3, 0.6, 0.99].map((value) => greeting(1, () => value).split('\n')[0])
    assert.deepEqual(openers, OPENERS)
  })

  it('uses the singular for one task and says when there are none', () => {
    assert.match(greeting(1), /1 order is on the rail/)
    assert.match(greeting(0), /No orders on the rail/)
  })

  it('says when the tasks could not be counted', () => {
    assert.match(greeting(undefined), /couldn't count/)
  })
})

describe('undimmedOnItsOwnLine', () => {
  it('starts on a new line and undims every line in the terminal text colour', () => {
    const lines = undimmedOnItsOwnLine('one\ntwo').split('\n')
    assert.deepEqual(lines, ['', '\x1b[22;39mone\x1b[0m', '\x1b[22;39mtwo\x1b[0m'])
  })
})
