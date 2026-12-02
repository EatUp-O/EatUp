---
id: TASK-32
title: Keep the demo monitor working once login exists
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-29T17:40:00Z'
updated_date: '2026-12-02T21:46:47Z'
labels:
  - devops
  - testing
dependencies:
  - TASK-16
priority: low
ordinal: 25000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The demo deploy (TASK-31) is watched by a Checkly browser check every hour: it opens the kitchen without signing in and expects the test food in its groups (Baby spinach under Within 2 days, Cheddar under Later), and emails the product owner when that fails. Once accounts exist (TASK-16), the kitchen sits behind a login page, so the check would fail on every run. The demo is public and holds test data only, so it needs a test household and login that are safe to use there, and the credentials must never be in the repo or in the check code.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The demo deploy starts with a test household and login that hold the test food, seeded fresh on every start like today
- [ ] #2 The test login credentials come from the host environment (Render), never from the repo, and are stored in Checkly as secret environment variables
- [x] #3 The Checkly check signs in as the test login first, in its own named step, then asserts the same kitchen groups as before
- [ ] #4 A failed sign-in fails the check with a message that names the sign-in step, and the alert email still goes to the product owner
- [x] #5 New sign-ups can be turned off on the demo deploy, so strangers cannot create accounts on the public test environment
- [x] #6 GETTING_STARTED.md says how to set the test login on the host and in Checkly
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented in the TASK-16 PR: Dockerfile sets Accounts__AllowSignUps=false; the demo login comes from Render env Accounts__Demo__Email/Password and is re-applied on every start; CI demo-container job signs in with a per-run random login and checks 401 anonymous, demo data, sign-ups 403. Checkly script web/e2e/demo-monitor.check.ts (sign-in in its own step, failure messages start "Sign-in step:"), verified against a Production-mode API. GETTING_STARTED.md documents Render and Checkly setup.

PR #61: AC1 CI demo-container job (fresh container, signs in, finds the demo food); AC3 web/e2e/demo-monitor.check.ts signs in in its own test.step then asserts the kitchen groups, run locally against a Production-mode API; AC5 Dockerfile Accounts__AllowSignUps=false, CI checks register answers 403; AC6 GETTING_STARTED Render and 'The hourly demo check' sections. Left open for the user after merge: AC2 (store the login as Checkly secret variables) and AC4 (paste the script so a failed sign-in names the step; alert email stays as configured in Checkly). Stays In Progress until then.
<!-- SECTION:NOTES:END -->
