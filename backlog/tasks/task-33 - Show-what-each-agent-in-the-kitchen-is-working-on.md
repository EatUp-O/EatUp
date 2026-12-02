---
id: TASK-33
title: Show what each agent in the kitchen is working on
status: To Do
assignee: []
created_date: '2026-12-02T18:48:03Z'
labels:
  - factory
  - agent
  - ready-for-agent
dependencies: []
priority: low
type: enhancement
ordinal: 26000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The agent kitchen (`scripts/agent-monitor/`) names a session card by its task number ("TASK-16"), branch or folder, and a subagent only by its type, next to its state ("plated, ready for you"). Neither tells a human what the agent is for. The product owner wants a few plain words per agent, such as "Add accounts" or "Find agent kitchen source files". Backlog task titles already give sessions that wording; Claude gives every subagent a 3–5 word description when it starts one (the Agent tool's `description` input), but the hook copies names only and never tool inputs, so no description reaches the kitchen today. Storing that one short, Claude-written label is a deliberate, narrow exception to that rule: prompts, messages and other tool inputs stay out of the log.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A session on a task branch shows the task's title from Backlog (the part before any colon, e.g. "Add accounts") as its name, with the task number kept as secondary text
- [ ] #2 A session whose task is missing from Backlog, or that has no task branch, falls back to today's name (task number, branch or folder) without errors
- [ ] #3 Each subagent card shows the description Claude gave it when it was started, with its agent type as secondary text; one without a description keeps today's name
- [ ] #4 Two subagents started in the same session each show their own description, not each other's
- [ ] #5 The event log stores only the subagent description, capped in length; prompts, messages and all other tool inputs are still never stored, and a test proves it
- [ ] #6 Alerts and the timeline use the same readable names as the cards
- [ ] #7 The privacy exception is logged in docs/decisions.md
<!-- AC:END -->
