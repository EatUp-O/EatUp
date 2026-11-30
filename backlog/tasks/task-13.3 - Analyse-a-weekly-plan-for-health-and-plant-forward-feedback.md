---
id: TASK-13.3
title: Analyse a weekly plan for health and plant-forward feedback
status: Done
assignee:
  - '@claude'
created_date: '2026-11-05T13:01:00Z'
updated_date: '2026-11-30T14:32:00Z'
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
- [x] #1 A pure domain function turns a week of meals plus profile into a list of feedback items
- [x] #2 Unit tests cover each rule, an empty week, a vegan profile and an allergy profile
- [x] #3 Feedback texts exist in en, nb and fi
- [x] #4 A planned meal can be marked as fast food, stored and returned by the meal-plan API, and the fast-food rule counts those meals (product owner, PR #51)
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented: backend/src/EatUp.Api/Domain/WeeklyFeedback.cs, WeeklyFeedbackRules.Analyse(meals, profile, catalog) returns WeeklyFeedback(Kind, Count, Swap, Suggestions) for four rules over recipe meals: NoOmega3, LowProteinDays (2+ days), FastFood (3+), RedMeat (more than 3, swap the extra). Suggestions drop foods the diet excludes (SuggestionEngine.IsSuitable) or that carry one of the user's allergens; legumes carry soy, peanut and lupin. Texts in web/src/i18n (weeklyFeedback group) keyed by the C# enum names, for TASK-13.4 to show. Thresholds and placement logged in docs/decisions.md.

AC evidence:
- #1: WeeklyFeedbackRules.Analyse is a pure static function (no EF/HTTP), WeeklyFeedbackTests.
- #2: WeeklyFeedbackTests (19 pass): each rule with and without its threshold (A_week_without_omega3…, One_omega3_meal…, Two_days_whose_meals_all_lack_protein…, One_low_protein_day…, Fast_food_three_times… / twice…, Red_or_processed_meat_more_than_three_times… / three_times…), An_empty_week_gets_no_feedback, A_vegan_gets_only_plant_suggestions, A_vegetarian_is_not_told_to_eat_fish, Suggestions_leave_out_foods_with_the_users_allergens, A_legume_allergy_leaves_out_beans_and_lentils_but_keeps_the_feedback (soy, peanut, lupin), A_vegan_with_a_soy_allergy_still_hears_about_low_protein_days, free-text and retired-recipe cases.
- #3: weeklyFeedback texts in en.ts, nb.ts and fi.ts (the Strings type enforces the same keys); Vitest 'list suggested foods with "or" in their own language' checks the joined list in all three; nb and fi checked by the copywriter skills.

Copy: Norwegian copywriter changed LowProteinDays ('Lite protein på N av dagene'), RedMeat ('Bytt gjerne ut N av dem') and Legumes ('bønner og linser'); Finnish copywriter changed RedMeat ('Vaihtaisitko niistä N?'), tryFoods (no colon) and Legumes ('papuja ja linssejä'). Both flagged the English double 'or' and double 'Try', fixed in en.ts. Open for the product owner: 'uka'/'uken' and 'meieriprodukter'/'melkeprodukter' in nb; 'Fast food' vs the rule's ultra-processed meaning (ready meals) in all languages.

Flow walk skipped: nothing on screen changes until TASK-13.4.
Checks: npm run typecheck, lint, npm test (dotnet 325, Vitest 83), npm run e2e 13/13.
Qodo local review: round 1 found 'Legume suggestions reach users allergic to soy, peanut or lupin' (Security, High): valid, fixed test-first after a planning agent checked the plan; round 2 resolved it with no new findings. No Low findings.

Blocked on PR #51 (Qodo PR review, 2 Medium, both valid): the fast-food rule can never fire (every catalogue recipe has UltraProcessed false, free text isn't judged), and its text says 'Fast food' although the tag covers ready meals too. Asked the product owner to choose: drop the rule for now, match fast-food words in free text, keep it for TASK-13.4 (accepted risk), or add ready-meal recipes. The wording follows the answer.

PR: https://github.com/EatUp-O/EatUp/pull/51. AC #4 evidence: MealPlanApiTests A_meal_remembers_whether_it_is_fast_food and A_meal_sent_without_the_fast_food_mark_is_not_fast_food; DatabaseSetupTests Upgrading_keeps_planned_meals_and_counts_none_as_fast_food; WeeklyFeedbackTests Meals_marked_as_fast_food_three_times_are_flagged, A_week_of_fast_food_free_text_gets_only_the_fast_food_feedback, A_recipe_meal_marked_as_fast_food_counts_too; Vitest 'API contract › lets a planned meal leave out the fast-food mark'. Qodo PR review: round 1 fixed 'Fast-food feedback can never fire' and 'Ready meals are mislabeled as fast food' (Medium, by the product owner's fast-food mark: PlannedMeals.FastFood column via migration AddPlannedMealFastFood, optional fastFood in the meal-plan API, the ultra-processed recipe tag removed); round 2 fixed 'Planner clients must set an optional flag' (Medium: PlannedMealInput.FastFood is bool? = null like ItemInput.ExpiryEstimated). Qodo marked all three implemented on the head; Arnica: no findings. Checks: typecheck, lint, npm test (dotnet 330, Vitest 84), e2e 13/13, CI passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Rule-based weekly health and plant-forward feedback (PLAN.md phase 7) as a pure domain function: WeeklyFeedbackRules.Analyse(meals, profile, catalog) returns structured feedback for no omega-3 source, low protein on 2+ days, fast food 3+ times and red or processed meat more than 3 times (swap the extra for legumes). Suggested foods respect the diet and allergies (legumes left out for soy, peanut and lupin). Fast food is a mark on the planned meal set by the user (product owner, PR #51), stored in a new PlannedMeals.FastFood column and optional in the meal-plan API; the recipes' always-false ultra-processed tag is gone. Texts in en, nb and fi (copywriter-checked) in the web dictionaries, keyed by the C# enum names for TASK-13.4 to show; thresholds and choices in docs/decisions.md. Verified by 21 WeeklyFeedbackTests cases, API and upgrade tests, a type-level contract test, typecheck, lint, npm test and e2e. Follow-ups for the product owner: tune thresholds; nb 'uka'/'uken' and 'meieriprodukter'/'melkeprodukter'. TASK-13.4 must show feedback without a 'Try …' line when no suggestion fits, and offer the fast-food mark.
<!-- SECTION:FINAL_SUMMARY:END -->
