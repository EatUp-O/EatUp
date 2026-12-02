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
    alerts: join(dir, 'alerts'),
  }
}

// Owner-only: the log shows what the developer's agents are doing.
export function appendEvent(event, paths = monitorPaths(), fileSystem = fs) {
  fileSystem.mkdirSync(paths.dir, { recursive: true, mode: 0o700 })
  rotateIfLarge(paths, fileSystem)
  fileSystem.appendFileSync(paths.log, JSON.stringify(event) + '\n', { mode: 0o600 })
}

// Another hook may rotate the same log a moment earlier; the append then simply starts the new file.
function rotateIfLarge(paths, fileSystem) {
  if (fileSize(paths.log, fileSystem) < MAX_LOG_BYTES) return
  try {
    fileSystem.renameSync(paths.log, paths.oldLog)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
}

function fileSize(path, fileSystem) {
  try {
    return fileSystem.statSync(path).size
  } catch {
    return 0
  }
}

export function readRecentEvents(paths = monitorPaths(), fileSystem = fs) {
  return [...readTail(paths.oldLog, fileSystem), ...readTail(paths.log, fileSystem)]
}

// The log can be rotated between stat and open; a missing file just means no events yet.
function readTail(path, fileSystem) {
  const size = fileSize(path, fileSystem)
  if (size === 0) return []
  const start = Math.max(0, size - TAIL_BYTES)
  const text = readRangeIfPresent(path, start, size - start, fileSystem)
  const lines = text.split('\n')
  // A tail that starts mid-file begins with a cut-off line.
  if (start > 0) lines.shift()
  return lines.map(parseLine).filter(Boolean)
}

function readRangeIfPresent(path, start, length, fileSystem) {
  try {
    return readRange(path, start, length, fileSystem)
  } catch (error) {
    if (error?.code === 'ENOENT') return ''
    throw error
  }
}

function readRange(path, start, length, fileSystem) {
  const buffer = Buffer.alloc(length)
  const fd = fileSystem.openSync(path, 'r')
  try {
    const bytesRead = fileSystem.readSync(fd, buffer, 0, length, start)
    return buffer.toString('utf8', 0, bytesRead)
  } finally {
    fileSystem.closeSync(fd)
  }
}

export function parseLine(line) {
  if (!line.trim()) return null
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}
