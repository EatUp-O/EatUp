---
id: TASK-16
title: 'Add accounts: email + password, optional Google sign-in'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-05T13:02:00Z'
updated_date: '2026-12-02T21:17:11Z'
labels:
  - backend
  - frontend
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Backend accounts with ASP.NET Core Identity (IdentityDbContext on EatUpDb; HttpOnly SameSite=Strict cookie, 401/403 instead of redirects). Own small /api/auth endpoints (config, me, register, login, logout, google, demo) instead of MapIdentityApi, so sign-ups can be turned off (TASK-32 AC5) and the surface stays small; logged in docs/decisions.md.
2. Per-user data: UserId on items, profile, shopping, consume events, push subscriptions and meal plans; EF global query filters on a scoped CurrentUser, stamped on insert; the raw SQL (meal plan upsert, waste stats) and unique indexes (week, push endpoint) become per user. Every /api route except health, auth and the VAPID key requires sign-in; the X-EatUp header check stays.
3. Migration adds the columns; startup creates the configured demo account (DemoAccount:Email/Password) and moves rows without an owner to it, then seeds demo food for it like today.
4. Daily notification job runs per user. Google sign-in behind IGoogleTokenValidator, only when Auth:GoogleClientId is set.
5. Web: login/register page (Google button only when configured), auto sign-in with the demo account locally until the user logs out, log out on the profile page; strings in en/nb/fi.
6. TASK-32: demo login from Render env, sign-ups off on the demo, CI container job signs in, Checkly check script kept in the repo for the user to paste, GETTING_STARTED steps.
7. Integration tests: register, login, logout, faked Google, two users cannot see each other's data, sign-ups off, migration of owner-less rows.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Product owner decisions (2026-11-30, in a Claude Code session):
- Accounts as planned: email + password with ASP.NET Core Identity cookies; Google sign-in is an optional extra that appears only when a Google client ID is configured (an external service, off by default).
- Locally the app signs in automatically with the demo account, and the user can log out and switch accounts.
- The existing single-user data moves to the demo account.
- Start right after TASK-13.4 merges (ordinal 13450), before TASK-13.5, to avoid endpoint conflicts with the planner work. TASK-32 ships in the same PR (AC #5).

Implemented (agent/task-16-accounts): Identity cookie accounts with own /api/auth endpoints (Accounts/AuthEndpoints.cs), per-account EF query filters (EatUpDb.OnlyForCurrentUser) with owner stamping, migration AddAccounts, demo account from Accounts:Demo (Accounts/DemoAccount.cs) that claims owner-less data and is seeded with demo food, per-account daily job, Google sign-in behind IGoogleTokenValidator. Web: AuthGate, LoginPage, GoogleButton, AccountSection, lib/session.ts. Checks: 358 xUnit (25 new in AccountApiTests), 105 Vitest, typecheck, 16 e2e, flow walk 23/23.
Flow walk (new test "logging out and back in to the same kitchen"): profile-account OK/OK, login-page OK/OK, login-wrong-password OK/OK, register-page OK/OK, logged-back-in OK/OK (phone/desktop); existing steps all pass.

Agent blocked (PR #61, https://github.com/EatUp-O/EatUp/pull/61): 3 local Qodo rounds used; 13 findings fixed. Open and disputed: (High) syncProfile race on account switch - syncProfile only sends this device's time zone and language, which the next App mount sends anyway; fence with an AbortSignal if wanted. (Medium) 'signed-out devices may receive reminders' cites removed forgetThisDevice; logout now deletes the device's push subscription in the same request (Logging_out_with_the_device_stops_its_reminders_in_the_same_request). Question for the user: accept each risk with a reason, or have it fixed.

Agent blocked after PR review round 2 (PR #61): Qodo reviewed 021650b; finding 'Switching accounts can change the wrong profile' (High) still open although fixed (AbortSignal fence, keyed AuthGate, profileSync.test.ts). New: High 'Existing kitchens vanish without a demo' (disputed: by product-owner design), Medium cross-tab stale account, Medium leaked push endpoint hand-over, Medium meal-plan claim clash (valid, plans in PR comment), Low missing login fields 500. Asked the user to dismiss 1, accept 2, and approve fixes 3-5.
<!-- SECTION:NOTES:END -->
