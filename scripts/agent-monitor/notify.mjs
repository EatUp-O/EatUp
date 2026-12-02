// "Your turn" alert: desktop notification, plus ntfy.sh when EATUP_NTFY_TOPIC is set.
// Usage: node scripts/agent-monitor/notify.mjs --title "..." --message "..." [--url https://...] [--key <same alert>]
import { execFile } from 'node:child_process'
import { alertFromOptions, claimAlert, desktopCommand, ntfyRequest, parseArgs } from './alerts.mjs'
import { monitorPaths } from './log.mjs'

const COMMAND_TIMEOUT_MS = 10_000
const NTFY_TIMEOUT_MS = 8_000

// An alert must never fail the agent-run step or hook that sent it.
main().catch(() => {}).finally(() => process.exit(0))

async function main() {
  const alert = alertFromOptions(parseArgs(process.argv.slice(2)))
  if (!claimAlert(monitorPaths().alerts, alert.key, Date.now())) return
  await Promise.allSettled([showDesktop(alert), sendToPhone(alert, process.env.EATUP_NTFY_TOPIC)])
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
