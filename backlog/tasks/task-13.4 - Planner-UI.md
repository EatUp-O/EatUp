---
id: TASK-13.4
title: Planner UI
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-05T13:01:00Z'
updated_date: '2026-12-01T07:13:00Z'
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
- [ ] #1 A user can pick a recipe or type free text for any day and slot, and move between weeks
- [ ] #2 Weekly feedback is shown on the same screen and updates after each change
- [ ] #3 Texts exist in en, nb and fi; component tests cover adding and removing a meal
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
