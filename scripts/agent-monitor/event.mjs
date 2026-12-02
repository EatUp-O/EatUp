import fs from 'node:fs'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'

const MAX_MESSAGE_LENGTH = 200
const MAX_GIT_SEARCH_DEPTH = 30
const ALERT_TYPES = new Set(['permission_prompt', 'idle_prompt'])

// Copies only what the monitor shows: never prompts, tool inputs, tool output or file contents.
export function toEvent(input, now, branch) {
  const event = { t: now.toISOString(), sid: input.session_id, ev: input.hook_event_name }
  addIfText(event, 'aid', input.agent_id)
  addIfText(event, 'atype', input.agent_type)
  addIfText(event, 'tool', input.tool_name)
  addIfText(event, 'ntype', input.notification_type)
  addIfText(event, 'msg', truncate(input.message))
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

function truncate(text) {
  if (typeof text !== 'string') return undefined
  if (text.length <= MAX_MESSAGE_LENGTH) return text
  return text.slice(0, MAX_MESSAGE_LENGTH - 1) + '…'
}

export function taskFromBranch(branch) {
  const match = /task-(\d+(?:\.\d+)*)/i.exec(branch ?? '')
  return match ? `TASK-${match[1]}` : undefined
}

export function alertFor(event) {
  if (event.ev !== 'Notification' || !ALERT_TYPES.has(event.ntype)) return null
  const who = taskFromBranch(event.branch) ?? event.branch ?? event.dir ?? 'Claude'
  const fallback = event.ntype === 'permission_prompt' ? 'Waiting for your permission' : 'Waiting for your input'
  return { title: `${who} needs you`, message: event.msg ?? fallback }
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
