# AMAR Integrity Arcade

A retro-arcade web game hub built for a university anti-corruption & integrity club (**AMAR**). Players register an agent codename, play three bite-sized integrity games, and compete on a live campus leaderboard powered by Next.js and LibSQL / Turso.

## Games Included

1. **Audit Run** (`/play/audit-run`) — *Retro 2D Endless Runner*
   - Sprint across a scrolling campus skyline as an AMAR Auditor.
   - Jump over **Bribe Envelopes** and **Fake Tenders**, duck under mid-air **Shady Deals**, and collect **Truth Files** & **Integrity Stars** (+50 pts).
   - Delta-time HTML5 Canvas loop, progressive speed tiers every 10 seconds, desktop keyboard controls (`Space` / `↑` / `↓`), and mobile touch + Fullscreen mode.
2. **Approve or Reject?** (`/play/approve-reject`) — *60-Second Procurement Audit*
   - Step into the role of a Student Council Treasurer / Procurement Officer.
   - Inspect shuffled campus claims, invoices, and attached sticky notes to **APPROVE** (`←`) legitimate budgets or **REPORT** (`→`) inflated bills, fake dates, and `"duit kopi"` kickbacks.
   - +100 pts per correct stamp (+25 stacked streak bonus); wrong calls reset your streak and deduct 5 seconds.
3. **Integrity Swipe** (`/play/integrity-swipe`) — *Campus & Career Dilemma Swiper*
   - Reigns-style card swiper with 22 relatable Malaysian university & early-career ethical dilemmas.
   - Balance **Integrity**, **Budget**, **Reputation**, and **Popularity** (starting at 50/100) using touch/mouse drag, choice buttons, or `←` / `→` keys.
   - +50 pts per day survived (+25 bonus while Integrity > 70). Game Over triggers if any bar hits 0.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19
- **Styling:** Tailwind CSS + `lucide-react` icons
- **Database:** `@libsql/client` (local SQLite `file:local.db` in dev, Turso in production)
- **Audio:** Lightweight Web Audio API retro synth (`src/lib/sound.js`) with mute toggle

## Project Structure

```text
src/
├── app/
│   ├── api/leaderboard/route.js      # GET top 20 rankings & POST high-score upsert
│   ├── play/
│   │   ├── audit-run/                # Game 1: Canvas runner + gameEngine.js
│   │   ├── approve-reject/           # Game 2: Document audit + documentsData.js
│   │   └── integrity-swipe/          # Game 3: Dilemma swiper + scenariosData.js
│   ├── globals.css
│   ├── layout.jsx
│   └── page.jsx                      # AMAR HQ Hub
├── components/
│   ├── LeaderboardModal.jsx          # 4-tab live leaderboard (Overall + 3 games)
│   ├── Navbar.jsx                    # Brand, editable codename, leaderboard & mute
│   └── ResultCard.jsx                # End-game modal with auto leaderboard POST
└── lib/
    ├── db.js                         # LibSQL client & auto table creation
    ├── player.js                     # localStorage codename sync helper
    └── sound.js                      # Retro Web Audio API sound effects
```

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure database (optional for local dev)**
   - By default, the app automatically creates and uses a local SQLite file (`local.db`) with zero setup.
   - To connect to a **Turso** database locally instead, copy `.env.example` to `.env.local` and fill in your credentials:
     ```env
     TURSO_DATABASE_URL=libsql://your-db-name-your-org.turso.io
     TURSO_AUTH_TOKEN=your-turso-auth-token
     ```

3. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Production build check**
   ```bash
   npm run build
   npm start
   ```

## Deploying to Vercel + Turso

1. Push this repository to GitHub (`.gitignore` already excludes `.env*.local` and `local.db`).
2. Import the repository in [Vercel](https://vercel.com).
3. In **Project Settings → Environment Variables**, add:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
4. Deploy — the `scores` table is auto-created on the first `/api/leaderboard` request.

## API Endpoints

- `GET /api/leaderboard` — Returns top 20 players for `overall`, `audit_run`, `approve_reject`, and `integrity_swipe`.
- `POST /api/leaderboard` — Accepts `{ nickname, game, score }`, sanitizes `nickname` (max 16 chars), and updates the player's score only if it beats their previous best (`MAX(existing, new)`).
