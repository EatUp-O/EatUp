---
id: TASK-29
title: Add Norwegian and Finnish copywriter skills
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-29T13:40:00Z'
updated_date: '2026-11-29T13:43:00Z'
labels:
  - factory
  - i18n
dependencies: []
priority: medium
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Agents write the nb and fi UI text themselves while building a ticket and only flag it for a native speaker (TASK-12 / PR #42 did so for "Sjekk pakken", "Spis nå", "Tarkista pakkaus", "Syö nyt"). In the Day 17 review the product owner expected a separate agent focused on language to check new text, and asked for norwegian-copywriter and finnish-copywriter skills, then a rerun of PR #42's texts with them. The product owner still reviews the texts afterwards.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A norwegian-copywriter and a finnish-copywriter skill exist in .claude/skills, each running as its own agent (context: fork), rewriting only the given or changed keys in its own dictionary and reporting key, English, before, after and why
- [ ] #2 The skills keep keys, types, placeholders and plural logic intact and use the established food-label terms of each language
- [ ] #3 agent-run and AGENTS.md say that new or changed nb/fi text goes through these skills before the local review
- [ ] #4 Tried on real text: each skill run on PR #42's new keys, with its report saved in the task notes
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Write .claude/skills/norwegian-copywriter/SKILL.md and finnish-copywriter/SKILL.md (context: fork, tools Read/Grep/Glob/Edit/Bash): input keys or the diff against origin/main, read en.ts meaning and where each string shows, rewrite only those values, report a table.
2. One line each in agent-run step 2.4 and the AGENTS.md project note: new or changed nb/fi text goes through the skills before the local review.
3. Try both skills on PR #42's new keys (urgency.CheckPackage, urgency.Today) without committing to #42; save the reports in the task notes. The rewrite on #42 itself goes through /agent continue.
4. npm test, typecheck; Qodo local review; PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Trial on PR #42's new keys (2026-11-29), each skill run as its own agent in a throwaway worktree at #42's head; nothing committed to #42:
- norwegian-copywriter: urgency.CheckPackage "Sjekk pakken" kept (everyday word, shorter than English, matches three other nb strings); urgency.Today "Spis nå" kept (short command, du form); neighbours Kast :( / Innen 2 dager / Senere kept, no clash. Typecheck passed. For a native speaker: "Spis nå" vs "Spis i dag" (more exact for food dated today, but the English became "Eat now" on purpose); "Sjekk pakken" vs the softer "Se på pakken".
- finnish-copywriter: urgency.CheckPackage "Tarkista pakkaus" kept (16 chars, matches inventory.checkPackage and inventory.estimated); urgency.Today "Syö nyt" kept (sinä imperative); neighbours Heitä pois :( / 2 päivän sisällä / Myöhemmin kept. Typecheck passed. For a native speaker: "Syö nyt" vs "Syö heti" (a little more urgent).
Both skills listed the keys, read the English meaning and where the strings show (InventoryPage.tsx group h2), checked heading length, and reported a full table including unchanged keys.
<!-- SECTION:NOTES:END -->
