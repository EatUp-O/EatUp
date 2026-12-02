import fs from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const MAX_LOG_BYTES = 2 * 1024 * 1024
const TAIL_BYTES = 512 * 1024

export function monitorPaths(env = process.env, home = homedir()) {
  const dir = env.EATUP_AGENTS_DIR || join(home, '.eatup-agents')
  return {
    dir,
    log: join(dir, 'events.jsonl'),
    oldLog: join(dir, 'events.old.jsonl'),
    notifyState: join(dir, 'notify-state.json'),
  }
}

export function appendEvent(event, paths = monitorPaths()) {
  fs.mkdirSync(paths.dir, { recursive: true })
  rotateIfLarge(paths)
  fs.appendFileSync(paths.log, JSON.stringify(event) + '\n')
}

function rotateIfLarge(paths) {
  const size = fileSize(paths.log)
  if (size < MAX_LOG_BYTES) return
  fs.renameSync(paths.log, paths.oldLog)
}

function fileSize(path) {
  try {
    return fs.statSync(path).size
  } catch {
    return 0
  }
}

export function readRecentEvents(paths = monitorPaths()) {
  return [...readTail(paths.oldLog), ...readTail(paths.log)]
}

function readTail(path) {
  const size = fileSize(path)
  if (size === 0) return []
  const start = Math.max(0, size - TAIL_BYTES)
  const text = readRange(path, start, size - start)
  const lines = text.split('\n')
  // A tail that starts mid-file begins with a cut-off line.
  if (start > 0) lines.shift()
  return lines.map(parseLine).filter(Boolean)
}

function readRange(path, start, length) {
  const buffer = Buffer.alloc(length)
  const fd = fs.openSync(path, 'r')
  try {
    fs.readSync(fd, buffer, 0, length, start)
  } finally {
    fs.closeSync(fd)
  }
  return buffer.toString('utf8')
}

export function parseLine(line) {
  if (!line.trim()) return null
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}
