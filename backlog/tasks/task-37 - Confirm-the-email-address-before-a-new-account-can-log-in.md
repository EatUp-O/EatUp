---
id: TASK-37
title: Confirm the email address before a new account can log in
status: To Do
assignee: []
created_date: '2026-12-03T12:11:00Z'
updated_date: '2026-12-03T12:20:00Z'
labels:
  - backend
  - frontend
milestone: m-4
dependencies: []
priority: medium
type: feature
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Anyone can register today with any address, even one that is not theirs or does not exist, because nothing checks it (TASK-16 left email confirmation out; docs/decisions.md). The product owner wants every new account to prove it owns a real email address (2026-12-03). Household members added inside an account need no email of their own (TASK-19).

Product owner decision (2026-12-03): the mail goes out from the product owner's own Gmail over SMTP with an app password: free, no card and no new service account (AGENTS.md rule 5). The public demo keeps sign-ups off, so it sends no mail.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Registering sends an email with a confirmation link, and the new account cannot log in until that link is opened
- [ ] #2 Logging in to an unconfirmed account says to check the inbox and offers to send the link again; sending again is rate-limited and answers the same whether or not the address has an account
- [ ] #3 A confirmation link works once and expires after 24 hours; a used or expired link says so and offers a new one
- [ ] #4 Google accounts and the demo account count as confirmed; an older account without a confirmed email confirms the same way as a new one
- [ ] #5 Without a mail service configured (local development, tests, CI) the link is written to the API log, so developing needs no outside service
- [ ] #6 The email is in the language the app shows (en, nb, fi)
- [ ] #7 GETTING_STARTED.md says how to configure the mail service; tests cover register, confirm and log in, an unconfirmed log-in, sending again, and a used and an expired link
- [ ] #8 Mail goes out over SMTP; the sender address and app password come from configuration (user secrets locally, the host's environment), never from the repo
<!-- AC:END -->
