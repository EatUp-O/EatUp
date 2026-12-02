// `npm run agents`: the agent kitchen on http://localhost:5090, local only.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { monitorPaths, readRecentEvents } from './log.mjs'
import { recentTimeline, reduceEvents } from './reducer.mjs'

const PORT = Number(process.env.EATUP_AGENTS_PORT) || 5090
const HOST = '127.0.0.1'
const TIMELINE_LENGTH = 40
const PR_CACHE_MS = 60_000
const GH_TIMEOUT_MS = 15_000
const PAGE_PATH = fileURLToPath(new URL('./page.html', import.meta.url))

const pullRequests = createPullRequestCache()

const ALLOWED_HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`])

const server = http.createServer((request, response) => {
  try {
    route(request, response)
  } catch (error) {
    send(response, 500, 'text/plain', String(error?.message ?? error))
  }
})

function route(request, response) {
  const path = new URL(request.url ?? '/', 'http://localhost').pathname
  // Refuses other Host names so a web page can't read the log through DNS rebinding.
  if (!ALLOWED_HOSTS.has(request.headers.host ?? '')) return send(response, 403, 'text/plain', 'Forbidden')
  if (request.method !== 'GET') return send(response, 405, 'text/plain', 'Method not allowed')
  if (path === '/') return send(response, 200, 'text/html; charset=utf-8', fs.readFileSync(PAGE_PATH))
  if (path === '/state') return send(response, 200, 'application/json', JSON.stringify(currentState()))
  return send(response, 404, 'text/plain', 'Not found')
}

server.on('error', (error) => {
  console.error(`Agent kitchen could not start on port ${PORT}: ${error.message}`)
  process.exit(1)
})

server.listen(PORT, HOST, () => {
  console.log(`Agent kitchen: http://localhost:${PORT}  (log: ${monitorPaths().log})`)
})

function currentState() {
  const events = readRecentEvents()
  return {
    now: Date.now(),
    agents: reduceEvents(events, Date.now()),
    timeline: recentTimeline(events, TIMELINE_LENGTH),
    pullRequests: pullRequests.get(),
  }
}

function send(response, status, contentType, body) {
  response.writeHead(status, { 'Content-Type': contentType, 'Cache-Control': 'no-store' })
  response.end(body)
}

// gh is optional: without it, or without a login, the PR list simply stays empty.
function createPullRequestCache() {
  let cached = []
  let fetchedAtMs = 0
  let loading = false
  return {
    get() {
      if (!loading && Date.now() - fetchedAtMs > PR_CACHE_MS) refresh()
      return cached
    },
  }

  function refresh() {
    loading = true
    const args = ['pr', 'list', '--state', 'open', '--search', 'head:agent/', '--json', 'number,title,url,headRefName,labels,isDraft']
    execFile('gh', args, { timeout: GH_TIMEOUT_MS, windowsHide: true }, (error, stdout) => {
      loading = false
      fetchedAtMs = Date.now()
      cached = error ? [] : toPullRequests(stdout)
    })
  }
}

function toPullRequests(stdout) {
  try {
    return JSON.parse(stdout).map((pr) => ({
      number: pr.number,
      title: pr.title,
      url: pr.url,
      branch: pr.headRefName,
      draft: pr.isDraft,
      labels: (pr.labels ?? []).map((label) => label.name),
    }))
  } catch {
    return []
  }
}
