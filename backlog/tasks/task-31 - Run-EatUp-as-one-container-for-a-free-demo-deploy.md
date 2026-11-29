---
id: TASK-31
title: Run EatUp as one container for a free demo deploy
status: Done
assignee:
  - '@claude'
created_date: '2026-11-29T16:33:00Z'
updated_date: '2026-11-29T16:54:00Z'
labels:
  - backend devops
dependencies: []
priority: low
ordinal: 24000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Day 20 of the Qodo hackathon needs a scheduled synthetic check against a running deployment, and EatUp has none: it is local-first (PLAN.md § 0, which allows a free host that wipes data on deploy). A free Render web service (no card) can run a Docker image built from the repo, but today the API serves only `/api` and the web app needs Vite, so a single service has nothing to run. The demo holds demo data only, is named as nonproduction, stays up a few days for the hackathon evaluation and is then deleted. Docker must not be needed on the developer machine (it would slow the work VM there); Render builds the image and CI checks the build.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A Dockerfile at the repo root builds the web app and the API into one image that serves both on the port the host gives in `PORT`
- [x] #2 The API serves the built web app: `/` and client routes such as `/profile` return the app, `/api` endpoints answer as before, and an unknown `/api` path is still a 404, not the app
- [x] #3 The container starts with an empty, writable data folder, migrates, seeds demo data and runs in Production mode (dev endpoints off)
- [x] #4 CI builds the Docker image on every PR, so a broken Dockerfile fails CI
- [x] #5 `npm run dev`, `npm test` and the e2e tests work as before, and nothing needs Docker locally
- [x] #6 docs/decisions.md records the demo deploy as a deviation from PLAN.md § 0, and GETTING_STARTED.md says how the demo is deployed
- [x] #7 The demo container never sends daily notifications, since anyone could register a push endpoint there
- [x] #8 Barcode lookups are limited to 30 a minute for the whole app; one over the limit gets a 429 without calling Open Food Facts
- [x] #9 PLAN.md names the demo deploy as its one hosting and Docker exception
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. WebApp.MapWebApp (new WebApp.cs), called from Program.cs: when the web root has no index.html (npm run dev, most tests) it maps nothing; otherwise static files, an /api/{**path} fallback that stays a 404, and a fallback to index.html for client routes.
2. xUnit WebAppTests with a temp web root: /, /profile and an asset are served, /api/health answers JSON, an unknown /api path is a 404 that is not the app; without a web root / stays a 404.
3. Dockerfile (node: npm ci + web build; sdk: dotnet publish; aspnet runtime with dist in wwwroot, non-root user, writable DataDirectory, ASPNETCORE_HTTP_PORTS from PORT) + .dockerignore.
4. CI job: docker build, run with PORT=10000 and an empty data folder, curl /api/health, / (the app), /api/items (seeded demo items) and POST /api/dev/reset-demo-data (404 in Production).
5. docs/decisions.md entry (deviation from PLAN.md § 0) and a GETTING_STARTED.md demo-deploy section.
6. npm test, typecheck, lint, gen:api unchanged; Qodo local review; PR.

7. Qodo local review round 1 (4 Medium), fixes checked by a planning agent: PLAN.md § 0, § 8, § 9 name the demo exception; docs say the fresh data comes from Render discarding the filesystem (docker restart keeps it); Push__EnableDailyJob=false in the Dockerfile, asserted in CI; ProductLookupLimit (built-in rate limiter, 30 a minute, one window) on GET /api/products/{barcode}, test red first.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidence per AC:
- AC #1, #3, #4: the CI job Demo container builds and serves the app on PR #45 (run 46286402728) builds the Dockerfile on every PR, runs it with PORT=10000 and an empty data folder, gets /api/health, finds the seeded Yogurt in /api/items, and gets 404 from POST /api/dev/reset-demo-data (Production).
- AC #2: WebAppTests (/ and /profile get the app, assets are files, /api/health is JSON, unknown /api paths are 404 not the app); 3 of them failed without MapWebApp. CI also gets the app from /profile in the container.
- AC #5: WebAppTests.Without_a_built_web_app_nothing_but_the_api_is_served; npm test (306 xUnit + 60 Vitest), npm run e2e (12 passed), typecheck and lint pass; no Docker on the dev machine.
- AC #6, #9: docs/decisions.md 2026-11-29 entry, GETTING_STARTED.md section Optional: a demo deploy, PLAN.md sections 0, 8 and 9.
- AC #7: Push__EnableDailyJob=false in the Dockerfile; the CI job asserts it with docker inspect.
- AC #8: ApiTests.Product_lookups_are_limited_per_minute_to_spare_Open_Food_Facts (red before the limiter was wired).
Reviews: Qodo local review round 1 found 4 Medium (stale PLAN.md, the restart-wipe claim, push to strangers, product lookup flood), all fixed after a planning agent checked the plan; round 2 complete with nothing new. Qodo PR review complete at the PR head with 0 open findings; no Arnica comments.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
EatUp now runs as one container for a short-lived, nonproduction demo on the free plan of Render (Qodo hackathon Day 20). The root Dockerfile builds the web app and the API; the API serves the built web app (client routes get index.html, unknown /api paths stay 404) and maps nothing when there is no built app, so npm run dev is unchanged. A new CI job builds and smoke-tests the image, so no Docker is needed locally. Because the demo is public and has no login: it holds demo data only (Render wipes it on every restart and spin-down), never sends notifications, and barcode lookups are capped at 30 a minute for the whole app (locally too), so nobody can flood Open Food Facts through it. PLAN.md names the demo as its one hosting exception. Verified: 306 xUnit + 60 Vitest, 12 e2e, typecheck, lint, CI green including the container job, Qodo local and PR reviews with no open findings. Follow-up: delete the Render service after the evaluation.
<!-- SECTION:FINAL_SUMMARY:END -->
