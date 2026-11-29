---
id: TASK-27
title: Stop CI leaving the GitHub token in the checkout
status: To Do
assignee: []
created_date: '2026-11-29T11:07:00Z'
labels:
  - security
  - ci
dependencies: []
priority: low
ordinal: 20000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Arnica (Day 16 scan of main, 2026-11-29) flagged ".github/workflows/ci.yml" line 22 as the "artipacked" weakness (Medium, SAST): `actions/checkout` keeps the job's GitHub token in `.git/config` for the rest of the job, so any later step or uploaded artifact that includes the workspace could leak it. CI uploads nothing today and the token is read-only, so the risk is low, but the job never pushes, so it does not need the token after checkout.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The checkout step in `.github/workflows/ci.yml` no longer persists the GitHub token (`persist-credentials: false`)
- [ ] #2 CI still passes on the PR, including the API contract step that runs `git status`
- [ ] #3 A follow-up Arnica scan of main no longer reports the artipacked finding, or the task notes say why it could not be verified
<!-- AC:END -->
