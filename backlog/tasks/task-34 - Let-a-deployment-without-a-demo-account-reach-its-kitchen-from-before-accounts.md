---
id: TASK-34
title: Let a deployment without a demo account reach its kitchen from before accounts
status: To Do
assignee: []
created_date: '2026-12-02T21:21:38Z'
labels:
  - needs-decision
dependencies: []
priority: low
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Since accounts (TASK-16, PR #61), data saved before accounts existed has no owner and moves only to the configured demo account (product owner, 2026-11-30), so a stranger's first sign-up can never inherit someone else's kitchen. A self-hosted install that upgrades without setting `Accounts:Demo:Email` therefore sees an empty kitchen: the old items, profile, history, shopping list, devices and meal plans stay in the database but are hidden. Qodo raised this as a High on PR #61 ("Existing kitchens vanish without a demo"); the product owner accepted it for that PR and asked for this task. Which way the owner gets the data back is a product decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An install that upgrades with owner-less data and no demo account tells the operator at startup how to give that data an owner
- [ ] #2 The operator can give the owner-less data to one chosen account without editing the database by hand
- [ ] #3 A stranger who signs up can still never receive owner-less data
- [ ] #4 Tests cover the upgrade with and without a demo account; GETTING_STARTED describes the step
<!-- AC:END -->
