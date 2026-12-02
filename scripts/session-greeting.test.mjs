import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { greeting, readyTaskCount } from './session-greeting.mjs'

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
  it('says hello, how many tasks are ready and how to start the loop', () => {
    const text = greeting(3)
    assert.match(text, /Hello! What do you want to do today\?/)
    assert.match(text, /3 tasks are marked ready-for-agent/)
    assert.match(text, /\/loop 15m \/agent-run/)
  })

  it('uses the singular for one task and says when there are none', () => {
    assert.match(greeting(1), /1 task is marked/)
    assert.match(greeting(0), /No tasks are marked/)
  })

  it('says when the tasks could not be counted', () => {
    assert.match(greeting(undefined), /couldn't count/)
  })
})
