---
id: TASK-35
title: Validate the login and sign-up fields on both server and form
status: To Do
assignee: []
created_date: '2026-12-02T21:30:18Z'
labels: []
dependencies: []
priority: low
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Qodo flagged on PR #61 (TASK-16) that `POST /api/auth/register` and `POST /api/auth/login` trust `email` and `password` to be present: a body without one throws a NullReferenceException and answers 500 instead of a 400 validation problem like the other endpoints. The form only has the browser's own checks (`required`, `type="email"`, `minLength` 8 when registering), whose messages come in the browser's language, not the one chosen in EatUp, and none of it protects the API from other clients.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A register or log-in request with a missing, empty or whitespace-only email or password answers 400 with a validation problem naming the field, never 500
- [ ] #2 The login and sign-up form shows its own message under each invalid field, in English, Norwegian and Finnish, before sending
- [ ] #3 The form and the server agree on the rules: a valid email, and a password of at least 8 characters when registering
- [ ] #4 Backend tests cover each missing or blank field on both endpoints; Vitest or e2e covers the form messages
<!-- AC:END -->
