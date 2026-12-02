// Claude Code hook: logs one compact line per event for `npm run agents`. Must never fail or block Claude.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { alertFor, readBranch, toEvent } from './event.mjs'
import { appendEvent } from './log.mjs'

const SAFETY_EXIT_MS = 3000
const NOTIFY_SCRIPT = fileURLToPath(new URL('./notify.mjs', import.meta.url))

process.on('uncaughtException', () => process.exit(0))
process.on('unhandledRejection', () => process.exit(0))
setTimeout(() => process.exit(0), SAFETY_EXIT_MS).unref()

readStdin()
  .then(handleHookInput)
  .catch(() => {})
  .finally(() => process.exit(0))

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = []
    process.stdin.on('data', (chunk) => chunks.push(chunk))
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    process.stdin.on('error', reject)
  })
}

function handleHookInput(text) {
  const input = JSON.parse(text)
  if (!input.session_id || !input.hook_event_name) return
  const event = toEvent(input, new Date(), safeBranch(input.cwd))
  appendEvent(event)
  const alert = alertFor(event)
  if (alert) startNotifier(alert)
}

function safeBranch(cwd) {
  try {
    return readBranch(cwd)
  } catch {
    return undefined
  }
}

// Detached so the hook exits at once while the toast and ntfy request finish on their own.
function startNotifier(alert) {
  const child = spawn(process.execPath, [NOTIFY_SCRIPT, '--title', alert.title, '--message', alert.message, '--key', alert.key], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  child.on('error', () => {})
  child.unref()
}
