import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { WAITING_FOR_USER, alertFor, readBranch, taskFromBranch, toEvent } from './event.mjs'

const NOW = new Date('2026-12-02T10:00:00.000Z')

describe('toEvent', () => {
  it('keeps names and never tool input, output or prompts', () => {
    const event = toEvent(
      {
        session_id: 's1',
        hook_event_name: 'PreToolUse',
        cwd: join('home', 'me', 'EatUp'),
        tool_name: 'Bash',
        tool_input: { command: 'cat secrets.txt' },
        tool_response: { stdout: 'secret' },
        prompt: 'private words',
        transcript_path: '/x.jsonl',
      },
      NOW,
      'agent/task-3-x',
    )
    assert.deepEqual(event, { t: NOW.toISOString(), sid: 's1', ev: 'PreToolUse', tool: 'Bash', dir: 'EatUp', branch: 'agent/task-3-x' })
  })

  it('keeps the notification type but never its message', () => {
    const event = toEvent({ session_id: 's1', hook_event_name: 'Notification', notification_type: 'idle_prompt', message: 'Edit ~/secret.txt?', title: 'x' }, NOW)
    assert.deepEqual(event, { t: NOW.toISOString(), sid: 's1', ev: 'Notification', ntype: 'idle_prompt' })
  })

  it('keeps subagent ids', () => {
    const event = toEvent({ session_id: 's1', hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'Explore' }, NOW)
    assert.equal(event.aid, 'a1')
    assert.equal(event.atype, 'Explore')
  })
})

describe('taskFromBranch', () => {
  it('reads task numbers, including subtasks', () => {
    assert.equal(taskFromBranch('agent/task-13.4-planner-ui'), 'TASK-13.4')
    assert.equal(taskFromBranch('agent/task-8-stats'), 'TASK-8')
  })

  it('returns nothing for other branches', () => {
    assert.equal(taskFromBranch('main'), undefined)
    assert.equal(taskFromBranch(undefined), undefined)
  })
})

describe('alertFor', () => {
  it('alerts with a generic text per type, named after the task', () => {
    const alert = alertFor({ ev: 'Notification', sid: 's1', ntype: 'permission_prompt', branch: 'agent/task-5-x' })
    assert.deepEqual(alert, { title: 'TASK-5 needs you', message: 'Waiting for your permission', key: 's1:permission_prompt' })
  })

  it('alerts on every notification type that waits for the user', () => {
    for (const ntype of Object.keys(WAITING_FOR_USER)) {
      assert.ok(alertFor({ ev: 'Notification', ntype, dir: 'EatUp' }), ntype)
    }
    assert.ok(alertFor({ ev: 'Notification', ntype: 'elicitation_dialog' }))
    assert.ok(alertFor({ ev: 'Notification', ntype: 'agent_needs_input' }))
  })

  it('stays quiet for anything else', () => {
    assert.equal(alertFor({ ev: 'Notification', ntype: 'auth_success' }), null)
    assert.equal(alertFor({ ev: 'Notification', ntype: 'toString' }), null)
    assert.equal(alertFor({ ev: 'Stop' }), null)
  })
})

describe('readBranch', () => {
  function tempRepo() {
    return fs.mkdtempSync(join(tmpdir(), 'agent-monitor-'))
  }

  it('reads the branch from a subfolder of a normal clone', () => {
    const root = tempRepo()
    fs.mkdirSync(join(root, '.git'))
    fs.writeFileSync(join(root, '.git', 'HEAD'), 'ref: refs/heads/agent/task-2-x\n')
    fs.mkdirSync(join(root, 'web', 'src'), { recursive: true })
    assert.equal(readBranch(join(root, 'web', 'src')), 'agent/task-2-x')
  })

  it('follows a worktree .git file', () => {
    const root = tempRepo()
    const worktreeGitDir = join(root, 'main', '.git', 'worktrees', 'wt')
    fs.mkdirSync(worktreeGitDir, { recursive: true })
    fs.writeFileSync(join(worktreeGitDir, 'HEAD'), 'ref: refs/heads/factory/agent-monitor\n')
    fs.mkdirSync(join(root, 'wt'))
    fs.writeFileSync(join(root, 'wt', '.git'), `gitdir: ${worktreeGitDir}\n`)
    assert.equal(readBranch(join(root, 'wt')), 'factory/agent-monitor')
  })

  it('shows a short commit for a detached head', () => {
    const root = tempRepo()
    fs.mkdirSync(join(root, '.git'))
    fs.writeFileSync(join(root, '.git', 'HEAD'), '5cbf09d1234567890\n')
    assert.equal(readBranch(root), '5cbf09d')
  })
})
