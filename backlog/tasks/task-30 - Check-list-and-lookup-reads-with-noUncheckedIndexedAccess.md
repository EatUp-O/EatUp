---
id: TASK-30
title: Check list and lookup reads with noUncheckedIndexedAccess
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-29T14:31:00Z'
updated_date: '2026-11-29T14:58:00Z'
labels:
  - frontend
  - quality
dependencies: []
priority: low
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
TypeScript treats `list[i]` and `record[key]` as always defined, so web code can read an item that is missing and crash or show "undefined" at runtime. Turning on `noUncheckedIndexedAccess` in web/tsconfig.app.json makes every such read prove the item exists; a trial run found 5 places in current code that do not. The change also gives Day 18 of the Qodo hackathon a real failed CI job: the first push turns the setting on before the fixes, so CI goes red on real code.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `noUncheckedIndexedAccess` is on in web/tsconfig.app.json
- [ ] #2 Every place the stricter check flags handles a missing item on purpose, with a test where the user-visible behaviour of a missing item matters
- [ ] #3 npm run typecheck, npm test and CI pass with the setting on
<!-- AC:END -->
