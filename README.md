# AMAR Integrity Arcade

An illustrated 16-bit retro-arcade web game hub built for a Malaysian university anti-corruption & integrity club (**AMAR**). Players register an agent codename on the first-page HQ Login Terminal, take on **4 distinct integrity game cartridges**, and compete on a live 5-tab campus leaderboard powered by **Next.js 15** and **Turso / libSQL**.

- **Live Demo:** [https://amar-arcade.vercel.app](https://amar-arcade.vercel.app)
- **Developer:** Jamal Gabriel
- **License:** [GNU General Public License v3.0 (GPL-3.0)](./LICENSE)

---

## Visual Showcase & Game Guide

### AMAR Headquarters Hub (`/`)
Register your agent codename on the onboarding terminal, switch between **Light & Dark themes** (with theme-aware GBA pixel-art AMAR shield crests), browse all **4 Mission Cartridges**, meet the **8-character AMAR Universe Cast**, and check the live **5-tab Campus Leaderboard**.

![AMAR HQ Hub and Universe Cast](docs/screenshots/hq-hub.png)
*AMAR Headquarters Mission Terminal showcasing the 2×2 arcade cartridge grid and the full 8-character AMAR Universe Cast.*

---

### 1. Audit Run (`/play/audit-run`) — *KL Campus 2D Endless Runner*
![Audit Run Gameplay](docs/screenshots/audit-run.png)
*Agent AMAR sprinting across the illustrated Kuala Lumpur campus skyline while leaping over corruption hazards and collecting verified audit dossiers.*

- **Gameplay:** Delta-time HTML5 Canvas endless runner with progressive speed tiers every 10 seconds and 2-layer parallax city scrolling.
- **Character & Actions:** 2-frame running cycle + true 1:1 scale horizontal baseball slide with dust particles and screen-shake collision feedback.
- **Obstacles & Collectibles:** Jump over **Bribe Packets** and **Rigged Tender Lockboxes**, slide under hovering **Bribe Drones**, and collect **Verified Audit Dossiers** & **Integrity Stars** (`+50 pts` with floating popups).
- **Controls:**
  - **Desktop:** `Space` / `↑` to Jump, `↓` to Slide.
  - **Mobile:** Tap screen to Jump + dedicated on-screen **SLIDE** button and portrait/landscape **Fullscreen** mode.

---

### 2. Audit Doom (`/play/audit-doom`) — *Endless Wave First-Person Corridor Shooter*
![Audit Doom Gameplay](docs/screenshots/audit-doom.png)
*First-person Sector 09 Audit Vault defense featuring an aim-tracking AMAR Tactical Pistol, emerald laser tracers, and classic Doom-style status HUD.*

- **Gameplay:** Pure **3-Heart Endless Wave Combat** (no countdown timer)—every 10 busts advances the wave and ramps up enemy speed & boss spawns!
- **Aim-Tracking Weapon:** First-person **AMAR Tactical Pistol** slides and rotates toward your cursor or mobile tap, firing bright emerald laser tracers with muzzle flash and recoil.
- **Enemy Roster & Civilians:**
  - **Bribe Drone** (`+100 pts`), **Phantom Contractor** (`+150 pts`)
  - **Godfather Boss** (Wave 3+, 2-Hit heavy boss, `+300 pts`)
  - **Syndicate Kingpin** (Wave 5+, 3-Hit master boss, `+500 pts`)
  - **Hold Fire:** Walking **Whistleblowers & Interns** (`-150 pts` and streak reset if hit).
- **Controls:** Click/Tap to Shoot; `R`, Right-Click, or on-screen **RELOAD** button (6-shot clip).

---

### 3. Integrity Swipe (`/play/integrity-swipe`) — *Campus & Career Ethics Card Swiper*
![Integrity Swipe Gameplay](docs/screenshots/integrity-swipe.png)
*Manila Case File Dossier (`AMAR-CF-XX`) on the Investigation Room desk with spring-physics drag-and-tilt gestures and live 4-stat telemetry.*

- **Gameplay:** Tactile **Manila Case File Dossiers** presented on the Investigation Room desk with guidance from the **Integrity Mentor**.
- **22 Malaysian Dilemmas:** Navigate relatable campus, student-council, and early-career ethical scenarios while balancing **Integrity**, **Budget**, **Reputation**, and **Popularity** (all starting at `50/100`).
- **Mechanics & Scoring:** Preview affected stats via subtle dot indicators while dragging; earn `+50 pts` per day survived (`+25` integrity bonus while Integrity > 70). Game Over triggers if any bar reaches `0`.
- **Controls:** Touch/mouse drag left or right, click the choice buttons, or press `←` / `→` arrow keys.

---

### 4. Whistleblower (`/play/whistleblower`) — *3-Floor Top-Down Stealth Infiltration*
![Whistleblower Gameplay](docs/screenshots/whistleblower.png)
*Agent Maya infiltrating Floor 1 (Club Treasury Room) with 16-bit furniture props, connected office partitions, wall-blocked CCTV cones, and patrolling security.*

- **Gameplay:** Procedural **randomized stealth maze** across **3 escalating 45-second floors** with BFS solvability guarantees:
  1. **Floor 1 — Club Treasury Room:** Illustrated hardwood/carpet floor, 1 patrolling Corrupt Contractor + sweeping CCTV camera.
  2. **Floor 2 — Records Archive:** Slate archive floor, 2 patrolling Contractors + **100% sealed Vault Room** requiring the **Golden Keycard** to unlock the armored Security Door.
  3. **Floor 3 — Executive Office:** Luxury executive floor, fast-patrolling **Syndicate Kingpin Boss**, **360° rotating CCTV**, and timed **Laser Gate**.
- **Stealth Systems:**
  - **Wall-Blocked Vision Cones:** Raycasted hatched detection cones realistically stop at connected office partitions, desks, cabinets, and bookshelves.
  - **0.4s `"!"` Alert Grace Window:** Brief reaction window to duck behind cover (turning guards into `?` Suspicious mode) before losing 1 of 3 Integrity Hearts.
  - **BFS Guard Pathfinding:** Patrolling Contractors and Bosses navigate smoothly around walls and corridors when patrolling or investigating distractions.
  - **Confidential Archive Box Disguise (`[HIDE]` / `Space`):** 1× per floor—disguise Agent Maya as an office archive box for 2.5s so patrols walk right past.
  - **Wireless Printer Distraction (`[E]` or Tap):** Jam the 16-bit Office Printer to emit sonar rings (`♪`) and lure the nearest guard away for 3s.
- **Scoring:** `+300` Floor Clear + `(Remaining Seconds × 10)` + `+200` Ghost Bonus (if 0 alarms triggered).
- **Controls:** Desktop `WASD` / Arrow Keys (normalized 8-direction movement), `Space` to Hide, `E` to Jam Printer; Mobile Tap-on-Tile pathfinding + GBA D-Pad, `[HIDE]`, `[JAM PRINTER]`, and Fullscreen mode.

---

## AMAR Character Universe

All 8 characters are featured in the HQ Cast Strip (`src/app/page.jsx`) and the About page (`/about`):

| Character | Role | Featured In |
| :--- | :--- | :--- |
| **Agent AMAR** | Lead Investigator | HQ Hub, Audit Run, Audit Doom |
| **Agent Maya** | Stealth Investigator | Whistleblower |
| **Integrity Mentor** | Ethics Advisor | Integrity Swipe |
| **Integrity Guardian** | Honor Emblem | Leaderboard & Achievements |
| **The Corruptor** | Bribe Broker | Audit Run, Audit Doom, Integrity Swipe |
| **Godfather Boss** | Vault Boss (Wave 3+) | Audit Doom |
| **Corrupt Contractor** | Patrol Enforcer | Whistleblower (Floors 1–3) |
| **Syndicate Kingpin** | Executive Mafia Boss | Whistleblower (Floor 3), Audit Doom (Wave 5+) |

> **Educational Notice:** AMAR Integrity Arcade is an independent student club educational initiative inspired by Malaysian integrity values. All characters, organizations, and scenarios are fictional and do not represent real SPRM officers or government agencies.

---

## Key Features

- **Institutional Neo-Brutalist Retro Arcade UI:** Deep Navy (`#101B31`), Institutional Gold (`#D6AA42`), Integrity Green (`#287B67`), and Alert Red (`#A9363B`) design system with **Light & Dark themes** and automatic theme-aware pixel-art AMAR shield logos.
- **Live 5-Tab Campus Leaderboard:** Tracks Top 20 players across **Overall Total** (`audit_run + approve_reject + integrity_swipe + whistleblower`) and each individual game cartridge via Turso / libSQL.
- **Mobile-First & Fullscreen Ready:** Zero horizontal overflow on 375px viewports, structured 2-row mobile HUDs, ≥44px touch targets, scrollable end-game modals, and dedicated Fullscreen modes.
- **Audio & Game Juice:** Web Audio API retro synth (`src/lib/sound.js`) with optional drop-in `.mp3`/`.wav` sound pack support, Framer Motion spring animations, and `canvas-confetti` personal-best celebrations.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19
- **Styling & Motion:** Tailwind CSS v3, Framer Motion, `lucide-react`, `canvas-confetti`
- **Typography:** `Space Grotesk`, `Inter`, `IBM Plex Mono`, `Press Start 2P` via `next/font/google`
- **Database:** `@libsql/client` (local SQLite `file:local.db` in dev, **Turso** in production)
- **Audio:** Web Audio API retro synth + custom SFX loader (`src/lib/sound.js`)

---

## Project Structure

```text
docs/
└── screenshots/                      # Live gameplay screenshots embedded in README.md
    ├── hq-hub.png
    ├── audit-run.png
    ├── audit-doom.png
    ├── integrity-swipe.png
    └── whistleblower.png

public/
├── amar-icon.png                     # Pixel-art AMAR crest (Dark theme / default)
├── amar-icon-light.png               # High-contrast AMAR crest (Light theme)
├── icon-192.png / icon-512.png       # PWA app icons
├── manifest.webmanifest              # Web App Manifest
└── assets/
    ├── characters/                   # Portraits (Agent AMAR, Agent Maya, Mentor, Corruptor, Guardian)
    ├── environments/                 # Illustrated backdrops (HQ, KL Skyline, Vault, 3 Stealth Floors)
    └── sprites/                      # Transparent 16-bit gameplay, walk/slide, & office prop sprites
        └── whistleblower/            # Exclusive Maya, Contractor, Mafia, Box, & 5 16-bit office props

src/
├── app/
│   ├── about/page.jsx                # About, mission, 4 cartridges, 8-character cast & GPL-3.0 License
│   ├── privacy/page.jsx              # Privacy Policy & data-minimization disclosure (PDPA-aligned)
│   ├── api/leaderboard/route.js      # GET top 20 (5 tabs) & POST high-score upsert
│   ├── play/
│   │   ├── audit-run/                # Game 1: Endless runner + gameEngine.js
│   │   ├── audit-doom/               # Game 2: Endless Wave FPS route
│   │   ├── approve-reject/           # Game 2 engine (doomEngine.js) & legacy route alias
│   │   ├── integrity-swipe/          # Game 3: Manila Dossier swiper + scenariosData.js
│   │   └── whistleblower/            # Game 4: Stealth engine (stealthEngine.js) + procedural levelsData.js
│   ├── globals.css
│   ├── layout.jsx                    # Root layout with Navbar, Footer, fonts & theme init
│   └── page.jsx                      # Codename Gate + AMAR HQ Hub (4 Cartridges + 8 Cast)
├── components/
│   ├── Footer.jsx                    # Institutional footer with About, Privacy & GPL-3.0 links
│   ├── LeaderboardModal.jsx          # 5-tab live leaderboard (Overall + 4 games)
│   ├── Navbar.jsx                    # Brand crest, codename editor, leaderboard, theme & mute
│   └── ResultCard.jsx                # End-game modal with confetti & auto leaderboard POST
└── lib/
    ├── db.js                         # LibSQL client & auto-migrating scores table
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
4. Deploy — the `scores` table (including the `whistleblower` column) is automatically initialized and migrated on the first `/api/leaderboard` request.

---

## API Endpoints

- `GET /api/leaderboard` — Returns top 20 players sorted by `overall`, `audit_run`, `approve_reject` (Audit Doom), `integrity_swipe`, and `whistleblower`.
- `POST /api/leaderboard` — Accepts `{ nickname, game, score }`, validates bounds (`0..50000`), sanitizes `nickname` (max 16 chars), and updates the player's score only if it beats their previous best (`MAX(existing, new)`).

---

## License & Credits

Designed & developed by **Jamal Gabriel** (`Copyright © 2026 Jamal Gabriel`) as an educational anti-corruption & integrity club project.  
Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)**.
