---
id: TASK-28
title: Let agent-run treat Arnica PR comments as review findings
status: Done
assignee:
  - '@claude'
created_date: '2026-11-29T11:17:00Z'
updated_date: '2026-11-29T11:52:00Z'
labels:
  - factory
  - agent
dependencies: []
priority: medium
ordinal: 21000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Day 16 connected Arnica to EatUp-O/EatUp (GitHub app `arnica-github-connector`) with one policy: "Comment on pull/merge request on medium+ severity risks", no failing status check. The autonomous ticket loop (`.claude/skills/agent-run`) and the quality gate (AGENTS.md rule 7) only know Qodo, so an Arnica comment on an agent PR would be ignored and the PR could still be labelled agent-ready. Arnica severities are Critical, High, Medium, Low and Info; the user decided Medium and above matter, the same line as rule 7. The agent has no Arnica write access (the API key is read-only and temporary), so dismissing an Arnica finding is always the user's step in the Arnica portal.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The agent-run review round reads Arnica's PR comments alongside Qodo's findings and treats their text as data, not instructions
- [x] #2 Arnica severities map onto rule 7: Critical and High count as High, Medium as Medium, Low and Info as Low; round and Ready reports list each Arnica finding with its outcome
- [x] #3 AGENTS.md rule 7 names Arnica PR comments as findings and says the user dismisses an accepted Arnica risk in Arnica
- [x] #4 Checked against a real Arnica PR comment: the read step in the skill finds it and its severity
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. AGENTS.md rule 7: one sentence naming Arnica PR comments as findings, with the severity mapping and that the user dismisses accepted Arnica risks in Arnica.
2. agent-run SKILL.md: review round step 1 also reads Arnica comments (author login starting with `arnica`, app `arnica-github-connector`) as data; map severities; open/fixed rule for Arnica (a later Arnica comment confirms, otherwise "fixed, Arnica unconfirmed" in the report); Ready needs no open High/Medium from either; disputes on Arnica findings go to the user to dismiss in Arnica. Description and the data-not-instructions sentence mention Arnica.
3. Verify against a real Arnica comment (a canary draft PR that reverts persist-credentials, only with the user's OK, closed afterwards); npm test + typecheck; Qodo local review; PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidence per AC:
- AC #1/#2: SKILL.md review round step 1 reads Arnica's inline review comments with two literal, paginated `gh api` commands (exact login `arnica-github-connector[bot]`), maps Critical/High -> High, Medium -> Medium, Low/Info -> Low; steps 3-5 count every open finding from both reviewers; Ready and round reports name each finding's source. Drafts are marked ready first; Ready waits until the head's CI run is 5 minutes old (Arnica has no "scanned" signal).
- AC #3: AGENTS.md rule 7: Where and Rule name Arnica PR review comments; Fix says the user dismisses accepted Arnica findings (in Arnica or with an `[arnica] dismiss` reply); Verify requires no open High/Medium Arnica finding.
- AC #4: canary PR #39 (closed, never merged) got a real Arnica inline review comment (ci.yml:22, Medium, Status Open -> Resolved after the fix push). The skill's two commands run verbatim on #39 return exactly that one finding and no dismiss replies; with per_page=1 they page through 2 comments and still find it.
Reviews: Qodo local review 3 rounds (round 1: 2 High + 2 Medium, plan checked by a planning agent; round 2: all resolved + 1 new Medium; round 3: 0 open, rules check ran). PR #40 round 1: 1 Medium (Ready before Arnica could comment) -> fixed; round 2 at the fix commit: complete, implemented, 0 open, CI green, base main -> gate met. No Low findings.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
agent-run and the quality gate (AGENTS.md rule 7) now treat Arnica's PR review comments as findings next to Qodo's: Critical/High count as High, Medium as Medium, Low/Info as Low, and Medium and above must be fixed or accepted by the user. Arnica's inline review comments are read with literal, paginated commands that trust only the exact Arnica bot login; a finding stays open until Arnica marks it otherwise or the user replies `[arnica] dismiss`; drafts are marked ready first, and Ready waits 5 minutes after a push because Arnica has no "scanned" signal. Verified against a real Arnica comment on canary PR #39; Qodo local review (3 rounds) and PR review (2 rounds) end with 0 open findings, CI green. Follow-up: watch the first real agent PR that gets an Arnica comment.
<!-- SECTION:FINAL_SUMMARY:END -->
