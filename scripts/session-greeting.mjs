import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { KITCHEN_URL } from './agent-monitor/open-kitchen.mjs'

const LOOP_COMMAND = '/loop 15m /agent-run'

export function readyTaskCount(run = runBacklog) {
  const result = run(['task', 'list', '--labels', 'ready-for-agent', '--ready', '--json'])
  if (result.status !== 0) return undefined
  try {
    return JSON.parse(result.stdout).tasks.filter((task) => task.status === 'To Do').length
  } catch {
    return undefined
  }
}

// backlog is an npm .cmd shim on Windows, which only starts through a shell; so no argument may contain a space.
function runBacklog(args) {
  return spawnSync('backlog', args, { encoding: 'utf8', timeout: 8000, shell: process.platform === 'win32' })
}

export const OPENERS = [
  "🍳 Hei, chef! The kitchen's open. What are we cooking today?",
  "🥑 Look who's here! Something tasty to build today?",
  "🧑‍🍳 Aprons on! What's on today's menu?",
  "🥕 You're back! The fridge missed you. What shall we make?",
]

export function greeting(readyCount, random = Math.random) {
  return [
    OPENERS[Math.floor(random() * OPENERS.length)],
    readyLine(readyCount),
    `🔁 Want the sous-chef to cook through them? Type ${LOOP_COMMAND} (in auto mode, and keep this session open).`,
    `🍽️ See who's cooking and who needs you: ${KITCHEN_URL}`,
    '📱 Leaving the desk? Turn on Remote Control and push in /config to answer from the Claude app (see README).',
  ].join('\n')
}

function readyLine(readyCount) {
  if (readyCount === undefined) return "🤔 I couldn't count the orders: is the backlog CLI installed?"
  if (readyCount === 0) return '🧾 No orders on the rail right now: time to write some tickets?'
  if (readyCount === 1) return '📋 1 order is on the rail, prepped and ready-for-agent.'
  return `📋 ${readyCount} orders are on the rail, prepped and ready-for-agent.`
}

const TERMINAL_TEXT_COLOUR_NOT_DIM = '\x1b[22;39m'
const RESET = '\x1b[0m'

// Claude Code dims a hook's systemMessage; the terminal's own text colour stays readable on light and dark themes alike.
export function undimmedOnItsOwnLine(text) {
  return '\n' + text.split('\n').map((line) => TERMINAL_TEXT_COLOUR_NOT_DIM + line + RESET).join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(JSON.stringify({ systemMessage: undimmedOnItsOwnLine(greeting(readyTaskCount())) }))
}
