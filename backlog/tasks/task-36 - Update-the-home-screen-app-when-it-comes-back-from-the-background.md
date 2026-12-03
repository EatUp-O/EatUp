---
id: TASK-36
title: Update the home-screen app when it comes back from the background
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-03T11:49:00Z'
updated_date: '2026-12-03T11:53:00Z'
labels:
  - frontend
dependencies: []
priority: medium
type: bug
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
After PR #61 (accounts) was deployed, an iPhone with EatUp added to the home screen kept showing the version from before accounts, so the login page never appeared. The service worker updates itself and reloads the app, but the browser only looks for a new version when the app is opened fresh. A home-screen app on iOS usually resumes from the background instead, so it can run an old version for days. The free demo server may also be asleep when that one check runs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 When the app comes back into view, it looks for a new version, and a new version reloads the app
- [ ] #2 An app left open looks for a new version every hour
- [ ] #3 A failed look (offline, server asleep) leaves the app running as it is, without an error
- [ ] #4 A hidden app does not look
- [ ] #5 Vitest covers each case above
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. web/src/lib/appUpdates.ts: keepAppUpdated(registration, page = document) calls registration.update() on visibilitychange to visible and hourly while visible; a rejected update is ignored, so the next look tries again.
2. main.tsx: registerSW onRegisteredSW hands the registration to keepAppUpdated; the existing autoUpdate mode (skipWaiting + reload on activated) does the reload.
3. Vitest with a fake page (EventTarget) and fake timers.
4. Flow walk skipped: no screen, style or text changes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented web/src/lib/appUpdates.ts (keepAppUpdated) and wired it in main.tsx through registerSW onRegisteredSW; the existing autoUpdate mode reloads the app once the new service worker activates. Vitest: 4 new tests (visible again, hourly, hidden, failed look); the failed-look test uses a plain function because vi.fn watches promise settlement and would hide an uncaught rejection, and it fails the run when the catch is removed. Checks: npm test (370 xUnit, 115 Vitest, scripts), typecheck, lint, web build. Flow walk skipped: no screen, style or text changes. Quality gate blocked: Qodo CLI rejects the API key (invalid_token), so no local Qodo review ran.
<!-- SECTION:NOTES:END -->
