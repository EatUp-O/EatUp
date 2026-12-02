import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { WAITING_FOR_USER } from './event.mjs'
import { COOKING_IDLE_AFTER_MS, FORGET_AFTER_MS, HIDE_SUBAGENT_AFTER_MS, IDLE_AFTER_MS, describeEvent, recentTimeline, reduceEvents } from './reducer.mjs'

const START_MS = Date.parse('2026-12-02T10:00:00.000Z')

function at(seconds, fields) {
  return { t: new Date(START_MS + seconds * 1000).toISOString(), sid: 's1', ...fields }
}

function onlySession(events, nowMs = START_MS + 60_000) {
  const sessions = reduceEvents(events, nowMs)
  assert.equal(sessions.length, 1)
  return sessions[0]
}

describe('reduceEvents', () => {
  it('starts a new session napping', () => {
    const session = onlySession([at(0, { ev: 'SessionStart', src: 'startup' })])
    assert.equal(session.state, 'napping')
  })

  it('shows a running tool as cooking with that tool', () => {
    const session = onlySession([at(0, { ev: 'UserPromptSubmit' }), at(5, { ev: 'PreToolUse', tool: 'Bash' })])
    assert.equal(session.state, 'cooking')
    assert.equal(session.tool, 'Bash')
    assert.equal(session.sinceMs, START_MS + 5000)
  })

  it('goes back to prepping when the tool is done', () => {
    const session = onlySession([at(0, { ev: 'PreToolUse', tool: 'Read' }), at(1, { ev: 'PostToolUse', tool: 'Read' })])
    assert.equal(session.state, 'prepping')
    assert.equal(session.tool, undefined)
  })

  it('rings the bell for a permission prompt with a generic notice', () => {
    const session = onlySession([at(0, { ev: 'PreToolUse', tool: 'Bash' }), at(1, { ev: 'Notification', ntype: 'permission_prompt' })])
    assert.equal(session.state, 'ringing')
    assert.equal(session.notice, 'Waiting for your permission')
  })

  it('rings the bell for every notification type that alerts the user', () => {
    for (const ntype of Object.keys(WAITING_FOR_USER)) {
      assert.equal(onlySession([at(0, { ev: 'Stop' }), at(1, { ev: 'Notification', ntype })]).state, 'ringing', ntype)
    }
  })

  it('rings the bell for an idle prompt', () => {
    const session = onlySession([at(0, { ev: 'Stop' }), at(60, { ev: 'Notification', ntype: 'idle_prompt' })], START_MS + 120_000)
    assert.equal(session.state, 'ringing')
  })

  it('ignores notifications that do not need the user', () => {
    const session = onlySession([at(0, { ev: 'Stop' }), at(1, { ev: 'Notification', ntype: 'auth_success' })])
    assert.equal(session.state, 'plated')
  })

  it('plates a finished turn', () => {
    const session = onlySession([at(0, { ev: 'UserPromptSubmit' }), at(9, { ev: 'Stop' })])
    assert.equal(session.state, 'plated')
  })

  it('naps after a long quiet spell without a Stop', () => {
    const session = onlySession([at(0, { ev: 'UserPromptSubmit' })], START_MS + IDLE_AFTER_MS + 1)
    assert.equal(session.state, 'napping')
  })

  it('keeps cooking through a long tool run', () => {
    const session = onlySession([at(0, { ev: 'PreToolUse', tool: 'Bash' })], START_MS + COOKING_IDLE_AFTER_MS - 1)
    assert.equal(session.state, 'cooking')
  })

  it('naps when a tool has been quiet for half an hour, as after an interrupt', () => {
    const session = onlySession([at(0, { ev: 'PreToolUse', tool: 'Bash' })], START_MS + COOKING_IDLE_AFTER_MS)
    assert.equal(session.state, 'napping')
    assert.equal(session.tool, undefined)
  })

  it('removes a session when it ends, with its subagents', () => {
    const sessions = reduceEvents(
      [at(0, { ev: 'SessionStart' }), at(1, { ev: 'SubagentStart', aid: 'a1', atype: 'Explore' }), at(2, { ev: 'SessionEnd', reason: 'other' })],
      START_MS + 10_000,
    )
    assert.deepEqual(sessions, [])
  })

  it('forgets sessions silent for half a day', () => {
    assert.deepEqual(reduceEvents([at(0, { ev: 'Stop' })], START_MS + FORGET_AFTER_MS), [])
  })

  it('takes the task from the branch name', () => {
    const session = onlySession([at(0, { ev: 'SessionStart', branch: 'agent/task-13.4-planner-ui', dir: 'EatUp' })])
    assert.equal(session.task, 'TASK-13.4')
    assert.equal(session.branch, 'agent/task-13.4-planner-ui')
    assert.equal(session.project, 'EatUp')
  })

  it('nests subagents under their session and tracks their own tools', () => {
    const session = onlySession([
      at(0, { ev: 'PreToolUse', tool: 'Agent' }),
      at(1, { ev: 'SubagentStart', aid: 'a1', atype: 'Explore' }),
      at(2, { ev: 'PreToolUse', aid: 'a1', atype: 'Explore', tool: 'Grep' }),
    ])
    assert.equal(session.state, 'cooking')
    assert.equal(session.tool, 'Agent')
    assert.equal(session.agentType, undefined)
    assert.equal(session.subagents.length, 1)
    assert.equal(session.subagents[0].agentType, 'Explore')
    assert.equal(session.subagents[0].state, 'cooking')
    assert.equal(session.subagents[0].tool, 'Grep')
  })

  it('hides a plated subagent after a while', () => {
    const events = [at(0, { ev: 'SubagentStart', aid: 'a1' }), at(1, { ev: 'SubagentStop', aid: 'a1' })]
    assert.equal(onlySession(events, START_MS + 5000).subagents[0].state, 'plated')
    assert.deepEqual(onlySession(events, START_MS + 1000 + HIDE_SUBAGENT_AFTER_MS).subagents, [])
  })

  it('lists the most recently active session first', () => {
    const sessions = reduceEvents([at(0, { ev: 'Stop' }), at(1, { ev: 'Stop', sid: 's2' })], START_MS + 5000)
    assert.deepEqual(sessions.map((session) => session.sessionId), ['s2', 's1'])
  })

  it('orders events by time, not by log line', () => {
    const session = onlySession([at(2, { ev: 'PostToolUse', tool: 'Read' }), at(1, { ev: 'PreToolUse', tool: 'Read' })])
    assert.equal(session.state, 'prepping')
  })

  it('skips malformed events', () => {
    const sessions = reduceEvents([null, { ev: 'Stop' }, { sid: 's1', ev: 'Stop', t: 'not a date' }], START_MS)
    assert.deepEqual(sessions, [])
  })

  it('does not change its input', () => {
    const events = [at(0, { ev: 'PreToolUse', tool: 'Bash' })]
    const copy = structuredClone(events)
    reduceEvents(events, START_MS + IDLE_AFTER_MS * 2)
    assert.deepEqual(events, copy)
  })
})

describe('timeline', () => {
  it('describes a subagent tool call with task and agent type', () => {
    const line = describeEvent(at(0, { ev: 'PreToolUse', tool: 'Grep', aid: 'a1', atype: 'Explore', branch: 'agent/task-7-x' }))
    assert.equal(line.who, 'TASK-7 › Explore')
    assert.equal(line.text, 'started Grep')
  })

  it('lists the newest events first, limited', () => {
    const lines = recentTimeline([at(0, { ev: 'Stop' }), at(1, { ev: 'UserPromptSubmit' }), at(2, { ev: 'PreToolUse', tool: 'Edit' })], 2)
    assert.deepEqual(lines.map((line) => line.text), ['started Edit', 'got an order'])
  })
})
