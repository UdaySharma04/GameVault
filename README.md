# GameVault — Every Game. One Universe.

**GameVault** is a dark-first, cinema-grade video game discovery platform, encyclopedia, and personal gaming library powered by **Next.js (App Router, TypeScript)**, **Tailwind CSS v4**, **Framer Motion**, **Supabase PostgreSQL & Auth**, and multi-source game data APIs.

## Key Features

- **Cinematic Landing Page (`/`)**: Full-viewport hero with **Every Game. One Universe.**, animated high-res background transitions, scroll parallax, Featured Games, Weekly Trending rankings with rank deltas (`NEW`, `+N`, `-N`), Explore by Genre (RPG, Action, Adventure, Racing, Horror, Strategy, Simulation, Indie), Discover Franchises, New & Upcoming preview, **Why GameVault?**, and Final CTA.
- **Expanded Verified Catalogue (166 Real Games)**: Indexed directly from the official public **Steam Store API & CDN** (`144` games with `library_600x900_2x.jpg`, `library_hero.jpg`, `logo.png`, HD screenshots, and MP4 trailers) plus **22 verified console-exclusive & classic titles** (PlayStation 1–5, Xbox, Xbox 360, Xbox Series X|S, SNES, N64, GameCube, Nintendo Switch) via Wikipedia's official REST API — including *GTA III–VI*, *Spider-Man Remastered / Miles Morales / 2*, *Resident Evil 2/3/4/7/Village*, *Ghost of Tsushima*, *Hogwarts Legacy*, *God of War (2018) & Ragnarök*, *The Last of Us Part I & II*, *Black Myth: Wukong*, *Uncharted 4: A Thief's End*, and *Call of Duty: Modern Warfare 4*.
- **Website's Dev Fav & Cinematic Intro**: Dedicated curated horizontal showcase for all **16** developer favourites (stored strictly separately from Weekly Trending) and a 4-stage Framer Motion intro sequence with atmospheric particles, lighting sweep, once-per-session playback, skip button, and `prefers-reduced-motion` support.
- **External Search Fallback**: Searching via `⌘K` / `/discover` automatically queries live Steam/RAWG endpoints when a title isn't in the local database, allowing users to open real detail pages (`/games/steam-<id>`).
- **Complete Auth & User Accounts**:
  - Dedicated pages: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`
  - Supabase Auth email/password, Google OAuth, email verification, password reset, live username availability check, password strength meter
  - User profiles (`/profile/[username]`) with public/private visibility settings
  - Account settings (`/settings`) for profile editing, avatar URL, privacy, password change, and account deletion with confirmation
- **Personal Library, Reviews & Collections**:
  - Track games across *Want to Play*, *Currently Playing*, *Completed*, *On Hold*, and *Dropped* with duplicate prevention, playtime, completion dates, and personal notes
  - Community reviews with half-star ratings, spoiler masking, helpful likes, delete, and content reporting (`review_reports`)
  - Custom public/private collections with shareable URLs (`/collections/[id]`) and reordering
- **Automated Catalogue Sync, Weekly Trending & Admin Console**:
  - Transparent weighted Weekly Trending engine (`src/lib/db/trending.ts`) with historical comparison snapshots
  - Vercel Cron endpoints (`vercel.json` -> `/api/cron/sync`, `/api/cron/trending`) secured by `CRON_SECRET`
  - Protected Admin Dashboard (`/admin`) to trigger manual syncs, refresh trending, feature/unfeature games, inspect job execution history, and monitor data quality issues

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Local Development Mode (Default when Supabase env vars are unset)
- Pre-seeded demo admin account: `elena@gamevault.local` / `gamevault-demo-1`
- Accounts, libraries, ratings, reviews, collections, analytics, and sync history persist to `.gamevault-data/store.json`.

### Expanding / Refreshing the Steam Catalog
```bash
node scripts/seed-from-steam.mjs
```
The script skips already-cached games and deduplicates by `steamAppId`. Pass `--refresh` to re-fetch all titles.

## Supabase PostgreSQL & Google OAuth Setup

1. Copy `.env.example` to `.env.local` and add your Supabase credentials.
2. Run all three SQL migrations in your Supabase SQL Editor in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_gamevault_full_schema.sql`
   - `supabase/migrations/003_serverless_state.sql`
3. In **Supabase → Authentication → Providers**:
   - Enable **Email** (with email confirmation enabled).
   - Enable **Google**, add your OAuth Client ID & Secret, and set the redirect URL to `https://your-domain.com/auth/callback` (and `http://localhost:3000/auth/callback` for local dev).
4. Optional enrichment keys: `RAWG_API_KEY`, `STEAMGRIDDB_API_KEY`, and `CRON_SECRET`.

## Deploying to Vercel

1. Push the repository to GitHub and import into Vercel.
2. Configure all environment variables from `.env.example`.
3. `vercel.json` automatically schedules:
   - Daily catalog sync (`0 4 * * *` → `/api/cron/sync`)
   - Weekly trending refresh (`0 6 * * 1` → `/api/cron/trending`)
