const BURST_MS = 10_000
const REPEAT_MS = 5 * 60_000
const NTFY_TOPIC_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
const MAX_TEXT_LENGTH = 300

export function parseArgs(argv) {
  const options = {}
  for (let index = 0; index < argv.length; index++) {
    const name = /^--(title|message|url)$/.exec(argv[index])?.[1]
    if (!name || index + 1 >= argv.length) continue
    options[name] = argv[++index]
  }
  return options
}

export function alertFromOptions(options) {
  const title = clean(options.title) || 'EatUp agents'
  const message = clean(options.message) || 'Your turn'
  const url = isHttpUrl(options.url) ? options.url : undefined
  return { title, message, url }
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

// Debounce: a burst sends one alert, and the same alert repeats at most every few minutes.
export function decideNotification(state, key, nowMs) {
  const lastSentMs = state?.lastSentMs ?? 0
  const sent = state?.sent ?? {}
  if (nowMs - lastSentMs < BURST_MS) return { send: false, state }
  if (nowMs - (sent[key] ?? 0) < REPEAT_MS) return { send: false, state }
  return { send: true, state: { lastSentMs: nowMs, sent: { ...recentOnly(sent, nowMs), [key]: nowMs } } }
}

function recentOnly(sent, nowMs) {
  return Object.fromEntries(Object.entries(sent).filter(([, sentMs]) => nowMs - sentMs < REPEAT_MS))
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
