---
id: TASK-24
title: Show the shelf-life hint only when a date was actually suggested
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-26T16:13:00Z'
updated_date: '2026-11-30T10:03:00Z'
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
- [ ] #1 The hint shows only while the form holds a date it suggested from shelf life
- [ ] #2 A matched food with no shelf life for the chosen place leaves the date empty and shows no hint
- [ ] #3 Tests cover both cases
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Findings (local code + Qodo PR history): ItemFormPage's suggestion effect returns early without a match and only sets the date when the catalogue has days for the place, so an untouched date is never cleared (Pasta in Fridge keeps '', a switch from Milk/Fridge to Cupboard keeps the stale Fridge date). The hint shows on 'match && !expiryTouched', independent of the date. PR #36 (TASK-26) added sentExpiryEstimated, which for a new item is exactly 'untouched and holds a date', and listed this bug as known; there are no component tests, so form logic is tested as pure lib functions.
1. Test first: suggestedExpiryDate(match, location, today) in lib/expiryEstimate returns today + shelf-life days, or '' when there is no match or no shelf life for the place.
2. ItemFormPage: while the date is untouched, set it to suggestedExpiryDate (clears a stale suggestion; an unknown name leaves the date to the backend, as sentExpiryEstimated already assumes).
3. Show the hint on expiryEstimated (the same condition as 'Matches the package'), so it shows only while the form holds a suggested or stored estimated date.
4. Flow walk: Pasta in Fridge has an empty date and no hint; picking Cupboard suggests a date and shows the hint.
5. Checks, flow-walk skill, Qodo local review.
<!-- SECTION:PLAN:END -->
