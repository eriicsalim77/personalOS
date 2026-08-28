# Settle In

Find your next home through your existing network. Import your real
LinkedIn connections, rank who can best help you find a place in a new
city, draft personal outreach, and actually send it.

Hackathon build. Demo city: **San Francisco**.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Zustand (in-memory + `localStorage`) for state — no database
- Anthropic API for drafting outreach and parsing replies
- Arcade.dev for the real Gmail send
- Deploys on Vercel

## Setup

```bash
npm install
cp .env.local.example .env.local  # fill in what you have
npm run dev
```

Open http://localhost:3000.

### Environment variables

- `ANTHROPIC_API_KEY` — used to draft outreach and parse replies. If
  unset, the app falls back to a decent template + regex parser.
- `ARCADE_API_KEY` and `ARCADE_USER_ID` — used to actually send Gmail.
  If unset, `/api/send` returns a simulated success so the rest of the
  flow still demos.

## Flow

1. **Onboard** — name, destination city, budget, move-in date, work
   location, preferences.
2. **Connect** — import a LinkedIn CSV export, or click **Use sample
   network** for the seed data in `lib/seed.ts`. For the live demo,
   sample is recommended.
3. **Rank** — connections scored 0-100 using a simple heuristic (see
   `lib/rank.ts`): in-metro, degree, near-work neighborhood, and
   relationship recency. Connectors get a bonus per SF-connection.
4. **Activate** — pick a connection; the LLM drafts a short, personal
   outreach message from the profile. Edit, then send via Arcade Gmail.
   **This is the moment that wins the demo.**
5. **Track** — every outreach with its status. Replies get parsed by
   the LLM into a housing Opportunity.
6. **Evaluate** — the opportunity is scored against the profile
   (budget, commute, transit, prefs, market rent) with pass/fail
   checks. **Request intro** is a stub.

For demo continuity, sending to the first seed contact (Maya) queues a
simulated reply after 8 seconds so the whole flow completes without
needing Gmail read-back wired.

## What's real vs mocked

- **Real:** onboarding, CSV parse, ranking, LLM drafting, LLM reply
  parsing, and the Arcade Gmail send.
- **Seeded/mocked:** connection cities + neighborhoods, connectors,
  reply detection, commute + transit facts (see `lib/commute.ts`).

## Layout

```
app/
  page.tsx              # 1. Onboard
  connect/page.tsx      # 2. Connect network
  rank/page.tsx         # 3. Ranked list
  activate/[id]/page.tsx  # 4. Draft & send outreach
  track/page.tsx        # 5. Outreach + leads
  evaluate/[id]/page.tsx  # 6. Fit evaluation
  api/
    ai/draft/route.ts       # LLM outreach draft
    ai/parse-reply/route.ts # LLM reply -> Opportunity
    send/route.ts           # Arcade Gmail send
lib/
  types.ts     seed.ts     rank.ts     csv.ts
  store.ts     prompts.ts  commute.ts  evaluate.ts
components/
  StepHeader.tsx
```
