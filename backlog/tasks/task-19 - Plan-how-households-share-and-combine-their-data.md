---
id: TASK-19
title: Plan how households share and combine their data
status: To Do
assignee: []
created_date: '2026-11-24T12:47:00Z'
updated_date: '2026-12-03T12:12:00Z'
labels:
  - planning
  - ready-for-agent
dependencies: []
priority: medium
type: docs
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The product owner wants EatUp content shared per household, used by several people (2026-11-24). Today there is one implicit local user; TASK-16 scopes data per user and TASK-17 adds households afterwards, so building accounts first would scope everything to the wrong owner. People who already use EatUp separately will also move in together, so two households (or a person and a household) need to combine without losing or doubling food, history or plans. Decide the model before TASK-16 starts.

Product owner decision (2026-11-30): an agent drafts the plan as a docs PR, and the product owner settles the open points in that PR's review.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A written plan states which data belongs to the household (e.g. items, consume history, meal plans, shopping list) and which stays personal (e.g. language, notifications, diet and allergies)
- [ ] #2 The plan describes combining two households: duplicate items, waste history, meal plans for the same week, conflicting settings, and what each member sees afterwards
- [ ] #3 The plan says how the current single local user data becomes the first household
- [ ] #4 TASK-16 and TASK-17 are updated or split to match the plan, and the decision is logged in docs/decisions.md
- [ ] #5 The plan includes the test household and login the demo monitor signs in with (TASK-32)
- [ ] #6 Members are profiles under one shared household login (product owner, 2026-11-29): one login, each member picks their profile, no separate sign-ins and no OAuth needed for members. The plan says which settings are per profile (e.g. language, diet and allergies, reminders) and how a profile is added, renamed and removed
- [ ] #7 The plan weighs a member log-in with a username (product owner idea, 2026-12-03): the account owner gives a member a username and password inside the account, and logging in with it opens that member's profile in the household directly, without the profile picker, while the account's own email log-in still shows the picker. The plan says whether this replaces AC #6's "no separate sign-ins" and what a member may change (e.g. not the account, other members or the email)
<!-- AC:END -->
