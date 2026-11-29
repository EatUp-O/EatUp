---
id: TASK-31
title: Run EatUp as one container for a free demo deploy
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-29T16:33:00Z'
updated_date: '2026-11-29T16:48:00Z'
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
- [ ] #1 A Dockerfile at the repo root builds the web app and the API into one image that serves both on the port the host gives in `PORT`
- [ ] #2 The API serves the built web app: `/` and client routes such as `/profile` return the app, `/api` endpoints answer as before, and an unknown `/api` path is still a 404, not the app
- [ ] #3 The container starts with an empty, writable data folder, migrates, seeds demo data and runs in Production mode (dev endpoints off)
- [ ] #4 CI builds the Docker image on every PR, so a broken Dockerfile fails CI
- [ ] #5 `npm run dev`, `npm test` and the e2e tests work as before, and nothing needs Docker locally
- [ ] #6 docs/decisions.md records the demo deploy as a deviation from PLAN.md § 0, and GETTING_STARTED.md says how the demo is deployed
- [ ] #7 The demo container never sends daily notifications, since anyone could register a push endpoint there
- [ ] #8 Barcode lookups are limited to 30 a minute for the whole app; one over the limit gets a 429 without calling Open Food Facts
- [ ] #9 PLAN.md names the demo deploy as its one hosting and Docker exception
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
