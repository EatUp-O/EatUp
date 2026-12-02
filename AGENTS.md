# EatUp

Food-waste PWA: track what's in the fridge, get reminded before it expires, get recipes that use it up. React + TypeScript + Vite frontend (`web/`), ASP.NET Core .NET 10 minimal API + EF Core SQLite backend (`backend/`). Accounts with email + password; locally the app signs in as a demo account by itself.

## Setup and verification

- Setup: `npm install`, then `npm run dev` (API on :5080, web on :5173 with `/api` proxied). Full guide: `GETTING_STARTED.md`.
- Verify every change with `npm test` (xUnit + Vitest) and `npm run typecheck`. Done means both pass and the quality gate (rule 7) is met.
- A change to anything on screen also goes through the `flow-walk` skill before it's done; the skill says when a change can skip the walk.
- Reset local data: stop the app and delete `backend/data/eatup.db`.

## Tools outside the repo

- The project skills live in `.claude/skills/`. The Qodo skills (`qodo-review`, `qodo-review-resolver`, `qodo-codebase-wisdom`) are not in the repo: Qodo installs them per user in `~/.claude/skills/<name>/SKILL.md`, next to its CLI at `~/.qodo/bin/qodo`. Claude Code lists both sets as skills; an agent that doesn't load Claude Code skills reads that `SKILL.md` and follows it.
- If a Qodo skill or the CLI is missing, don't skip the review: installing or logging in to Qodo is the user's step (`qodo agents install --agent claude-code`), so ask them and report the task NOT DONE under rule 7. `qodo agents status` reports Claude Code as not set up even when the skills are present, so check the files instead.
- Arnica is a GitHub App; its findings arrive as PR review comments, with nothing to install.

## macOS and Windows

The project is built on both, in zsh on macOS and Git Bash on Windows. Your environment states the platform (`darwin` or `win32`); use the matching line wherever a step differs, and write new commands in skills and scripts so they run in both shells.

- Tools: `GETTING_STARTED.md` § Install the tools has one install command per platform.
- Temp folder: `"${TMPDIR:-$TEMP}"`, never `$TEMP` or `/tmp` alone.
- Windows (Git Bash) only: Git Bash turns an argument starting with `/` into a Windows path, so post slash commands (`/agentic_review`, `/agent continue`) as `MSYS_NO_PATHCONV=1 gh pr comment <n> --body "/agentic_review"` and read the comment back. On macOS, post them as they are.
- Both: paths are case-insensitive by default, so `backend/src/EatUp.Api/Data/` (source) and a lowercase `data` folder would be the same folder; runtime files belong in `backend/data/`, never in a `data` folder inside the API project.

## Picking up work

- Next task: the first line of `backlog task list --status "To Do" --ready --sort ordinal --plain`. Ordinal is the agreed build order; `--ready` hides tasks whose dependencies aren't Done.
- Skip a task labelled `needs-decision` until the product owner has confirmed the approach; ask them, or take the next one.
- An In Progress task assigned to you comes first; one waiting on a human (e.g. translation review) is not yours to finish.
- Backlog is the source of truth for progress; don't track status in `PLAN.md` or other docs. Set a task to Done (with its final summary) in the task's own PR, so merging it is what finishes the task; never open a PR just to change a status.

## Rules

### 1. Questions get answers, not changes
**Where:** any user message phrased as a question or idea ("can we…", "what about…", "should…").
**Rule:** answer it, weigh it critically (trade-offs, risks, a better alternative if there is one), then wait. Edit files only after the user confirms.
**Why:** the user often wants to discuss before deciding; unrequested changes have to be reviewed and undone.

### 2. Terse replies
**Where:** every reply to the user.
**Rule:** one sentence; add one more short sentence only when something important (a failure, risk or decision the user must make) would otherwise be lost. Answer or result first. Skip what worked as expected; mention only failures, surprises and what the user must do. No headings, no file lists. The user asks when they want an explanation. Exception: anything new you deliver (a feature, page, command or tool, also from a subagent) gets a brief of 1–3 lines: what it is, where it lives and how to open or use it.
**Why:** long replies bury the one line the user needs, and a new thing nobody was told about is lost.

### 3. Self-explaining code
**Where:** all C# and TypeScript.
**Rule:** descriptive names carry the meaning; comments are rare, one line, and say *why*, never *what*. DRY: extract repeated logic once. Inject dependencies (constructor or parameter DI, `TimeProvider` instead of `DateTime.Now`); no hard-wired `new` of services.
**Why:** a comment that restates its method name (`// Gets the food item count` above `GetFoodItemCount`) is noise that goes stale; DI keeps code testable.

### 4. Short methods with early returns
**Where:** all C# and TypeScript functions, including endpoint handlers and React components.
**Rule:** guard clauses and early returns first, happy path last and unindented. When a method covers more than one topic, split each topic into its own well-named method and let the original read as a list of calls.
**Why:** one topic per method reads top to bottom without holding a stack of nested logic in your head.

### 5. Zero cost, local first
**Where:** dependencies, services, hosting.
**Rule:** free and local only; ask before adding any external service.
**Why:** the project must run with nothing paid and no card required (`PLAN.md` § 0).

### 6. Review against the roadmap
**Where:** every PR review, by Qodo, agents or people.
**Rule:** judge a PR by its own task and the current phase in `PLAN.md` and `docs/decisions.md`. A feature the roadmap schedules for later (login, OpenAPI-generated types) is a finding only on the PR that implements it. Security and data-safety defects in what the PR builds, such as a write without the `X-EatUp` header check, are always findings. Rule 5 applies to every PR.
**Why:** the MVP postpones roadmap work on purpose; findings that ask for it early are noise.

### 7. Quality gate
**Where:** before an agent calls a coding task done or labels a PR `agent-ready`. Uncommitted code goes through Qodo local review (`qodo-review` skill), a PR through Review Resolver (`qodo-review-resolver` skill) and Arnica's PR review comments.
**Rule:** Qodo's severities are High (action required), Medium (remediation recommended) and Low (informational); its types are Bug, Rule violation and Requirement gap. Arnica's PR review comments are findings too: Critical and High count as High, Medium as Medium, Low and Info as Low.
- **Plan** before editing: for each finding, the fix, what else it touches, and the test that proves it. For a High finding or a fix in shared code, have a separate planning agent check the plan.
- **Fix** every valid High or Medium finding of any type, unless the user accepts the risk with a written reason; record that reason as the finding's Qodo dismissal; the user dismisses an accepted Arnica finding themselves, in Arnica or with an `[arnica] dismiss` reply to its comment. Only code or test evidence makes a finding invalid, and the user settles every dispute.
- **Flag** every Low finding for the user, Low rule violations included, and leave them unchanged.
- **Verify:** `npm test` and `npm run typecheck` pass after the last fix. On a PR, the latest completed Qodo review covers the PR head and has no open High or Medium, and no High or Medium Arnica finding is open; if Qodo marks that review incomplete, name the commit of the last complete one.
- **Stop** after 3 fix-and-review rounds, or after a round without progress, and report the task **NOT DONE** with the blocker and what the user needs to do.
- **Report** each finding's type, severity and outcome (fixed, disputed or flagged, with evidence), the checks run, the reviewed commit against the head, and whether the gate is met.
**Why:** the agent knows when work is done, while the user keeps the risk decisions and the Low findings.

### 8. One open PR per file
**Where:** before starting any change that will become a PR, by agents or people.
**Rule:** list the files that open PRs change (`gh pr list --state open --limit 1000 --json number,files`). If the planned change touches one of them, don't start it until that PR is merged: take other work, or tell the user which PR blocks it. Never branch from an unmerged branch.
**Why:** two open PRs that edit the same file conflict as soon as the first merges, and resolving that costs a merge, a rerun of the checks and another review round.

## Project notes

- Read `PLAN.md` for the roadmap and `docs/decisions.md` for how the build deviates from it. Log new deviations there.
- Domain rules (`backend/src/EatUp.Api/Domain/`) stay free of EF/HTTP and get unit tests first.
- Dates: `DateOnly` for expiry; compute "today" in the user's time zone via `Expiry.LocalToday`.
- After changing an endpoint or DTO in `Endpoints.cs`, run `npm run gen:api` and commit the regenerated `web/openapi.json` and `web/src/api-schema.d.ts`; never edit those by hand. Give an endpoint returning `IResult` a `.Produces<T>()` so its response type is generated. API writes need the `X-EatUp` header (`api.ts` sends it).
- After changing the EF model, add a migration (`dotnet ef migrations add <Name> --project backend/src/EatUp.Api --output-dir Data/Migrations`); never make users delete their database. The `Migrations_match_the_model` test fails until you do.
- UI text goes in all three dictionaries in `web/src/i18n/` (`en.ts` defines the keys); components read it through `web/src/strings.ts`. New or changed `nb.ts` and `fi.ts` text goes through the `norwegian-copywriter` and `finnish-copywriter` skills before the local review; the user still reviews it.
