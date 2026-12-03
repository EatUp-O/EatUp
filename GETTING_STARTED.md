# Getting started

Everything in EatUp runs on your own machine. No hosting, no paid services and no credit card needed (see [PLAN.md § 0](PLAN.md#0-guiding-principle-local-first-zero-cost)).

## Install the tools

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js](https://nodejs.org/) (current LTS) with npm, and Chrome or Edge (best support for installing PWAs and Web Push on desktop). Working with the agents also needs Git, the GitHub CLI `gh` and the Backlog.md CLI `backlog`.

**macOS**, with [Homebrew](https://brew.sh), in the repo folder:

```sh
brew bundle
```

**Windows**, in PowerShell:

```powershell
winget install --id Git.Git
winget install --id OpenJS.NodeJS.LTS
winget install --id Microsoft.DotNet.SDK.10
winget install --id GitHub.cli
```

**Both**, in a new terminal afterwards:

```sh
npm install -g backlog.md
gh auth login --scopes workflow
```

`workflow` lets agents push changes to `.github/workflows/`; GitHub refuses those pushes without it.

Qodo's review skills and CLI install per user, outside the repo (see `AGENTS.md` § Tools outside the repo).

Optional: [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/), for testing on a real phone.

## Run it

```sh
npm install
npm run dev
```

This starts the C# backend (http://localhost:5080) and the web app (http://localhost:5173) together. On first run the backend:

- creates the SQLite database in `backend/data/` (git-ignored) and applies any pending EF Core migrations
- creates the local demo account and fills its kitchen with demo food: **avocado expires today**, **eggs tomorrow**, opened milk, spinach and bread in 2 days, and so on. Dates are relative to the current day, so there's always something to cook. Food you saved before accounts existed moves to this account.
- generates Web Push (VAPID) keys into `backend/data/vapid.json`

Then open **http://localhost:5173**. Locally the app signs you in as the demo account (`demo@eatup.local`) by itself. To try accounts, log out on the Profile page: you can then create a new account with any email and a password of at least 8 characters, log in to one you made, or press **Continue as the demo account** to go back. Logging out is remembered on that browser until you sign in again.

The local demo account has no password, and signing in without one works only in Development (`appsettings.Development.json`), never on a deployment. "Sign in with Google" appears only once you set a Google OAuth client ID (free, no card) in user secrets: `dotnet user-secrets set Accounts:GoogleClientId <id> --project backend/src/EatUp.Api`. Google's sign-in script then loads from `accounts.google.com`; without a client ID nothing is sent to Google.

To start from scratch, stop the app and delete `backend/data/eatup.db`. Keep `vapid.json`, or installed apps must turn notifications on again.

Changing the data model? Add a migration instead of deleting the database; the backend applies it on the next start:

```bash
dotnet ef migrations add <DescriptiveName> --project backend/src/EatUp.Api --output-dir Data/Migrations
```

This needs the EF tool once: `dotnet tool install -g dotnet-ef`.

## Test the app as a phone app

`localhost` counts as a secure origin, so **installing the PWA and receiving notifications both work without HTTPS**.

1. Open DevTools → device mode to see the mobile layout.
2. Install the app: click the install icon in the address bar (Chrome/Edge).
3. Open **Profile** and tap **Turn on notifications**.

## Test notifications without waiting for the morning

The real daily reminder fires at the time set on the Profile screen (default 09:00). The backend checks every 5 minutes and sends at most one a day. In development, the Profile screen has buttons so you don't have to wait:

| Button | What it does |
|---|---|
| **Send test notification** | Checks that push works at all |
| **Run daily check now** | Runs the real "what's about to expire?" logic immediately, ignoring the time and the once-a-day limit. With demo data you get *"Avocado expires today (+4 more)"* with a cook idea |
| **Reset demo data** | Restores the demo food with dates relative to today |

Tapping a notification opens the **Cook now** screen. These buttons and their `/api/dev/*` endpoints exist only in Development.

If notifications don't show up, check that Windows/macOS notifications are allowed for your browser, and that the site isn't blocked in the browser's notification settings.

## Optional: try it on a real phone

```sh
cloudflared tunnel --url http://localhost:5173
```

This prints a temporary `https://….trycloudflare.com` address you can open on your phone. It's free and needs no account. Caveats:

- The address changes every run, so you'll need to reinstall the app on the phone each time.
- On iPhone (iOS 16.4+), notifications only work after **Share → Add to Home Screen**, opening EatUp from the home screen.
- Anyone with the address can use your local EatUp, so stop the tunnel when you're done.

## Optional: a demo deploy

The `Dockerfile` builds the web app and the API into one container, and CI checks that it starts. You don't need Docker on your own machine: a free host builds it from the repo. On [Render](https://render.com) (free, no card), choose **New → Web Service**, connect the repo, pick **Docker** and the **Free** plan, and add the test login under **Environment**:

| Variable | Value |
| --- | --- |
| `Accounts__Demo__Email` | an address for the test login, e.g. `monitor@eatup-demo.test` (it is never mailed) |
| `Accounts__Demo__Password` | a long random password, e.g. from `openssl rand -hex 16` |

EatUp's own demo shares its login in the [README](README.md#try-the-demo) so anyone can have a look; for a deploy of your own, keep both out of the repo. On every start the demo makes this test account with fresh demo food, and the password follows whatever Render holds, so you can change it there at any time. Caveats:

- It holds demo data only. Data lives in the container, and Render's free plan discards it on every redeploy, restart and wake-up after 15 idle minutes, so the demo begins again with fresh demo data. (A container you restart yourself with `docker restart` keeps its data.)
- Sign-ups are off (`Accounts__AllowSignUps=false` in the `Dockerfile`), so strangers can't make accounts; only the test login gets in. Never put your own food there. The demo never sends notifications, and it looks up at most 30 barcodes a minute.
- Name it as a demo (for example `eatup-demo`).

### The hourly demo check

[Checkly](https://www.checklyhq.com) checks the demo every hour with a browser check and emails you when it fails. Its script is `web/e2e/demo-monitor.check.ts`: it signs in as the test login in a step of its own, then expects Baby spinach under "Within 2 days" and Cheddar under "Later". After changing the login on Render, or the script:

1. In Checkly, open **Environment variables** and add `EATUP_DEMO_EMAIL` and `EATUP_DEMO_PASSWORD` with the values from Render, each marked **Secret**, plus `EATUP_DEMO_URL` with the demo's address (not secret).
2. Open the browser check, replace its script with the contents of `web/e2e/demo-monitor.check.ts`, and click **Run** to see it pass.
3. Leave the alert channel on your email. A failed sign-in fails the check with a message starting `Sign-in step:`.

## Let the agent work through the backlog

Claude Code greets you in this repo with the number of tasks labelled `ready-for-agent`. To have it work through them, one at a time, in auto mode:

1. Start Claude Code in auto mode: `claude --permission-mode auto` (recent versions start in auto mode by default; to make it your default everywhere, set `"permissions": { "defaultMode": "auto" }` in `~/.claude/settings.json`, since a project file can't set it).
2. Type `/loop 15m /agent-run`.

The loop runs only while that session stays open, and each pass does one step: pick a task, open a PR, or answer a review round. `.claude/settings.json` pre-approves the commands it repeats (tests, `backlog`, `gh pr`) and forbids merging and closing PRs. Pushes are left to auto mode's own check every time, since a prefix rule can't tell a push to `agent/…` from `agent/…:main` or a trailing `--force`. You merge.

## Other commands

| Command | What it does |
|---|---|
| `npm test` | Runs backend (xUnit) and frontend (Vitest) tests |
| `npm run build` | Builds the backend and the production web app |
| `npm run typecheck` | Type-checks the web app |
| `npm run gen:api` | Regenerates the web app's API types from the backend after an endpoint changes |
| `npm run gen:icons` | Redraws the PNG app icons from `web/public/favicon.svg` after the logo changes (needs the Playwright browser, see `e2e` below) |
| `npm run lint` | Lints the web app with oxlint (rules in `web/.oxlintrc.json`) |
| `npm run e2e` | Runs the Playwright smoke test: add eggs, see them flagged and suggested, mark them used. It starts its own API (port 5081) and web app (port 5174) on an empty temporary database, so your data is untouched. Install the browser once first: `npx -w web playwright install chromium` |

## Where things live

| Path | What |
|---|---|
| `backend/src/EatUp.Api/Domain/` | Pure rules: expiry, suggestions, daily notification decision |
| `backend/src/EatUp.Api/Seed/catalog.json` | Ingredients (shelf life, allergens, diet flags) and recipes |
| `backend/src/EatUp.Api/Endpoints.cs` | All HTTP endpoints |
| `backend/tests/EatUp.Tests/` | Backend tests |
| `web/src/features/` | Screens: inventory, cook now, profile, push |
| `web/src/sw.ts` | Service worker: offline app shell, push, notification click |
| `web/src/strings.ts` | All UI text |

See [PLAN.md](PLAN.md) for the roadmap and `docs/decisions.md` for decisions made along the way.

## Watching the agents

The first Claude Code session of the day opens a small kitchen in your browser, <http://localhost:5090> (or start it yourself with `npm run agents`; set `EATUP_KITCHEN=off` to stop it opening): every Claude Code session in this repo, and each of its subagents, is a cook. Cooking means running a tool, a ringing bell means it is waiting for you, napping means idle and plated means finished. It also shows the task from each branch name, recent events and, when `gh` is installed and logged in, the open agent PRs and their labels. The hooks in `.claude/settings.json` write the events to `~/.eatup-agents/events.jsonl` (names only, never file contents or commands); delete that folder to clear it.

When an agent needs you, or `/agent-run` reaches Ready or Blocked, you get a desktop notification.

### Away from your desk

Claude Code can reach you in the Claude app on your phone, so you can answer the agent and see what's ready to merge from anywhere:

1. Install the Claude app and allow its notifications.
2. In Claude Code, run `/config` and turn on **Enable Remote Control for all sessions**, **Push when actions required** (approvals and questions) and **Push when Claude decides** (the agent's "✅ Ready to merge!" and "✋ The agent needs you").
3. Open the session in the app (**Code** tab), or scan the QR code Claude Code shows.

Answer a blocked agent right there in the app; it records your answer on the PR and carries on. Remote Control needs a Claude plan (Pro, Max, Team or Enterprise), not an API key, and your computer has to stay awake with the session open.

Optional, without the Claude app: phone alerts through the free **ntfy** app.

1. Install the free **ntfy** app (iOS or Android) and subscribe to a long random topic, e.g. `eatup-` followed by 20 random letters. Anyone who knows the topic can read it, so treat it as a secret and never commit it.
2. Set it in your shell profile and restart the terminal and Claude Code:
   - macOS: add `export EATUP_NTFY_TOPIC=your-topic` to `~/.zshrc`.
   - Windows: run `setx EATUP_NTFY_TOPIC your-topic` once.

Without `EATUP_NTFY_TOPIC` nothing leaves your computer.
