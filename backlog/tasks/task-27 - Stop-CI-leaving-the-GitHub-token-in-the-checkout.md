---
id: TASK-27
title: Stop CI leaving the GitHub token in the checkout
status: Done
assignee:
  - '@claude'
created_date: '2026-11-29T11:07:00Z'
updated_date: '2026-11-29T11:12:00Z'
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
- [x] #1 The checkout step in `.github/workflows/ci.yml` no longer persists the GitHub token (`persist-credentials: false`)
- [x] #2 CI still passes on the PR, including the API contract step that runs `git status`
- [x] #3 A follow-up Arnica scan of main no longer reports the artipacked finding, or the task notes say why it could not be verified
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add `persist-credentials: false` to the checkout step in ci.yml (the job never pushes; the contract step only runs `git status`, which needs no credentials).
2. Verify: npm test + npm run typecheck locally; Qodo local review; PR CI green.
3. After merge, Arnica rescans main; record whether the artipacked finding is gone.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
PR #38 CI run 46255914496: the checkout log shows `persist-credentials: false`, and checkout itself unsets `http.https://github.com/.extraheader` at the end of the step, so later steps run without the token. All steps passed, including the API contract step (`git status` works without credentials).
Qodo local review: complete, 0 findings. Qodo PR review on 2adc376: complete, 0 findings.
AC #3: Arnica only scans `main`, so the follow-up scan can only run after this PR merges and cannot be verified inside this PR. Check after merge with the Arnica API (`GET /v1/risks/findings?type=SAST`): the `github-actions-artipacked-vulnerability` finding on `.github/workflows/ci.yml` should be resolved.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
CI no longer keeps the GitHub token in `.git/config` after checkout (`persist-credentials: false`), fixing the "artipacked" Medium SAST finding from Arnica's first scan of main (Day 16). The job never pushes, so nothing needs the token after checkout. Verified: PR CI green with the token removed before later steps (checkout log), local npm test + typecheck, Qodo local and PR reviews with 0 findings. Follow-up: confirm Arnica's rescan of main shows the finding resolved after merge.
<!-- SECTION:FINAL_SUMMARY:END -->
