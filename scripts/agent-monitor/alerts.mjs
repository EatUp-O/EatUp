import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { join } from 'node:path'

export const REPEAT_MS = 60_000
const NTFY_TOPIC_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
const MAX_TEXT_LENGTH = 300

export function parseArgs(argv) {
  const options = {}
  for (let index = 0; index < argv.length; index++) {
    const name = /^--(title|message|url|key)$/.exec(argv[index])?.[1]
    if (!name || index + 1 >= argv.length) continue
    options[name] = argv[++index]
  }
  return options
}

export function alertFromOptions(options) {
  const title = clean(options.title) || 'EatUp agents'
  const message = clean(options.message) || 'Your turn'
  const url = isHttpUrl(options.url) ? options.url : undefined
  const key = clean(options.key) || [title, message, url].join('\n')
  return { title, message, url, key }
}

function clean(text) {
  if (typeof text !== 'string') return ''
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_LENGTH)
}

function isHttpUrl(text) {
  try {
    return ['https:', 'http:'].includes(new URL(text).protocol)
  } catch {
    return false
  }
}

// Debounce: the same alert goes out at most once per REPEAT_MS; different alerts always go out.
// Creating a marker file with 'wx' is atomic, so hooks firing together can't both claim it.
export function claimAlert(dir, key, nowMs, fileSystem = fs) {
  fileSystem.mkdirSync(dir, { recursive: true, mode: 0o700 })
  const marker = join(dir, `${createHash('sha256').update(key).digest('hex').slice(0, 24)}.sent`)
  if (tryCreate(marker, nowMs, fileSystem)) return true
  if (!isStale(marker, nowMs, fileSystem)) return false
  return takeOverStale(marker, fileSystem) && tryCreate(marker, nowMs, fileSystem)
}

function tryCreate(marker, nowMs, fileSystem) {
  try {
    fileSystem.writeFileSync(marker, '', { flag: 'wx', mode: 0o600 })
    fileSystem.utimesSync(marker, nowMs / 1000, nowMs / 1000)
    return true
  } catch (error) {
    if (error?.code === 'EEXIST') return false
    throw error
  }
}

// An unreadable marker counts as fresh: better a missed repeat than a double alert.
function isStale(marker, nowMs, fileSystem) {
  try {
    return nowMs - fileSystem.statSync(marker).mtimeMs >= REPEAT_MS
  } catch {
    return false
  }
}

// Only one process can rename the stale marker away; the others get ENOENT and stand down.
function takeOverStale(marker, fileSystem) {
  try {
    fileSystem.renameSync(marker, `${marker}.${process.pid}.old`)
    fileSystem.rmSync(`${marker}.${process.pid}.old`, { force: true })
    return true
  } catch {
    return false
  }
}

export function desktopCommand(platform, alert) {
  if (platform === 'darwin') return macCommand(alert)
  if (platform === 'win32') return windowsCommand(alert)
  return { file: 'notify-send', args: [alert.title, alert.message] }
}

// Text goes in as arguments, never spliced into the script, so quotes in it can't break out.
function macCommand(alert) {
  return {
    file: 'osascript',
    args: ['-e', 'on run argv', '-e', 'display notification (item 2 of argv) with title (item 1 of argv)', '-e', 'end run', alert.title, alert.message],
  }
}

// Built-in WinRT toast through Windows PowerShell 5.1 (pwsh 7 lacks the WinRT types); text comes in through env vars.
const WINDOWS_TOAST_SCRIPT = [
  "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null",
  "$template = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)",
  "$texts = $template.GetElementsByTagName('text')",
  "$texts.Item(0).AppendChild($template.CreateTextNode($env:EATUP_ALERT_TITLE)) | Out-Null",
  "$texts.Item(1).AppendChild($template.CreateTextNode($env:EATUP_ALERT_MESSAGE)) | Out-Null",
  "$appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe'",
  "[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show([Windows.UI.Notifications.ToastNotification]::new($template))",
].join('; ')

function windowsCommand(alert) {
  return {
    file: 'powershell.exe',
    args: ['-NoProfile', '-NonInteractive', '-Command', WINDOWS_TOAST_SCRIPT],
    env: { EATUP_ALERT_TITLE: alert.title, EATUP_ALERT_MESSAGE: alert.message },
  }
}

// JSON publishing keeps non-ASCII titles intact, which HTTP headers can't carry.
export function ntfyRequest(topic, alert) {
  if (!topic || !NTFY_TOPIC_PATTERN.test(topic)) return null
  const body = { topic, title: alert.title, message: alert.message, tags: ['bell'] }
  if (alert.url) body.click = alert.url
  return {
    url: 'https://ntfy.sh/',
    init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
  }
}
