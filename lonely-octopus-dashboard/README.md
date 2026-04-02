# 🐙 Lonely Octopus Audience Intelligence Dashboard

Internal dashboard that aggregates YouTube comments, LinkedIn data, and cohort feedback — then uses Claude AI to surface recurring pain points, feature requests, and competitor frustrations.

## Quick Start

### Prerequisites
- Node.js 18+ ([nodejs.org](https://nodejs.org))
- API keys: Anthropic, YouTube Data API v3 (optional: LinkedIn)

### 1. Install dependencies
```bash
cd lonely-octopus-dashboard
npm install
```

### 2. Configure environment
```bash
cp .env.example .env.local
# Edit .env.local with your API keys
```

At minimum, set:
- `JWT_SECRET` — any random 32+ char string
- `ANTHROPIC_API_KEY` — from console.anthropic.com
- `YOUTUBE_API_KEY` — from Google Cloud Console

### 3. Initialize the database
```bash
npm run db:init
```
This creates `data/octopus.db` and a default `admin` user (password from `DEFAULT_ADMIN_PASSWORD` in `.env.local`, default: `admin123`).

### 4. Start the dev server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — login with `admin` / `admin123`.

---

## Workflow

1. **Add sources** → `/sources` → Add YouTube video/channel URLs or LinkedIn org IDs
2. **Sync data** → Click "Sync now" per source, or "Refresh" in the top bar
3. **Upload cohort feedback** → `/upload` → Drag & drop a CSV from Typeform/Google Forms
4. **Run AI clustering** → `/themes` → Click "Run AI Clustering" (uses Claude API)
5. **Review pain points** → `/pain-points` — sorted by severity × frequency
6. **Generate recommendations** → `/recommendations` → Click "Generate Recommendations"

---

## Architecture

| Layer | Tech |
|-------|------|
| Framework | Next.js 15 (App Router) |
| Database | SQLite via `better-sqlite3` |
| AI | Claude API (`@anthropic-ai/sdk`) |
| Auth | JWT (`jose`) + bcrypt |
| Charts | Recharts |
| CSV parsing | PapaParse |
| Styling | Tailwind CSS v4 |

### AI Pipeline (clustering)
1. **Batch** — comments split into groups of ~150
2. **Per-batch clustering** — Claude identifies 5-12 themes per batch
3. **Meta-merge** — second Claude pass merges duplicate theme names across batches
4. **Pain point extraction** — Claude extracts 3-8 pain points per master theme
5. **Persist** — all written to SQLite in a transaction

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | Yes | Secret for signing auth tokens |
| `ANTHROPIC_API_KEY` | Yes | Claude API key |
| `YOUTUBE_API_KEY` | For YouTube | YouTube Data API v3 key |
| `LINKEDIN_ACCESS_TOKEN` | For LinkedIn | LinkedIn OAuth access token |
| `DATABASE_PATH` | No | SQLite file path (default: `./data/octopus.db`) |
| `CLAUDE_MODEL` | No | Model ID (default: `claude-sonnet-4-6`) |

---

## Project Structure

```
app/
  (dashboard)/          # Authenticated dashboard pages
    dashboard/          # Overview + KPIs + charts
    themes/             # AI-clustered theme explorer
    pain-points/        # Pain point tracker
    recommendations/    # AI feature recommendations
    sources/            # Manage ingestion sources
    upload/             # CSV upload
  api/                  # API routes
  login/                # Login page
components/             # React components
db/                     # SQLite schema, migrations, query helpers
lib/
  auth/                 # JWT + bcrypt
  claude/               # AI clustering, pain point extraction, recommendations
  youtube/              # YouTube Data API client
  linkedin/             # LinkedIn API client
  csv/                  # CSV parser
types/                  # TypeScript types
middleware.ts           # Edge auth guard
```
