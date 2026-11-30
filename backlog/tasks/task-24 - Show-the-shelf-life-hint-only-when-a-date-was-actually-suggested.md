---
id: TASK-24
title: Show the shelf-life hint only when a date was actually suggested
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-26T16:13:00Z'
updated_date: '2026-11-30T10:43:00Z'
labels:
  - frontend
milestone: m-1
dependencies: []
priority: low
type: bug
ordinal: 11650
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The add form shows "Suggested from typical shelf life. Check the package!" whenever the name matches a catalogue food, even when that food has no shelf life for the chosen place, so the date stays empty (for example Pasta with Fridge selected). The hint then points at a suggestion that is not there. Found by the flow walk while building TASK-21 (2026-11-26); older than that change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The hint shows only while the form holds a date it suggested from shelf life
- [x] #2 A matched food with no shelf life for the chosen place leaves the date empty and shows no hint
- [x] #3 Tests cover both cases
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Findings (local code + Qodo PR history): ItemFormPage's suggestion effect returned early without a match and only set the date when the catalogue had days for the place, so an untouched date was never cleared (Pasta in Fridge kept '', a switch from Milk/Fridge to Cupboard kept the stale Fridge date). The hint showed on 'match && !expiryTouched', independent of the date. PR #36 (TASK-26) added sentExpiryEstimated, which for a new item is exactly 'untouched and holds a date', and listed this bug as known; there are no component tests, so form logic is tested as pure lib functions.
1. Test first: suggestedExpiryDate(match, location, today) in lib/expiryEstimate returns today + shelf-life days, or '' when there is no match or no shelf life for the place.
2. Test first: formExpiryDate(enteredDate, expiryTouched, match, location, today) returns the user's own date once set, otherwise the current suggestion. ItemFormPage derives its date from it instead of copying the suggestion into state with an effect (revised after Qodo round 1: a same-name barcode scan left the effect's inputs unchanged and the date blank).
3. Show the hint on expiryEstimated (the same condition as 'Matches the package'), so it shows only while the form holds a suggested or stored estimated date.
4. Flow walk: Pasta in Fridge has an empty date and no hint; picking Cupboard suggests a date and shows the hint; back to Fridge clears both.
5. Checks, flow-walk skill, Qodo local review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented: web/src/lib/expiryEstimate.ts gains suggestedExpiryDate and formExpiryDate; ItemFormPage keeps only the user's own date (enteredExpiryDate) and derives the shown one, so a suggestion never outlives its food or place and a barcode scan gets it back even for the same name. The hint and 'Matches the package' share the expiryEstimated condition; editing the date and 'Matches the package' share enterDate. An unknown name now leaves the date empty, so the backend estimates it itself.

AC evidence:
- #1: flow walk 'the shelf-life hint shows only with a suggested date' (Cupboard: date today+365 and hint visible; back to Fridge: date empty, hint gone), existing walk steps add-milk / estimated-edit / matches-package still pass; Vitest formExpiryDate 'shows the suggestion until the user sets a date…' and 'drops a date the user hasn't set once it no longer fits the food or place'.
- #2: flow walk step 'pasta in the fridge gets no suggested date and no hint' (waits for the catalogue's best before so the match has arrived); Vitest suggestedExpiryDate 'suggests nothing when the food has no shelf life for the place'.
- #3: the tests above.

Checks: npm run typecheck OK, npm run lint OK, npm test OK (dotnet 306, Vitest 82).

Flow walk (Walking: the add form's expiry date and hint change): npm run walk 16/16 passed (phone + desktop). An earlier run had one phone failure in the unrelated 'eating soon' banner step right after a ~28-minute machine sleep; reruns passed.
| Step | Phone | Desktop | Proves |
|---|---|---|---|
| no-shelf-life-no-hint | OK | OK | AC2 |
| shelf-life-hint | OK | OK | AC1 |
| add-milk, estimated-edit, matches-package | OK | OK | hint unchanged for suggested and stored estimates; confirming keeps the date |
| other steps | OK | OK | main loop unchanged |

Qodo local review: round 1 (full, complete) found 'Same-name scan leaves the date blank' (Bug/Correctness, Medium): valid, fixed by deriving the date (formExpiryDate) instead of syncing it with an effect; unit-tested, since the walk can't scan. Round 2 (complete): resolved, no new findings. No Low findings.
<!-- SECTION:NOTES:END -->
