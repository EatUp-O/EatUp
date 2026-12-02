import { spawn } from 'node:child_process'
import http from 'node:http'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const KITCHEN_PORT = Number(process.env.EATUP_AGENTS_PORT) || 5090
export const KITCHEN_URL = `http://localhost:${KITCHEN_PORT}`
const SERVER_PATH = fileURLToPath(new URL('./server.mjs', import.meta.url))

// The first session of the day opens the kitchen; later sessions find it running and leave the browser alone.
export function shouldOpenKitchen(isRunning, env) {
  if (env.EATUP_KITCHEN === 'off') return false
  return !isRunning
}

export function browserCommand(platform, url) {
  if (platform === 'darwin') return { file: 'open', args: [url] }
  // Opens the default browser without a shell, so nothing in the URL is ever parsed as a command.
  if (platform === 'win32') return { file: 'rundll32', args: ['url.dll,FileProtocolHandler', url] }
  return { file: 'xdg-open', args: [url] }
}

function isKitchenRunning() {
  return new Promise((resolve) => {
    const request = http.get(`${KITCHEN_URL}/state`, { timeout: 500 }, (response) => {
      response.resume()
      resolve(response.statusCode === 200)
    })
    request.on('timeout', () => request.destroy())
    request.on('error', () => resolve(false))
  })
}

// A missing program (no browser opener on a server) only means no tab opens; the hook must never fail.
export function startDetached(file, args) {
  const child = spawn(file, args, { detached: true, stdio: 'ignore', windowsHide: true })
  child.on('error', () => {})
  child.unref()
}

async function openKitchen() {
  if (!shouldOpenKitchen(await isKitchenRunning(), process.env)) return
  startDetached(process.execPath, [SERVER_PATH])
  const { file, args } = browserCommand(process.platform, KITCHEN_URL)
  // Give the server a moment to listen before the browser asks for the page.
  setTimeout(() => startDetached(file, args), 700)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  openKitchen().catch(() => {})
}
