---
id: TASK-22
title: Confirm eating, throwing out and deleting with a second tap
status: Done
assignee:
  - '@claude'
created_date: '2026-11-26T13:31:00Z'
updated_date: '2026-11-30T13:11:00Z'
labels:
  - frontend
  - design
milestone: m-1
dependencies:
  - TASK-21
priority: medium
type: enhancement
ordinal: 11700
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
One tap on an inventory row's eaten or bin button records the food at once, and Delete on the edit screen removes the item, so a slip records the wrong outcome and skews the waste statistics. The product owner wants an extra click that says what the action does before it happens (2026-11-26). A two-step button gives that without a dialog in the way; an undo bar was the alternative considered (one tap, then "Undo" for a few seconds), which would need undo support in the API.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The first tap on a row's eaten or bin button turns it into a labelled confirm ("Eaten?" or "Throw out?") and records nothing; a second tap records it
- [x] #2 An unconfirmed button goes back to normal after a few seconds or when the user taps elsewhere, without recording anything
- [x] #3 Every button on the edit screen that records or deletes the item asks the same way before acting
- [x] #4 It works by touch on phone and by mouse and keyboard on desktop, and the confirm text is in en, nb and fi
- [x] #5 The flow walk shows the confirm step at phone and desktop size
- [x] #6 The edit screen's two eaten buttons have distinct labels, one for all of it and one for the amount typed (product owner, 2026-11-26)
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Findings (local code + Qodo PR history): rows in InventoryPage (ItemRow) call consume.mutate on one tap of two icon buttons; the edit screen (ItemFormPage) has 'Mark used' (amount), 'Mark used' (all), 'Thrown away' and 'Delete', all acting on one tap. PR #35 (TASK-21) gave both eaten buttons the knife-and-fork icon and a walk step that expects two buttons named exactly 'Mark used'. No undo exists in the API, so the ticket's two-step button fits without API changes. There is no React component test setup; behaviour is proven in the flow walk (Playwright, phone + desktop).
1. ConfirmButton (web/src/features/inventory/ConfirmButton.tsx): first tap shows the confirm label and records nothing; second tap acts; it disarms after 4 s, on a tap or click anywhere else (document pointerdown), on blur (keyboard focus moving away) and on Escape. type=button, keyboard Enter/Space work as clicks.
2. Rows: eaten -> 'Eaten?', bin -> 'Throw out?'.
3. Edit screen: the outcome card becomes its own component; 'Mark this much eaten' (confirm '<amount> <unit> eaten?'), 'Mark all of it eaten' ('All of it eaten?'), 'Thrown away' ('Throw out?'), 'Delete' ('Delete for good?'). Save stays one tap (it records an edit, not an outcome).
4. Texts in en, nb, fi; nb and fi through the copywriter skills.
5. Flow walk: new steps for the row confirm (phone + desktop screenshots), timeout, tap elsewhere, keyboard, and the edit screen confirms. Existing steps that tap these buttons once (eggs eaten, lone group, both eaten buttons) change only after the product owner agrees.
6. Checks, Qodo local review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented: ConfirmButton (web/src/features/inventory/ConfirmButton.tsx) turns a button into its confirm label on the first tap and acts only on the second; it goes back after 4 s, on a tap/click anywhere else (document pointerdown, since touch browsers don't always move focus), on blur and on Escape. Used on the row eaten/bin buttons and on the edit screen's four outcome buttons, now in an OutcomeCard component. Save stays one tap (it records an edit, not an outcome). New .btn-confirm style (inverted ink) marks a button waiting for its second tap.

AC evidence (npm run walk, test 'eating, throwing out and deleting ask first', phone with tap() and desktop with click(), 18/18 pass):
- #1: steps 'the first tap on eaten asks "Eaten?" and records nothing' (waste stats unchanged), 'a second tap records it', 'the first tap on the bin asks "Throw out?"'.
- #2: steps 'tapping elsewhere puts it back without recording', 'left alone, it goes back after a few seconds'.
- #3: steps 'every button on the edit screen that records or deletes asks first' (all four, only the last tapped stays armed), 'a second tap on delete removes the item'.
- #4: tap on phone, click on desktop, step 'the keyboard asks the same way, and Escape cancels'; texts in en, nb, fi (the Strings type enforces the same keys; nb and fi checked by the copywriter skills).
- #5: screenshots row-confirm-eaten, row-confirm-throw-out and edit-confirm-delete at phone and desktop size.
- #6: 'Mark this much eaten' and 'Mark all of it eaten'; existing step 'both eaten buttons on the edit screen' finds each by its own label.

Existing walk steps changed with the product owner's OK (2026-11-30): eggs eaten and lone group tap twice; the eaten-buttons step finds the two new labels.

Copy: Norwegian copywriter changed form.markAmountUsed to 'Merk mengden som spist' and kept the rest; Finnish copywriter kept all. Both flagged, for the product owner: amounts aren't locale-formatted ('0.5' not '0,5') and units have no plural forms, in confirm.eatenAmount and the existing list row; Finnish 'Käytitkö osan?' above the field says 'used' while the buttons say 'eaten'.

Checks: npm run typecheck, npm run lint, npm test (dotnet 306, Vitest 82) pass.
Qodo local review (standard effort, complete): no findings.

PR: https://github.com/EatUp-O/EatUp/pull/50. Qodo PR review round 1: two Medium bugs, both fixed in Agent round 1 and marked implemented by Qodo's review of the new head: the e2e smoke tests tapped once (now confirm with the second tap), and confirm labels overflowed on narrow phones (edit-screen confirms wrap; row confirms are capped at 128 px and wrap; the expiry pill and long names wrap; groups can't widen past the screen). New e2e test 'confirm labels on a small phone in Finnish' (320 px). Arnica: no findings. Checks: typecheck, lint, npm test, npm run e2e 13/13, npm run walk 18/18, CI passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Eating, throwing out and deleting now ask before they act. The first tap on a row's eaten or bin button, or on an edit-screen button that records or deletes the item, turns it into a labelled confirm ('Eaten?', 'Throw out?', '1 pcs eaten?', 'All of it eaten?', 'Delete for good?'); only a second tap acts. An unconfirmed button goes back after 4 seconds, on a tap elsewhere, when keyboard focus moves away or on Escape. The edit screen's two eaten buttons are now 'Mark this much eaten' and 'Mark all of it eaten'. One shared ConfirmButton, texts in en/nb/fi (copywriter-checked), and confirm labels wrap so they stay on screen down to 320 px in Finnish. Verified by the flow walk (phone taps, desktop clicks, keyboard; 18/18), e2e (13/13, incl. a 320 px Finnish layout test), typecheck, lint and npm test. Follow-ups for the product owner: amounts aren't locale-formatted (0.5 vs 0,5), units have no plural forms, and Finnish 'Käytitkö osan?' says 'used' while the buttons say 'eaten'.
<!-- SECTION:FINAL_SUMMARY:END -->
