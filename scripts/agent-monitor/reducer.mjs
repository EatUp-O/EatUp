import { taskFromBranch, waitingText } from './event.mjs'

export const IDLE_AFTER_MS = 15 * 60_000
export const COOKING_IDLE_AFTER_MS = 30 * 60_000
export const HIDE_SUBAGENT_AFTER_MS = 10 * 60_000
export const FORGET_AFTER_MS = 12 * 60 * 60_000

const STATE_BY_EVENT = {
  SessionStart: 'napping',
  UserPromptSubmit: 'prepping',
  SubagentStart: 'prepping',
  PreToolUse: 'cooking',
  PostToolUse: 'prepping',
  Stop: 'plated',
  SubagentStop: 'plated',
}

// Pure: the same events and clock always give the same kitchen.
export function reduceEvents(events, nowMs) {
  const agents = new Map()
  for (const event of byTime(events)) applyEvent(agents, event)
  const visible = [...agents.values()].map((agent) => settle(agent, nowMs)).filter((agent) => isVisible(agent, nowMs))
  return groupSessions(visible)
}

function applyEvent(agents, event) {
  const atMs = Date.parse(event?.t)
  if (!event?.sid || !event.ev || Number.isNaN(atMs)) return
  if (event.ev === 'SessionEnd') return forgetSession(agents, event.sid)
  const session = agentFor(agents, event.sid, undefined, atMs)
  const agent = event.aid ? agentFor(agents, event.sid, event.aid, atMs) : session
  noteContext(session, event, atMs)
  noteContext(agent, event, atMs)
  const next = nextState(agent, event)
  if (next) moveTo(agent, next, atMs)
}

function forgetSession(agents, sessionId) {
  for (const agent of [...agents.values()]) {
    if (agent.sessionId === sessionId) agents.delete(agent.key)
  }
}

function agentFor(agents, sessionId, agentId, atMs) {
  const key = agentId ? `${sessionId}/${agentId}` : sessionId
  if (!agents.has(key)) agents.set(key, newAgent(key, sessionId, agentId, atMs))
  return agents.get(key)
}

function newAgent(key, sessionId, agentId, atMs) {
  return {
    key,
    sessionId,
    agentId,
    kind: agentId ? 'subagent' : 'session',
    state: 'napping',
    sinceMs: atMs,
    lastEventMs: atMs,
  }
}

function noteContext(agent, event, atMs) {
  agent.lastEventMs = Math.max(agent.lastEventMs, atMs)
  if (event.branch) agent.branch = event.branch
  if (event.dir) agent.project = event.dir
  agent.task = taskFromBranch(agent.branch)
  if (event.atype && (agent.kind === 'subagent' || !event.aid)) agent.agentType = event.atype
}

function nextState(agent, event) {
  if (event.ev === 'Notification') return ringing(event.ntype)
  const state = STATE_BY_EVENT[event.ev]
  if (!state) return null
  return { state, tool: state === 'cooking' ? event.tool : undefined }
}

function ringing(notificationType) {
  const notice = waitingText(notificationType)
  return notice ? { state: 'ringing', notice } : null
}

function moveTo(agent, next, atMs) {
  const changed = agent.state !== next.state || agent.tool !== next.tool
  agent.state = next.state
  agent.tool = next.tool
  agent.notice = next.notice
  if (changed) agent.sinceMs = atMs
}

// No Stop hook fires when the user interrupts, so long silence means the cook has dozed off.
function settle(agent, nowMs) {
  const idleAfterMs = idleAfter(agent.state)
  if (idleAfterMs === undefined || nowMs - agent.lastEventMs < idleAfterMs) return agent
  return { ...agent, state: 'napping', tool: undefined, sinceMs: agent.lastEventMs + idleAfterMs }
}

// Tools such as a full test run can take a while, so cooking gets longer before it counts as idle.
function idleAfter(state) {
  if (state === 'cooking') return COOKING_IDLE_AFTER_MS
  if (state === 'prepping' || state === 'plated') return IDLE_AFTER_MS
  return undefined
}

function isVisible(agent, nowMs) {
  const quietMs = nowMs - agent.lastEventMs
  if (quietMs >= FORGET_AFTER_MS) return false
  if (agent.kind === 'session') return true
  return !(agent.state === 'plated' || agent.state === 'napping') || quietMs < HIDE_SUBAGENT_AFTER_MS
}

function groupSessions(agents) {
  const sessions = agents.filter((agent) => agent.kind === 'session').map((session) => ({ ...session, subagents: [] }))
  const byId = new Map(sessions.map((session) => [session.sessionId, session]))
  for (const subagent of agents.filter((agent) => agent.kind === 'subagent')) {
    byId.get(subagent.sessionId)?.subagents.push(subagent)
  }
  return sessions.sort((a, b) => b.lastEventMs - a.lastEventMs)
}

export function describeEvent(event) {
  const who = taskFromBranch(event.branch) ?? event.branch ?? event.dir ?? shortId(event.sid)
  const actor = event.aid ? `${who} › ${event.atype ?? 'subagent'}` : who
  return { t: event.t, who: actor, text: eventText(event) }
}

function eventText(event) {
  switch (event.ev) {
    case 'SessionStart': return `walked into the kitchen (${event.src ?? 'start'})`
    case 'UserPromptSubmit': return 'got an order'
    case 'PreToolUse': return `started ${event.tool ?? 'a tool'}`
    case 'PostToolUse': return `finished ${event.tool ?? 'a tool'}`
    case 'Notification': return `rang the bell: ${waitingText(event.ntype) ?? event.ntype ?? 'notification'}`
    case 'SubagentStart': return `called in a ${event.atype ?? 'sous-chef'}`
    case 'SubagentStop': return 'plated up'
    case 'Stop': return 'served the dish'
    case 'SessionEnd': return `left the kitchen (${event.reason ?? 'end'})`
    default: return event.ev
  }
}

function shortId(id) {
  return typeof id === 'string' ? id.slice(0, 8) : '?'
}

export function recentTimeline(events, limit) {
  return byTime(events).slice(-limit).reverse().map(describeEvent)
}

// Async hooks can append a moment out of order, so the log's line order isn't trusted.
function byTime(events) {
  return events.filter((event) => event?.t).toSorted((a, b) => Date.parse(a.t) - Date.parse(b.t))
}
