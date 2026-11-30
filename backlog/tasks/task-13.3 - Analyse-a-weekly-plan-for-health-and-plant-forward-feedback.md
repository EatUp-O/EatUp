---
id: TASK-13.3
title: Analyse a weekly plan for health and plant-forward feedback
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-05T13:01:00Z'
updated_date: '2026-11-30T13:23:00Z'
labels:
  - backend
  - domain
milestone: m-3
dependencies:
  - TASK-13.1
  - TASK-13.2
parent_task_id: TASK-13
priority: medium
type: feature
ordinal: 13300
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rule-based weekly feedback, no paid AI (PLAN.md phase 7): e.g. "no fish/omega-3 source this week" (suggest walnuts, flax, chia for vegans), "low protein on 3 days", "fast food 4x", "red meat 5x, try swapping two for legumes". Must respect diet and allergies.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A pure domain function turns a week of meals plus profile into a list of feedback items
- [ ] #2 Unit tests cover each rule, an empty week, a vegan profile and an allergy profile
- [ ] #3 Feedback texts exist in en, nb and fi
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Findings (local code + Qodo PR history): recipes carry NutritionTags (Protein, Omega3, VegetablePortions, UltraProcessed; docs/decisions.md 2026-11-19); a week is a list of MealChoice (date, slot, recipe key or free text; TASK-13.2). SuggestionEngine.IsSuitable already decides diet fit from animal products; Ingredient allergens follow the 14 EU allergens. The catalogue has no walnuts, flax or chia, and no endpoint exposes feedback yet: TASK-13.4 adds the endpoint and the screen.
1. Test first (WeeklyFeedbackTests): one test per rule, an empty week, a week of free text only, a vegan profile and an allergy profile.
2. Domain/WeeklyFeedback.cs: WeeklyFeedbackRules.Analyse(meals, profile, catalog) returns WeeklyFeedback(Kind, Count, Swap, Suggestions). Rules, over recipe meals only (free text has no tags): NoOmega3 (no omega-3 recipe in a week with recipes; suggests oily fish, walnuts, flaxseed, chia seeds), LowProteinDays (2+ days whose meals are all recipes without a protein source; suggests legumes, eggs, dairy), FastFood (3+ ultra-processed meals), RedMeat (red or processed meat more than 3 times; swap the extra for legumes). Suggestions drop foods the diet excludes (IsSuitable) or that contain one of the user's allergens.
3. Texts in web/src/i18n (en, nb, fi) keyed by the kinds and suggestion foods, as AGENTS.md puts UI text there; TASK-13.4 types them against the generated API. nb and fi through the copywriter skills.
4. Log the thresholds and the text placement in docs/decisions.md.
5. Checks, Qodo local review. Flow walk skipped: nothing on screen changes until TASK-13.4.
<!-- SECTION:PLAN:END -->
