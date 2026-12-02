import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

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

export function greeting(readyCount) {
  return [
    '👋 Hello! What do you want to do today?',
    readyLine(readyCount),
    `To let the agent work through them, type: ${LOOP_COMMAND} (keep this session open, in auto mode).`,
  ].join('\n')
}

function readyLine(readyCount) {
  if (readyCount === undefined) return "I couldn't count the ready tasks: is the backlog CLI installed?"
  if (readyCount === 0) return 'No tasks are marked ready-for-agent right now.'
  if (readyCount === 1) return '1 task is marked ready-for-agent.'
  return `${readyCount} tasks are marked ready-for-agent.`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(JSON.stringify({ systemMessage: greeting(readyTaskCount()) }))
}
