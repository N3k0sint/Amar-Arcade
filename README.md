# AMAR Integrity Arcade

An illustrated 16-bit retro-arcade web game hub built for a Malaysian university anti-corruption & integrity club (**AMAR**). Players register an agent codename on the first-page HQ Login Terminal, take on three distinct integrity game cartridges, and compete on a live campus leaderboard powered by **Next.js 15** and **Turso / libSQL**.

**Developer:** Jamal Gabriel  
**License:** [MIT License](./LICENSE)

---

## Features & Visual Identity

- **Institutional Neo-Brutalist Retro Arcade UI**: Deep Navy (`#101B31`), Institutional Gold (`#D6AA42`), Integrity Green (`#287B67`), and Alert Red (`#A9363B`) design system with Light & Dark themes and automatic theme-aware GBA pixel-art AMAR shield logos.
- **First-Page Agent Codename Gate**: Responsive onboarding terminal before entering the Arcade HQ, synced seamlessly to `localStorage` and the live leaderboard.
- **Original 16-Bit Pixel-Art Universe**: Custom transparent character sprites (`Agent AMAR`, `Integrity Mentor`, `Phantom Contractor`, `Syndicate Godfather Boss`, `Bribe Drone`, `Whistleblower / Intern`) and illustrated Malaysian environments (`AMAR HQ`, `KL Campus Skyline`, `Audit Vault Corridor`, `Investigation Room`).
- **Mobile-First & Portrait Fullscreen Ready**: Strict 1:1 square-pixel canvas scaling across desktop, mobile portrait, and mobile landscape fullscreen with zero horizontal overflow and ≥44px touch targets.
- **Audio & Game Juice**: Web Audio API retro synth (`src/lib/sound.js`) with optional drop-in `.mp3`/`.wav` sound pack support via `public/assets/sfx/manifest.json`, Framer Motion card physics, and `canvas-confetti` personal-best celebrations.

---

## Games Included

1. **Audit Run** (`/play/audit-run`) — *KL Campus 2D Endless Runner*
   - Sprint across a scrolling Kuala Lumpur campus skyline as **Agent AMAR** with a 2-frame running cycle and a true 1:1 horizontal baseball slide.
   - Leap over **Bribe Packets** and **Rigged Tender Lockboxes**, slide under hovering **Bribe Drones**, and collect **Verified Audit Dossiers** & **Integrity Stars** (+50 pts).
   - Delta-time HTML5 Canvas loop, progressive speed tiers every 10 seconds, keyboard controls (`Space` / `↑` / `↓`), mobile touch controls, and Fullscreen mode.

2. **Audit Doom** (`/play/approve-reject`) — *Endless Wave First-Person Corridor Shooter*
   - Defend **Sector 09 Audit Vault** with a first-person **AMAR Tactical Pistol** that smoothly slides and rotates to follow your mouse cursor or tap, firing emerald laser tracers from the barrel tip.
   - No timer—pure 3-Heart combat survival! Every 10 busts advances the wave: fight **Bribe Drones** (+100 pts), marching **Phantom Contractors** (+150 pts), the **Godfather Boss** (Wave 3+, 2-Hit, +300 pts), and the **Syndicate Mastermind** (Wave 5+, 3-Hit, +500 pts) while holding fire on walking **Whistleblowers & Interns** (-150 pts).
   - Classic Doom-style bottom HUD with reactive Agent AMAR portrait, 6-shot ammo clip (`R` / right-click / Reload button), and 3 Integrity Hearts.

3. **Integrity Swipe** (`/play/integrity-swipe`) — *Campus & Career Ethics Card Swiper*
   - Styled as tactile **Manila Case File Dossiers** (`AMAR-CF-XX`) on the Investigation Room desk with guidance from the **Integrity Mentor**.
   - Navigate **22 relatable Malaysian university & early-career ethical dilemmas** while balancing **Integrity**, **Budget**, **Reputation**, and **Popularity** (starting at 50/100) via touch/mouse drag-and-tilt, choice buttons, or `←` / `→` keys.
   - +50 pts per day survived (+25 bonus while Integrity > 70). Game Over triggers if any bar hits 0.

4. **Whistleblower** (`/play/whistleblower`) — *GBA Top-Down Stealth Escape*
   - Metal Gear / Pokémon GBA-inspired top-down stealth escape across **3 escalating 45-second floors** (Club Treasury Room, Procurement Wing with Golden Keycard & Security Door, and Executive Penthouse with 360° CCTV & timed laser barrier).
   - Features **wall-blocked raycasted vision cones**, a **0.4s `"!"` alert grace window** (duck back behind cover to trigger `"?"` Suspicious instead of losing a heart), a **1× Tall File Stack Disguise** (`[HIDE]` / `Space`), and interactive **Office Printer Distractions** (`[E]` or tap) that lure the nearest boss away for 3 seconds.
   - Scoring: `+300` Level Clear + `Remaining Seconds × 10` + `+200` Ghost Bonus (0 alarms).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19
- **Styling & Motion:** Tailwind CSS v3, Framer Motion, `lucide-react`, `canvas-confetti`
- **Typography:** `Space Grotesk`, `Inter`, `IBM Plex Mono`, `Press Start 2P` via `next/font/google`
- **Database:** `@libsql/client` (local SQLite `file:local.db` in dev, Turso in production)
- **Audio:** Web Audio API retro synth + custom `.mp3`/`.wav` loader (`src/lib/sound.js`)

---

## Project Structure

```text
public/
├── amar-icon.png                     # GBA AMAR crest (Dark theme / default)
├── amar-icon-light.png               # High-contrast GBA AMAR crest (Light theme)
├── icon-192.png / icon-512.png       # PWA app icons
├── manifest.webmanifest              # Web App Manifest
└── assets/
    ├── characters/                   # Portrait artwork (Agent AMAR, Mentor, Corruptor, Guardian)
    ├── environments/                 # Illustrated backdrops (HQ, KL Skyline, Corridor, Room)
    └── sprites/                      # Transparent PNG gameplay & walking/sliding sprites

src/
├── app/
│   ├── about/page.jsx                # About, mission, cast, credits & MIT License page
│   ├── api/leaderboard/route.js      # GET top 20 rankings & POST high-score upsert
│   ├── play/
│   │   ├── audit-run/                # Game 1: Endless runner + gameEngine.js
│   │   ├── approve-reject/           # Game 2: Audit Doom FPS + doomEngine.js
│   │   └── integrity-swipe/          # Game 3: Manila Dossier swiper + scenariosData.js
│   ├── globals.css
│   ├── layout.jsx                    # Root layout with Navbar, Footer, fonts & theme init
│   └── page.jsx                      # Codename Gate + AMAR HQ Hub
├── components/
│   ├── Footer.jsx                    # Institutional footer with About & MIT License links
│   ├── LeaderboardModal.jsx          # 4-tab live leaderboard (Overall + 3 games)
│   ├── Navbar.jsx                    # Brand crest, codename editor, leaderboard, theme & mute
│   └── ResultCard.jsx                # End-game modal with confetti & auto leaderboard POST
└── lib/
    ├── db.js                         # LibSQL client & auto table creation
    ├── player.js                     # localStorage codename sync helper
    ├── sound.js                      # Retro Web Audio API synth + SFX loader
    └── theme.js                      # Light / Dark theme state helper
```

---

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
   Open [http://localhost:3000](http://localhost:3000) (or the port printed in your terminal).

4. **Production build check**
   ```bash
   npm run build
   npm start
   ```

---

## Deploying to Vercel + Turso

1. Push this repository to GitHub (`.gitignore` already excludes `.env*` and `local.db*`).
2. Import the repository in [Vercel](https://vercel.com).
3. In **Project Settings → Environment Variables**, add:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
4. Deploy — the `scores` table is auto-created on the first `/api/leaderboard` request.

---

## API Endpoints

- `GET /api/leaderboard` — Returns top 20 players for `overall`, `audit_run`, `approve_reject` (Audit Doom), and `integrity_swipe`.
- `POST /api/leaderboard` — Accepts `{ nickname, game, score }`, validates bounds (`0..50000`), sanitizes `nickname` (max 16 chars), and updates the player's score only if it beats their previous best (`MAX(existing, new)`).

---

## License & Credits

Developed by **Jamal Gabriel** as an educational anti-corruption & integrity club project.  
Licensed under the **[MIT License](./LICENSE)**.
