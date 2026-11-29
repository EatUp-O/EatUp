---
id: TASK-12
title: >-
  Group food as Throw away, Check the package, Eat now, Within 2 days and Later
  on phone and desktop
status: To Do
assignee: []
created_date: '2026-11-05T13:01:00Z'
updated_date: '2026-11-29T12:37:00Z'
labels:
  - frontend
  - design
  - ready-for-agent
milestone: m-1
dependencies:
  - TASK-20
priority: low
type: enhancement
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The design canvas merges "Gone off" and "Eat today" into one "Eat now" column on desktop; the build keeps four urgency groups (`docs/decisions.md` 2026-11-02). Once TASK-20 splits food past its date into food to check and food to throw away, "Eat now" can hold everything worth eating today.

Product owner decision (2026-11-26): nothing is desktop-only. EatUp is a phone app first, and a grouping that only works on desktop points to a gap in the phone design, so phone and desktop get the same groups.

Product owner decision (2026-11-29, Day 17 review of PR #32 / TASK-20): food the catalogue doesn't know still counts as use by and keeps its "check the package first" advice, but past its date it gets its own spot instead of sitting under "Throw away :(". The purpose is the same as the advice: the app should not default to throwing food away when it doesn't know the food.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Phone and desktop show the same groups: "Throw away :(", "Check the package", "Eat now", "Within 2 days" and "Later"
- [ ] #2 "Eat now" holds food for today and best-before food still worth checking, which keeps its look, smell and taste advice
- [ ] #3 "Throw away :(" stands apart visually from the food to eat
- [ ] #4 Food the catalogue does not know, past its date, shows under "Check the package" with its check-the-package advice, not under "Throw away :("; switching it to best before moves it to the food to eat
- [ ] #5 The flow walk shows every group at phone and desktop size, and `docs/decisions.md` is updated
<!-- AC:END -->
