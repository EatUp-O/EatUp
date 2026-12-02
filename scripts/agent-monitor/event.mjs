import fs from 'node:fs'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'

const MAX_GIT_SEARCH_DEPTH = 30

// Notification types that mean Claude is waiting for the user, with the text the monitor and alerts show for each.
export const WAITING_FOR_USER = {
  permission_prompt: 'Waiting for your permission',
  idle_prompt: 'Waiting for your input',
  elicitation_dialog: 'Has a question for you',
  elicitation_url_dialog: 'Has a question for you',
  agent_needs_input: 'Waiting for your input',
}

export function waitingText(notificationType) {
  return Object.hasOwn(WAITING_FOR_USER, notificationType ?? '') ? WAITING_FOR_USER[notificationType] : undefined
}

// Copies names only: never messages, prompts, tool inputs, tool output or file contents.
export function toEvent(input, now, branch) {
  const event = { t: now.toISOString(), sid: input.session_id, ev: input.hook_event_name }
  addIfText(event, 'aid', input.agent_id)
  addIfText(event, 'atype', input.agent_type)
  addIfText(event, 'tool', input.tool_name)
  addIfText(event, 'ntype', input.notification_type)
  addIfText(event, 'src', input.source)
  addIfText(event, 'reason', input.reason)
  addIfText(event, 'dir', input.cwd ? basename(input.cwd) : undefined)
  addIfText(event, 'branch', branch)
  return event
}

function addIfText(target, key, value) {
  if (typeof value !== 'string' || value === '') return
  target[key] = value
}

export function taskFromBranch(branch) {
  const match = /task-(\d+(?:\.\d+)*)/i.exec(branch ?? '')
  return match ? `TASK-${match[1]}` : undefined
}

export function alertFor(event) {
  const message = event.ev === 'Notification' ? waitingText(event.ntype) : undefined
  if (!message) return null
  const who = taskFromBranch(event.branch) ?? event.branch ?? event.dir ?? 'Claude'
  return { title: `${who} needs you`, message, key: `${event.sid}:${event.ntype}` }
}

// Reads .git/HEAD directly: spawning git on every hook would cost more than the hook itself.
export function readBranch(cwd, fileSystem = fs) {
  if (!cwd) return undefined
  const gitDir = findGitDir(resolve(cwd), fileSystem)
  if (!gitDir) return undefined
  const head = fileSystem.readFileSync(join(gitDir, 'HEAD'), 'utf8').trim()
  const ref = /^ref: refs\/heads\/(.+)$/.exec(head)
  return ref ? ref[1] : head.slice(0, 7)
}

function findGitDir(start, fileSystem) {
  let folder = start
  for (let depth = 0; depth < MAX_GIT_SEARCH_DEPTH; depth++) {
    const gitDir = gitDirIn(folder, fileSystem)
    if (gitDir) return gitDir
    const parent = dirname(folder)
    if (parent === folder) return undefined
    folder = parent
  }
  return undefined
}

function gitDirIn(folder, fileSystem) {
  const candidate = join(folder, '.git')
  let stats
  try {
    stats = fileSystem.statSync(candidate)
  } catch {
    return undefined
  }
  if (stats.isDirectory()) return candidate
  return worktreeGitDir(folder, fileSystem.readFileSync(candidate, 'utf8'))
}

// A worktree's .git is a file: "gitdir: <path to its own HEAD folder>".
function worktreeGitDir(folder, content) {
  const match = /^gitdir:\s*(.+)$/m.exec(content)
  if (!match) return undefined
  const target = match[1].trim()
  return isAbsolute(target) ? target : resolve(folder, target)
}
