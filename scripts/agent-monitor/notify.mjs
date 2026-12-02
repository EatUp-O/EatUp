// "Your turn" alert: desktop notification, plus ntfy.sh when EATUP_NTFY_TOPIC is set.
// Usage: node scripts/agent-monitor/notify.mjs --title "..." --message "..." [--url https://...]
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import { alertFromOptions, decideNotification, desktopCommand, ntfyRequest, parseArgs } from './alerts.mjs'
import { monitorPaths } from './log.mjs'

const COMMAND_TIMEOUT_MS = 10_000
const NTFY_TIMEOUT_MS = 8_000

// An alert must never fail the agent-run step or hook that sent it.
main().catch(() => {}).finally(() => process.exit(0))

async function main() {
  const alert = alertFromOptions(parseArgs(process.argv.slice(2)))
  if (!claimSlot(alert, monitorPaths())) return
  await Promise.allSettled([showDesktop(alert), sendToPhone(alert, process.env.EATUP_NTFY_TOPIC)])
}

function claimSlot(alert, paths) {
  const decision = decideNotification(readState(paths.notifyState), `${alert.title}\n${alert.message}`, Date.now())
  if (!decision.send) return false
  fs.mkdirSync(paths.dir, { recursive: true })
  fs.writeFileSync(paths.notifyState, JSON.stringify(decision.state))
  return true
}

function readState(path) {
  try {
    return JSON.parse(fs.readFileSync(path, 'utf8'))
  } catch {
    return {}
  }
}

function showDesktop(alert) {
  const command = desktopCommand(process.platform, alert)
  return new Promise((resolve) => {
    const options = { timeout: COMMAND_TIMEOUT_MS, windowsHide: true, env: { ...process.env, ...command.env } }
    execFile(command.file, command.args, options, () => resolve())
  })
}

async function sendToPhone(alert, topic) {
  const request = ntfyRequest(topic, alert)
  if (!request) return
  await fetch(request.url, { ...request.init, signal: AbortSignal.timeout(NTFY_TIMEOUT_MS) })
}
