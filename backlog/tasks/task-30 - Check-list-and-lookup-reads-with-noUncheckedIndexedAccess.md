---
id: TASK-30
title: Check list and lookup reads with noUncheckedIndexedAccess
status: Done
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
- [x] #1 `noUncheckedIndexedAccess` is on in web/tsconfig.app.json
- [x] #2 Every place the stricter check flags handles a missing item on purpose, with a test where the user-visible behaviour of a missing item matters
- [x] #3 npm run typecheck, npm test and CI pass with the setting on
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Day 18 run: the setting-only commit failed CI on purpose (run 46273337007, Typecheck: api.test.ts:47, dates.ts:11 x3, strings.ts:43). Qodo `/checks` answered that it was deprecated on 2026-10-01; a `.pr_agent.toml` with automatic CI feedback got no feedback on the next red run (46274255909) and was removed again (Qodo's review flagged it for sending CI logs to Qodo). A separate read-only agent diagnosed a code problem, not flaky or environment: fix, don't rerun.
Evidence per AC:
- AC #1: web/tsconfig.app.json has "noUncheckedIndexedAccess": true.
- AC #2: addDays parses YYYY-MM-DD and throws otherwise (test 'refuses a date that is not YYYY-MM-DD instead of making NaN dates', red before the fix); detectLanguage defaults the primary subtag (split always returns one element; existing detectLanguage tests); api.test.ts asserts toHaveBeenCalledOnce before reading lastCall.
- AC #3: npm run typecheck, npm test (297 xUnit + 60 Vitest), npm run lint pass; CI run 46275072570 green at the fix commit.
Reviews: local review clean (1 Low). PR review complete at the fix commit: the Medium (CI logs to Qodo) implemented; the High (typecheck red) left pending by Qodo despite the fix, marked implemented on the user's OK; 1 Low left for the user (a malformed date throws inside the form's effect).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Turned on TypeScript's noUncheckedIndexedAccess for the web app and handled the 5 reads it flagged: addDays now refuses a date that isn't YYYY-MM-DD instead of producing NaN dates (new test, red first), detectLanguage defaults the language subtag, and the API header test asserts the call before reading it. The first commit carried the setting alone so CI failed for real for Day 18; Qodo's CI feedback was unavailable (`/checks` retired, the automatic setting gave nothing). Typecheck, tests, lint and CI pass. Low for the user: a malformed date now throws inside the item form's effect (not reachable from today's only caller).
<!-- SECTION:FINAL_SUMMARY:END -->
