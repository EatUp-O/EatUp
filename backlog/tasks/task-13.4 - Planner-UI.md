---
id: TASK-13.4
title: Planner UI
status: Done
assignee:
  - '@claude'
created_date: '2026-11-05T13:01:00Z'
updated_date: '2026-12-01T07:51:00Z'
labels:
  - frontend
milestone: m-3
dependencies:
  - TASK-13.2
  - TASK-13.3
parent_task_id: TASK-13
priority: medium
type: feature
ordinal: 13400
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The screen where users fill in a week and see the feedback. Mobile-first, following the existing visual design (web/src/index.css tokens, icons in web/src/icons.tsx).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A user can pick a recipe or type free text for any day and slot, and move between weeks
- [x] #2 Weekly feedback is shown on the same screen and updates after each change
- [x] #3 Texts exist in en, nb and fi; component tests cover adding and removing a meal
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Findings (local code + Qodo PR history): the meal-plan API (TASK-13.2, MealPlanEndpoints.cs) stores recipe or free-text meals per day and slot, now with a fast-food mark (PR #51); WeeklyFeedbackRules.Analyse (TASK-13.3) returns kind, count, swap and suggested foods, and the texts already sit in web/src/i18n weeklyFeedback, keyed by hand until this task generates the types; docs/decisions.md says to skip the 'Try …' line when a feedback item has no suggestions and that the planner adds the untranslated API error texts (meal, slot, date, recipeKey, freeText). There is no recipe list endpoint and no React component test setup yet.
1. API: GET /api/recipes (key, title in the user's language, minutes) for recipes that fit the profile's diet and allergies, reusing the suggestion engine's check; MealPlanDto gains the week's feedback from WeeklyFeedbackRules. Backend tests first. npm run gen:api, then type the weeklyFeedback dictionary keys against the generated enums.
2. Web: a Plan tab and /plan route; PlannerPage with week navigation (Monday weeks, computed in a tested lib helper), 7 days x breakfast/lunch/dinner, an add form per slot (recipe from a list or free text, with a fast-food checkbox), a remove button per meal, and a feedback card; every change invalidates the week, so plan and feedback refresh together.
3. Component tests with @testing-library/react and jsdom (free dev dependencies): adding and removing a meal, and the feedback card.
4. Texts in en/nb/fi incl. the API error texts; nb/fi via the copywriter skills.
5. Flow walk: plan a week at phone and desktop size, see feedback appear and update.
6. Checks, e2e, Qodo local review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented: GET /api/recipes (recipes that fit the profile's diet and allergies, via SuggestionEngine.Fits, now shared with the suggestions) and the week's feedback inside MealPlanDto. Web: a Plan tab (/plan) with PlannerPage: week navigation, 7 days x breakfast/lunch/dinner, an add form per slot (recipe from the list or free text, fast-food checkbox), one-tap remove, and a feedback card (sticky beside the days on desktop, above them on phones) that leaves out the 'Try …' line when nothing fits and says 'Only recipes can be checked' for a week of free text. Every change refreshes the week, so plan and feedback update together. Component test setup: @testing-library/react, @testing-library/dom, jsdom (dev; npm audit's 5 issues were there before).

AC evidence:
- #1: PlannerPage tests 'adds a free-text meal to a day and slot', 'adds a recipe chosen from the list', 'moves between weeks'; walk test 'planning a week shows feedback that follows each change' (phone + desktop).
- #2: PlannerPage test "shows the week's feedback with its suggestions"; MealPlanApiTests.A_week_comes_with_its_feedback; walk steps 'three takeaway dinners bring fast-food feedback' and 'removing a takeaway updates the feedback at once'.
- #3: planner, nav.plan and apiErrors texts in en/nb/fi (Strings type enforces keys), nb and fi checked by the copywriter skills; PlannerPage tests 'adds a free-text meal…', 'adds a recipe…' and 'removes a meal'.

Flow walk (Walking: new planner screen and a fourth tab): npm run walk 20/20 (phone + desktop). Screenshots planner-empty, planner-feedback, planner-removed OK at both sizes after moving meals onto their own line under the slot header (they were squeezed beside it on phones).

Checks: npm run typecheck, lint, npm test (dotnet 333, Vitest 99), npm run e2e 13/13.
Qodo local review: round 1 found three Medium (failed removals give no explanation; recipe load failures look like no recipes; unassessed meals appear balanced), all fixed test-first; round 2 resolved them and found 'Cancelled meals still appear in the plan' (Medium), fixed test-first by disabling Cancel while saving; round 3 resolved it with no new findings. No Low findings.

PR: https://github.com/EatUp-O/EatUp/pull/53. Qodo PR review round 1: 'Mixed weeks appear balanced too soon' (Medium) fixed in Agent round 1 with a partlyChecked verdict (feedbackState tests), copywriter-checked in nb/fi; Qodo marked it implemented on the head. Low findings for the product owner, left unchanged: 'Recipe picker ignores the user's alphabet order' (titles sorted with the server culture, not the user's language) and 'Unavailable recipes are described as typed-in meals' (a planned recipe that left the catalogue has no title, so the partlyChecked text calls it typed in). Arnica: no findings. Checks: typecheck, lint, npm test (dotnet 333, Vitest 100), e2e 13/13, walk 20/20, CI passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
A Plan tab where users plan a week of meals and see how it looks while they plan. Each day has breakfast, lunch and dinner; a meal is a recipe that fits the profile's diet and allergies (new GET /api/recipes, sharing SuggestionEngine.Fits with the suggestions) or free text with an optional fast-food mark; meals are removed with one tap and weeks are browsed with previous/next. The week's feedback comes inside the meal-plan response, so plan and feedback refresh together after every change; the card shows suggestions only when some fit and only calls the week balanced when every meal could be checked (empty, notChecked, partlyChecked, balanced). Errors from removing a meal or loading recipes are shown. Texts in en, nb and fi (copywriter-checked), including the meal-plan API errors. Verified by 8 PlannerPage component tests (new jsdom setup), planner lib and backend tests, typecheck, lint, e2e and the flow walk (phone + desktop). Follow-ups for the product owner: two Low Qodo findings (recipe sort culture; retired recipes called typed-in) and the tab and word choices listed in the PR.
<!-- SECTION:FINAL_SUMMARY:END -->
