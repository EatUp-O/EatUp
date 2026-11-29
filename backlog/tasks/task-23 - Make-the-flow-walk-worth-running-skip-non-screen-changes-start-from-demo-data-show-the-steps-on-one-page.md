---
id: TASK-23
title: >-
  Make the flow walk worth running: skip non-screen changes, start from demo
  data, show the steps on one page
status: Done
assignee:
  - '@claude'
created_date: '2026-11-26T15:01:00Z'
updated_date: '2026-11-29T18:27:00Z'
labels:
  - frontend
milestone: m-1
dependencies: []
priority: medium
type: enhancement
ordinal: 11550
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The first real flow walk (TASK-20, PR #32) passed and confirmed the main loop at phone and desktop size, but it missed all three High findings that Qodo's full review found afterwards. One of them, yesterday's yoghurt shown under "Throw away :(" on first run, sits on the very first screen a new user sees; the walk never shows that screen because it seeds its own data. The product owner also could not see the steps: the screenshots sit in a local folder, and the walk's .ts file opens as a video on Windows. The product owner wants all three improvements (2026-11-26).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The flow-walk skill says when to walk (a change to anything a user sees) and when to skip it (backend-only or docs changes), the agent states which applies before it starts, and AGENTS.md points every session to the skill for changes on screen
- [x] #2 A walk step starts from the demo data a new user gets (after a demo reset) and screenshots the kitchen at phone and desktop size
- [x] #3 Every walk writes one page, web/flow-walk-results/index.html, that shows each step's phone and desktop screenshots side by side under the step name, and opens in a browser without a server
- [x] #4 The skill's report gives the user the path to that page
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a pure page builder (web/e2e/flow-walk-page.ts, Vitest tests) and a Playwright reporter (web/e2e/flow-walk-reporter.ts) that writes web/flow-walk-results/index.html from screenshot annotations; register it in playwright.walk.config.ts.
2. Name screenshots <test line>-<shot>-<step>.png and announce each one to the reporter.
3. Add a walk test that starts from POST /api/dev/reset-demo-data and screenshots the first kitchen at both sizes.
4. Add When to walk to the flow-walk skill, point its look/report steps at the page, and add one line to AGENTS.md.
5. Run the walk, tests, typecheck, lint; Qodo local review; PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidence per AC:
- AC #1: .claude/skills/flow-walk/SKILL.md has a When to walk section (walk: anything a user sees; skip: backend-only, docs, Backlog, CI, tests, agent skills/config) and requires a one-line statement of which applies before starting; AGENTS.md points changes on screen to the skill.
- AC #2: new walk test a new user first kitchen: POST /api/dev/reset-demo-data, then the yoghurt is under Eat now with the look-smell-taste advice and no Throw away group; screenshot first-run-kitchen at phone and desktop (looked at both: OK; the phone full-page capture draws the fixed bottom bar mid-page, an existing capture artifact).
- AC #3: npm run walk writes web/flow-walk-results/index.html (FlowWalkReporter + flowWalkPage); rendered from file:// in Chromium it shows 7 test sections, 19 steps, phone and desktop side by side; Vitest covers pairing, ordering, escaping, failures and the summary.
- AC #4: SKILL.md step 5 gives the user the page path.
Reviews: Qodo local round 1: 1 Medium (failed steps vanished from the page) fixed with failure sections, failure screenshots and a pass/fail line; round 2: 1 Medium (Every step passed on an incomplete walk, failures counted per size) fixed by using the run status and counting distinct steps; a --grep walk matching nothing then exposed a crash (no output folder), fixed by creating it; round 3 complete with nothing new. Qodo PR review complete at the PR head with 0 findings; CI green; no Arnica comments. Remark from Qodo, not a finding: a deliberately filtered walk (--grep) can show Every step passed for the steps it ran.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The flow walk now writes one page, web/flow-walk-results/index.html, that shows every step at phone and desktop size side by side, opens from disk, says at the top whether the walk passed (green only when it ran to the end with nothing failed), and shows a failed step in red with its error and the screen at that moment. A new first walk test starts from the demo data a new user gets and checks the yoghurt is to eat after a check and nothing is to throw away. The flow-walk skill now says when to walk and when to skip, and AGENTS.md points on-screen changes to it. Verified: walk 14 passed, Vitest 76, typecheck, lint, backend 306, CI green, Qodo local (3 rounds) and PR review with nothing open. Remark: a filtered walk (--grep) can still say every step passed for the steps it ran.
<!-- SECTION:FINAL_SUMMARY:END -->
