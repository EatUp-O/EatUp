---
id: TASK-22
title: Confirm eating, throwing out and deleting with a second tap
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-26T13:31:00Z'
updated_date: '2026-11-30T11:13:00Z'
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
- [ ] #1 The first tap on a row's eaten or bin button turns it into a labelled confirm ("Eaten?" or "Throw out?") and records nothing; a second tap records it
- [ ] #2 An unconfirmed button goes back to normal after a few seconds or when the user taps elsewhere, without recording anything
- [ ] #3 Every button on the edit screen that records or deletes the item asks the same way before acting
- [ ] #4 It works by touch on phone and by mouse and keyboard on desktop, and the confirm text is in en, nb and fi
- [ ] #5 The flow walk shows the confirm step at phone and desktop size
- [ ] #6 The edit screen's two eaten buttons have distinct labels, one for all of it and one for the amount typed (product owner, 2026-11-26)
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
