# Eric's Job Search OS

A personal job search operating system built on Next.js + Google Sheets + Claude AI.

## What it does

- **Dashboard** — daily view of top-scored roles + who needs follow-up today
- **Jobs tracker** — syncs with your existing Google Sheet, sortable by fit score
- **Add Job** — paste a JD → AI scores it /10 and picks your positioning angle
- **Resume Tailor** — AI generates exact summary, bullets, and skills to swap in per role
- **Email Drafter** — AI writes personalized outreach for recruiter / HM / peer / warm contact
- **Contacts CRM** — tracks who you messaged, who responded, who needs follow-up
- **AI Follow-Up** — surfaces overdue follow-ups and pre-writes the message

---

## Setup (takes ~10 minutes)

### 1. Clone and install

```bash
npm install
```

### 2. Get Google Sheets API credentials

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (or use an existing one)
3. Enable the **Google Sheets API** (search for it in the API library)
4. Go to **IAM & Admin → Service Accounts → Create Service Account**
5. Name it anything (e.g. `eric-job-os`)
6. Click **Create and Continue → Done**
7. Click the service account → **Keys → Add Key → Create new key → JSON**
8. Download the JSON file

### 3. Share your Google Sheet with the service account

1. Open the downloaded JSON file
2. Copy the `client_email` field (looks like `eric-job-os@your-project.iam.gserviceaccount.com`)
3. Open your Google Sheet
4. Click **Share** → paste the email → set to **Editor** → Share

### 4. Set up environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

- `GOOGLE_SHEET_ID` — already filled in with your sheet ID
- `GOOGLE_SERVICE_ACCOUNT_JSON` — paste the entire contents of the downloaded JSON file as one line
- `ANTHROPIC_API_KEY` — get from [console.anthropic.com](https://console.anthropic.com)

### 5. Run it

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Google Sheet structure

The app reads your existing **Sheet1** tab and adds extended columns (J–S) if they don't exist yet.
It also creates a **Contacts** tab automatically on first run.

Your existing data is never overwritten — the app only adds columns to the right.

---

## Daily workflow

1. Open the app → Dashboard shows your top-scored roles and today's follow-up actions
2. Add new roles via **Add Job** → paste JD → AI scores and positions it
3. For high-fit roles → use **Tailor Resume** and **Draft Outreach** tabs
4. Log contacts in **Contacts** → app tracks who needs follow-up
5. Every Sunday: review the pipeline stats on the dashboard
