---
id: TASK-12
title: >-
  Group food as Throw away, Check the package, Eat now, Within 2 days and Later
  on phone and desktop
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-05T13:01:00Z'
updated_date: '2026-11-29T14:16:00Z'
labels:
  - frontend
  - design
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
- [x] #1 Phone and desktop show the same groups: "Throw away :(", "Check the package", "Eat now", "Within 2 days" and "Later"
- [x] #2 "Eat now" holds food for today and best-before food still worth checking, which keeps its look, smell and taste advice
- [x] #3 "Throw away :(" stands apart visually from the food to eat
- [x] #4 Food the catalogue does not know, past its date, shows under "Check the package" with its check-the-package advice, not under "Throw away :("; switching it to best before moves it to the food to eat
- [x] #5 The flow walk shows every group at phone and desktop size, and `docs/decisions.md` is updated
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Research (Qodo PR history #31, #32, #41 + local code): groups come from the backend Urgency enum (Expiry.FreshnessOf); unknown use-by food past its date was Urgency.Expired with ExpiryAdvice.CheckPackage; the web page grouped by urgency in one auto-fit grid; suggestions and the daily reminder use DaysLeft, not Urgency, so they are unaffected.
1. Domain, test-first: new Urgency.CheckPackage for unknown use-by food past its date (any number of days), keeping its CheckPackage advice; regenerate the OpenAPI contract.
2. Web: rename Today to Eat now, add Check the package in en/nb/fi; two rows of groups (Throw away + Check the package, then Eat now / Within 2 days / Later); throw-away card flat and dashed (.card-out); yellow tone for Check the package.
3. Flow walk: seed Kimchi in the kitchen, new step for the two rows and the dashed card; existing past-date steps change only after the product owner agrees (flow-walk rule).
4. docs/decisions.md: new 2026-11-29 entry, annotate the 2026-11-02 and 2026-11-26 entries.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Blocked (PR #42, https://github.com/EatUp-O/EatUp/pull/42): implementation done and npm test/typecheck/lint pass; npm run walk passes 10 of 12. The existing flow-walk step 'use-by and unknown food are to throw away, best-before food to eat after a check' still expects Kimchi under 'Throw away :('; AC #4 moves it to 'Check the package'. The flow-walk rule says such a step changes only after the product owner agrees. Proposed: step 1 expects Kimchi under 'Check the package' (and not under 'Throw away :('), step 3 opens it from there, Kimchi comes from the kitchen seed. Question: may the agent change those two steps as proposed, or should they read differently? Reply /agent continue <answer> on PR #42 to resume.

Round 1 (PR #42): the product owner agreed to the walk step change ('/agent continue yes mark as check the package'). The past-date step now expects Kimchi under 'Check the package', not 'Throw away :(', and opens it from there. Checks: xUnit 297, Vitest 57, typecheck, lint pass; npm run walk 12/12 (phone Pixel 7, desktop 1440x900). Screenshots: kitchen, groups, past-date-groups, past-date-kimchi-to-check and eggs-eaten OK at both sizes; Throw away alone on its desktop row stretches to full width.

Ready on PR #42 (https://github.com/EatUp-O/EatUp/pull/42). AC evidence: #1 walk steps kitchen + groups (phone and desktop) show the five headings; #2 ExpiryTests (best-before window -> Urgency.Today with LookSmellTaste) and the groups/past-date-groups screenshots (Yoghurt, Bread under Eat now); #3 walk step groups checks the dashed Throw away card and that the clean-up groups start below the food to eat; #4 Unknown_use_by_food_past_its_date_is_to_check_the_package_not_to_throw_away (-1, -30), Food_past_its_date_says_whether_to_check_it_or_throw_it_out, walk steps past-date-groups and past-date-kimchi-to-check; #5 walk 12/12 at Pixel 7 and 1440x900, docs/decisions.md 2026-11-29 entry. Quality gate: Qodo PR review complete at head, 0 findings; Arnica no findings; CI passed.

PR #42 continue (product owner): merged main; norwegian-copywriter and finnish-copywriter kept urgency.CheckPackage and urgency.Today unchanged (nb: Sjekk pakken, Spis nå; fi: Tarkista pakkaus, Syö nyt); the kitchen now shows the food to eat first and the clean-up groups (Throw away, Check the package) after it, on phone and desktop. Checks: xUnit 297, Vitest 57, typecheck, lint; walk 12/12.

Ready again on PR #42 (https://github.com/EatUp-O/EatUp/pull/42) after the product owner's continue: the walk step groups checks that the clean-up groups start below the food to eat. Gate: Qodo review of the reorder commit complete, 3 Low findings left for the product owner; Arnica no findings; CI passed.

Product owner asked to fix two of the Low findings: a group alone on its desktop row now keeps the column width (grid auto-fill instead of auto-fit; walk step lone-group compares its width with Eat now), and the row order moved to web/src/lib/kitchenRows.ts, whose test checks every urgency has exactly one row so no food is left off the kitchen. The note on AC #3 now states the current order.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Phone and desktop show the same five kitchen groups: Eat now (was Eat today), Within 2 days and Later first, then the clean-up groups Throw away :( and Check the package on a row of their own (product owner's order, PR #42). The domain has a new Urgency.CheckPackage: use-by food the catalogue doesn't know, past its date (however long), keeps its check-the-package advice under its own group instead of Throw away :(, per the 2026-11-29 decision; switched to best before it moves to Eat now for the 2-day fallback window. The throw-away card is flat and dashed on a lavender wash. Banner, suggestions and the daily reminder are unchanged. Verified with xUnit 297, Vitest 57, typecheck, lint and npm run walk 12/12 at phone and desktop size. The nb/fi copywriters kept Sjekk pakken, Spis nå, Tarkista pakkaus, Syö nyt; a native speaker still reviews them. Known: on desktop a clean-up group alone on its row stretches to full width.
<!-- SECTION:FINAL_SUMMARY:END -->
