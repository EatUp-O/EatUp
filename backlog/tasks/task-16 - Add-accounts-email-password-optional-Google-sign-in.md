---
id: TASK-16
title: 'Add accounts: email + password, optional Google sign-in'
status: To Do
assignee: []
created_date: '2026-11-05T13:02:00Z'
updated_date: '2026-12-02T15:46:51Z'
labels:
  - backend
  - frontend
  - ready-for-agent
milestone: m-4
dependencies:
  - TASK-4
priority: low
type: feature
ordinal: 13450
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The MVP has a single implicit local user (docs/decisions.md 2026-11-02). Households and any shared use need accounts. PLAN.md § 3 and phase 1 describe the target: ASP.NET Core Identity with HttpOnly SameSite=Strict cookies, optional Google sign-in behind `IGoogleTokenValidator`. The product owner confirmed the approach on 2026-11-30 (see Implementation Notes), so no further confirmation is needed before starting. TASK-32 ships in the same PR (AC #5): finish and set it Done there too.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Users can register, log in and log out with email + password; Google sign-in appears only when a client ID is configured
- [ ] #2 Items, profile, push subscriptions and meal plans are scoped to the user, and the existing single-user data migrates to a first account
- [ ] #3 Integration tests prove users cannot see each other data
- [ ] #4 GETTING_STARTED.md documents the demo login; decisions are logged
- [ ] #5 The hourly demo monitor keeps passing: TASK-32 ships together with this change, since the kitchen moves behind the login page
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Product owner decisions (2026-11-30, in a Claude Code session):
- Accounts as planned: email + password with ASP.NET Core Identity cookies; Google sign-in is an optional extra that appears only when a Google client ID is configured (an external service, off by default).
- Locally the app signs in automatically with the demo account, and the user can log out and switch accounts.
- The existing single-user data moves to the demo account.
- Start right after TASK-13.4 merges (ordinal 13450), before TASK-13.5, to avoid endpoint conflicts with the planner work. TASK-32 ships in the same PR (AC #5).
<!-- SECTION:NOTES:END -->
