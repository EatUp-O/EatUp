---
id: TASK-29
title: Add Norwegian and Finnish copywriter skills
status: Done
assignee:
  - '@claude'
created_date: '2026-11-29T13:40:00Z'
updated_date: '2026-11-29T13:50:00Z'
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
- [x] #1 A norwegian-copywriter and a finnish-copywriter skill exist in .claude/skills, each running as its own agent (context: fork), rewriting only the given or changed keys in its own dictionary and reporting key, English, before, after and why
- [x] #2 The skills keep keys, types, placeholders and plural logic intact and use the established food-label terms of each language
- [x] #3 agent-run and AGENTS.md say that new or changed nb/fi text goes through these skills before the local review
- [x] #4 Tried on real text: each skill run on PR #42's new keys, with its report saved in the task notes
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

Full trial reports (as returned by each skill's agent):

norwegian-copywriter (nb.ts unchanged; typecheck `tsc -b` passed)

| key | English | before | after | why |
|---|---|---|---|---|
| urgency.CheckPackage | Check the package | Sjekk pakken | Sjekk pakken | kept: already natural. It is the everyday word ("emballasjen" is stiffer), at 12 characters it is shorter than the English, and it matches the other nb strings: inventory.checkPackage «Sjekk pakken først…», form.expiryHint «Sjekk pakken!» and inventory.estimated «…sjekk pakken». |
| urgency.Today | Eat now | Spis nå | Spis nå | kept: already natural. It is a short, urgent command, it matches the new English, and like «Kast» and «Sjekk» it addresses the user as du. |
| urgency.Expired (neighbour) | Throw away :( | Kast :( | Kast :( | kept: no clash. It uses the same command form as «Sjekk pakken» and «Spis nå». |
| urgency.Soon (neighbour) | Within 2 days | Innen 2 dager | Innen 2 dager | kept: no clash. It is a time phrase like the English. |
| urgency.Later (neighbour) | Later | Senere | Senere | kept: no clash. |

For a native speaker: «Spis nå» or «Spis i dag» (more exact for food dated today and sits better next to «Innen 2 dager», but the English became "Eat now" on purpose); «Sjekk pakken» or «Se på pakken» (softer; «Sjekk pakken» already appears in three other places).

finnish-copywriter (fi.ts unchanged; typecheck `tsc -b` passed)

| key | English | before | after | why |
|---|---|---|---|---|
| urgency.CheckPackage | Check the package | Tarkista pakkaus | Tarkista pakkaus | kept: already natural. It is a short imperative (16 chars) that fits the phone heading, and it matches inventory.checkPackage ("Tarkista pakkaus ensin…") and inventory.estimated ("…tarkista pakkaus"). |
| urgency.Today | Eat now | Syö nyt | Syö nyt | kept: already natural. It is a short imperative in the sinä voice, and it follows the English change from "Eat today" (the old "Syö tänään" was already replaced in this PR). |
| urgency.Expired (neighbour) | Throw away :( | Heitä pois :( | Heitä pois :( | kept: no clash. |
| urgency.Soon (neighbour) | Within 2 days | 2 päivän sisällä | 2 päivän sisällä | kept: no clash. |
| urgency.Later (neighbour) | Later | Myöhemmin | Myöhemmin | kept: no clash. |

For a native speaker: "Syö nyt" or "Syö heti" (a little more urgent, may suit the group after "Throw away" and "Check the package").

Evidence per AC:
- AC #1: .claude/skills/norwegian-copywriter and finnish-copywriter, `context: fork`, step 1 limits the keys to the input or the diff against origin/main, step 4 edits only the own dictionary, step 5 reports key/English/before/after/why. After PR round 1 the tools are scoped: Edit(web/src/i18n/nb.ts|fi.ts), Bash(git diff:*), Bash(npm run typecheck).
- AC #2: step 4 keeps keys, types, placeholders, plural choices and the file comment; step 3 names the food-label terms (Best før, Siste forbruksdag, Se, lukt, smak; Parasta ennen, Viimeinen käyttöpäivä, Katso, haista, maista). Note: the trial changed no value, so the edit path itself is untested (Low finding, left for the user).
- AC #3: agent-run step 2.4 and the AGENTS.md project note on UI text.
- AC #4: full trial tables above.
Reviews: local round 1 Medium (summarised reports) fixed; local round 2 clean. PR #43 round 1 Medium (unrestricted Bash/Edit) fixed; round 2 complete at the fix commit, implemented, 0 open High/Medium, CI green, no Arnica findings. Lows left for the user: edit path never exercised; rerunning without input can rewrite translations the user already settled.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added norwegian-copywriter and finnish-copywriter skills. Each runs as its own agent, rewrites only the given or changed keys in its own dictionary (tool scope limited to that file, git diff and the typecheck), uses each language's food-label words, and reports key, English, before, after and why plus choices for a native speaker. agent-run and AGENTS.md send new or changed nb/fi text through them before the local review; the user still reviews translations. Tried on PR #42's new keys: both kept the texts as natural. Follow-ups: the edit path is untested until a skill changes a value (next: PR #42's rerun), and a rerun without input could rewrite translations the user already settled.
<!-- SECTION:FINAL_SUMMARY:END -->
