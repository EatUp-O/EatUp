# EatUp 🥚🥑🥛

**Stop throwing food away. Start cooking what you already have.**

We've all been there: the forgotten avocado gone brown on the counter, the cream cheese hiding behind the jam, the eggs you *meant* to use last week. EatUp keeps an eye on your fridge and pantry so you don't have to, and gives you a nudge while there's still time to do something delicious about it.

## Try the demo

Open **<https://eatup-demo.onrender.com>** and log in with:

- **Email:** `demo@eatup.test`
- **Password:** `we_dont_like_waste`

It's a demo of this hobby project with test data, and everyone who logs in shares the same kitchen, so add, eat and bin whatever you like, but nothing personal. Every so often it starts over with fresh demo food. The first visit after a quiet spell can take a minute while the free server wakes up, and the demo doesn't send notifications.

## How it works

1. **Add what you buy.** Milk, eggs, cream cheese, avocados: pop them in with their expiry date and where they live (fridge, freezer, pantry or counter). EatUp suggests a sensible expiry date for you.
2. **Get a heads-up, not a guilt trip.** When something expires today, tomorrow or the day after, EatUp sends you a friendly notification with an idea:
   > *"Your eggs expire tomorrow 🥚 — how about a veggie omelette tonight?"*
3. **Cook, enjoy, repeat.** Tap the notification to see recipes that use up what's about to go off, so less ends up in the bin and more ends up on your plate.

## Made for the way you eat

Vegan, vegetarian, pescatarian, flexitarian or happily omnivore: EatUp only suggests meals that fit your diet, and never anything with your allergens in it. And because the planet matters too, it gently leans plant-forward. The less meat, the better.

## Coming soon

- 📷 **Scan instead of type:** add groceries by barcode or by snapping a photo of the label.
- 🗓️ **Plan your week:** build a weekly meal plan that uses up your food first.
- 💪 **A smarter plate:** friendly hints when your week is light on protein, missing omega-3, or heavy on takeaway, with plant-based alternatives.
- 📊 **See your impact:** track how much food you've saved from the bin.
- 🏠 **Share with your household:** one fridge, one list, everyone in the loop.

## No app store needed

EatUp is a Progressive Web App: open it in your browser, add it to your home screen, and it works like a regular app, notifications included.

## For developers

EatUp is a TypeScript (React + Vite) PWA with a C# (ASP.NET Core) backend and SQLite. It runs entirely on your own machine at zero cost.

- 🚀 [Getting started](GETTING_STARTED.md): run it locally in two commands
- 🗺️ [Implementation plan](PLAN.md): phases, architecture and conventions

## The software factory 🧑‍🍳

EatUp is built by a small kitchen brigade: **you are the head chef**, and Claude Code agents are the sous-chefs. They take tickets off the rail, cook them into pull requests, get them tasted by two reviewers, and call you when a dish is ready. You decide what's on the menu, and you're the only one who serves (merges).

### Your first five minutes

1. **Install the tools** with one command for your system: [Getting started § Install the tools](GETTING_STARTED.md#install-the-tools).
2. **Open Claude Code in this repo** in auto mode: `claude --permission-mode auto`. You're greeted like this:
   > 🍳 Hei, chef! The kitchen's open. What are we cooking today?
   > 📋 5 orders are on the rail, prepped and ready-for-agent.
   > 🔁 Want the sous-chef to cook through them? Type /loop 15m /agent-run (in auto mode, and keep this session open).
   > 🍽️ See who's cooking and who needs you: http://localhost:5090
   > 📱 Leaving the desk? Turn on Remote Control and push in /config to answer from the Claude app (see README).
3. **Watch the kitchen.** The first session of the day opens <http://localhost:5090> in your browser. Every session and subagent is a cook: 🍳 cooking (running a tool), 🔔 bell ringing (waiting for you), 😴 napping, 🍽️ plated (done), with its task, the latest events and the open agent PRs.
4. **Start the line:** type `/loop 15m /agent-run`. Every 15 minutes the agent does the next step for one ticket.
5. **Take it with you:** turn on Remote Control and push in `/config` ([how](GETTING_STARTED.md#away-from-your-desk)). Your phone then says "✅ Ready to merge! Open PR #12 and merge" or "✋ The agent needs you", and you answer right in the Claude app.

Or just tell Claude what you want to do; the loop is optional.

### How a ticket becomes a dish

1. **The rail:** tickets are [Backlog.md](backlog/) tasks. A task labelled `ready-for-agent` whose dependencies are done can be picked; the order is the backlog's ordinal.
2. **Pick:** the agent takes the first ready ticket, skipping any whose files an open PR is still changing (one open PR per file, so nothing conflicts).
3. **Cook:** on an `agent/task-N-…` branch it writes the tests first, then the code, runs `npm test` and `npm run typecheck`, walks the app in a real browser when screens change (`flow-walk`), and has native Norwegian and Finnish copywriters check new UI text.
4. **Taste:** Qodo reviews it locally before the PR exists, then Qodo and Arnica review the PR. Every High and Medium finding gets fixed or argued with evidence, for at most three rounds.
5. **Serve:** the PR is labelled `agent-ready` (or `agent-blocked` with a question for you), and you get the notification. You merge; merging finishes the task.

### The mystery diner 🕵️

Every hour, a robot diner drops in on the [live demo](#try-the-demo). [Checkly](https://www.checklyhq.com) opens it in a real browser, logs in with the very same demo login you can use, and checks that the spinach is still waiting under "Within 2 days" and the Cheddar under "Later". If the door is locked or a dish is missing, the head chef gets an email that says which step broke. Log in yourself and you see exactly what the robot sees: the same kitchen, the same food, the same login.

### House rules

- The agent never merges, never pushes to `main`, never force-pushes and never closes a PR.
- Everything is free and local; any outside service needs your OK first ([AGENTS.md](AGENTS.md) rule 5).
- The rules the agents (and people) work by: [AGENTS.md](AGENTS.md). What reviewers judge a PR on: [REVIEW.md](REVIEW.md). Where the build differs from the plan: [docs/decisions.md](docs/decisions.md).

| Where | What |
|---|---|
| `backlog/` | The tickets: `backlog task list --plain`, or `backlog browser` for a board |
| `.claude/skills/agent-run/` | The sous-chef's recipe: one pass of the loop |
| `.claude/skills/flow-walk/` | Walks the app like a user and screenshots every step |
| `.claude/skills/*-copywriter/` | Native Norwegian and Finnish copy checks |
| `scripts/agent-monitor/` | The kitchen page, the hooks behind it and the alerts |
| `scripts/session-greeting.mjs` | The greeting |
| `web/e2e/demo-monitor.check.ts` | The mystery diner's hourly visit |
| `.claude/settings.json` | The hooks, and which commands the loop may run without asking |
