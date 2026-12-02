import assert from 'node:assert/strict'
import fs from 'node:fs'
import { describe, it } from 'node:test'

const settings = JSON.parse(fs.readFileSync(new URL('../../.claude/settings.json', import.meta.url), 'utf8'))
const EVENTS = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'Notification', 'SubagentStart', 'SubagentStop', 'Stop', 'SessionEnd']
const MONITOR_HOOK = { type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/scripts/agent-monitor/hook.mjs"', async: true, timeout: 10 }

describe('.claude/settings.json', () => {
  it('runs the monitor hook in the background for every event, as a plain command string', () => {
    assert.deepEqual(Object.keys(settings.hooks).sort(), [...EVENTS].sort())
    for (const event of EVENTS) assert.deepEqual(settings.hooks[event], [{ hooks: [MONITOR_HOOK] }], event)
  })
})
