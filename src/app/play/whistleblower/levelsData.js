// Procedural 13x9 GBA Top-Down Stealth Maze Generator for "Whistleblower"
// Every run generates a fresh, guaranteed-solvable office cubicle maze!
// Tile legend:
//   # = Cubicle Wall (blocks movement & line-of-sight)
//   . = Office Floor
//   S = Player Spawn
//   D = Golden MACC Drop-Box (Exit)
//   K = Golden Keycard (unlocks sealed L security vault door!)
//   L = Locked Security Door (ONLY entrance into the sealed Vault Room!)
//   P = Interactive Office Printer (lures nearest boss for 3s)
//   B = Timed Laser Barrier (Level 3)

export const GRID_COLS = 13;
export const GRID_ROWS = 9;
export const TILE_SIZE = 48;
export const LEVEL_TIME_LIMIT = 45; // seconds per level

export const WHISTLEBLOWER_LEVEL_META = [
  {
    id: 1,
    theme: 'treasury',
    name: 'Club Treasury Room',
    subtitle:
      'Sneak past the Corrupt Treasurer & sweeping CCTV through the office cubicles to reach the MACC Drop-Box.',
    tip: 'Duck behind computer desks or jam the Printer [E] to lure the Treasurer away!',
  },
  {
    id: 2,
    theme: 'archive',
    name: 'Records Archive',
    subtitle:
      'Navigate the archive shelving, grab the Golden Keycard, and unlock the sealed Vault Door.',
    tip: 'The Vault Room is sealed—collect the Golden Keycard first to unlock the security door!',
  },
  {
    id: 3,
    theme: 'executive',
    name: 'Executive Office',
    subtitle:
      'Evade the 360° CCTV, timed laser gate, and Executive Boss to deliver the final audit evidence.',
    tip: 'Time your dash through the red Laser Gate and use [HIDE] if cornered!',
  },
];

// Keep backwards-compatible export for page initial state
export const WHISTLEBLOWER_LEVELS = WHISTLEBLOWER_LEVEL_META;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isReachable(grid, start, goal, blockedTiles = new Set(['#'])) {
  const q = [start];
  const seen = new Set([`${start.x},${start.y}`]);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (q.length > 0) {
    const cur = q.shift();
    if (cur.x === goal.x && cur.y === goal.y) return true;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) continue;
      const k = `${nx},${ny}`;
      if (seen.has(k)) continue;
      if (blockedTiles.has(grid[ny][nx])) continue;
      seen.add(k);
      q.push({ x: nx, y: ny });
    }
  }
  return false;
}

function findPatrolWaypoints(grid, regionFn, fallback) {
  // Collect open walkable tiles inside the requested zone, then pick 4 connected-ish patrol corners
  const candidates = [];
  for (let y = 1; y < GRID_ROWS - 1; y++) {
    for (let x = 1; x < GRID_COLS - 1; x++) {
      if (grid[y][x] === '.' && regionFn(x, y)) {
        candidates.push({ x, y });
      }
    }
  }
  if (candidates.length < 2) return fallback;

  // Pick a random open tile and build a clean 2–4 point patrol loop along straight walkable corridors
  const start = candidates[Math.floor(Math.random() * candidates.length)];
  const points = [start];
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];

  let cur = start;
  for (let step = 0; step < 3; step++) {
    let best = null;
    for (const [dx, dy] of shuffle(dirs)) {
      let tx = cur.x;
      let ty = cur.y;
      let steps = 0;
      while (steps < 4) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (
          nx <= 0 ||
          ny <= 0 ||
          nx >= GRID_COLS - 1 ||
          ny >= GRID_ROWS - 1 ||
          grid[ny][nx] !== '.' ||
          !regionFn(nx, ny)
        ) {
          break;
        }
        tx = nx;
        ty = ny;
        steps++;
      }
      if (steps >= 2 && (!best || steps > best.steps)) {
        best = { x: tx, y: ty, steps };
      }
    }
    if (best) {
      points.push({ x: best.x, y: best.y });
      cur = { x: best.x, y: best.y };
    }
  }

  return points.length >= 2 ? points : [candidates[0], candidates[candidates.length - 1]];
}

function carveBraidedOfficeMaze() {
  // Start with all walls '#'
  const grid = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => '#')
  );

  // Recursive backtracker on odd coordinates (1,3,5,7,9,11 x 1,3,5,7)
  const visited = new Set();
  function carve(x, y) {
    visited.add(`${x},${y}`);
    grid[y][x] = '.';
    for (const [dx, dy] of shuffle([
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ])) {
      const nx = x + dx;
      const ny = y + dy;
      if (
        nx > 0 &&
        ny > 0 &&
        nx < GRID_COLS - 1 &&
        ny < GRID_ROWS - 1 &&
        !visited.has(`${nx},${ny}`)
      ) {
        grid[y + dy / 2][x + dx / 2] = '.';
        carve(nx, ny);
      }
    }
  }
  carve(1, 7);

  // Braid the maze by knocking down ~32% of interior separator walls so there are
  // tactical flanking corridors & cubicle islands to duck around (like Metal Gear!)
  const interiorWalls = [];
  for (let y = 1; y < GRID_ROWS - 1; y++) {
    for (let x = 1; x < GRID_COLS - 1; x++) {
      if (grid[y][x] !== '#') continue;
      const horizOpen = grid[y][x - 1] === '.' && grid[y][x + 1] === '.';
      const vertOpen = grid[y - 1][x] === '.' && grid[y + 1][x] === '.';
      if (horizOpen || vertOpen) {
        interiorWalls.push({ x, y });
      }
    }
  }
  const toOpen = shuffle(interiorWalls).slice(0, Math.floor(interiorWalls.length * 0.34));
  for (const w of toOpen) {
    grid[w.y][w.x] = '.';
  }

  return grid;
}

export function generateWhistleblowerLevel(levelIndex) {
  const meta = WHISTLEBLOWER_LEVEL_META[levelIndex] || WHISTLEBLOWER_LEVEL_META[0];
  const spawn = { x: 1, y: 7 };
  const dropbox = { x: 11, y: 1 };

  for (let attempt = 0; attempt < 25; attempt++) {
    const grid = carveBraidedOfficeMaze();

    // Ensure spawn area has clean room to breathe
    grid[7][1] = 'S';
    grid[7][2] = '.';
    grid[6][1] = '.';

    let keycardPos = null;

    if (meta.id === 2) {
      // === SEALED VAULT ROOM (top-right x=9..11, y=1..2) ===
      // Solid walls seal the ENTIRE vault so you MUST unlock the single LOCK door 'L' with the Keycard!
      for (let y = 1; y <= 2; y++) {
        for (let x = 9; x <= 11; x++) {
          grid[y][x] = '.';
        }
      }
      // Left wall of vault (x=8, y=1..3) and bottom wall of vault (y=3, x=8..11)
      grid[1][8] = '#';
      grid[2][8] = '#';
      grid[3][8] = '#';
      grid[3][9] = '#';
      grid[3][10] = '#';
      grid[3][11] = '#';

      // Randomly place the SINGLE Locked Security Door 'L' either on the left wall (8,2) or bottom wall (10,3)
      const doorOnBottom = Math.random() > 0.5;
      if (doorOnBottom) {
        grid[3][10] = 'L';
        grid[4][10] = '.'; // Ensure corridor outside door is open
        grid[4][9] = '.';
      } else {
        grid[2][8] = 'L';
        grid[2][7] = '.';
        grid[3][7] = '.';
      }

      grid[1][11] = 'D';

      // Place Golden Keycard 'K' on an open tile in the left/top-left wing (far from Spawn & Vault)
      const keyCandidates = [];
      for (let y = 1; y <= 3; y++) {
        for (let x = 1; x <= 5; x++) {
          if (grid[y][x] === '.') keyCandidates.push({ x, y });
        }
      }
      keycardPos =
        keyCandidates.length > 0
          ? keyCandidates[Math.floor(Math.random() * keyCandidates.length)]
          : { x: 1, y: 1 };
      grid[keycardPos.y][keycardPos.x] = 'K';

      // Verify:
      // 1) Spawn -> Keycard is reachable with L locked
      // 2) Spawn -> Drop-Box is IMPOSSIBLE with L locked (proving Vault is 100% sealed!)
      // 3) Keycard -> Drop-Box IS reachable once L unlocks!
      const canReachKey = isReachable(grid, spawn, keycardPos, new Set(['#', 'L']));
      const blockedWithoutKey = !isReachable(grid, spawn, dropbox, new Set(['#', 'L']));
      const canFinishWithKey = isReachable(grid, keycardPos, dropbox, new Set(['#']));
      if (!canReachKey || !blockedWithoutKey || !canFinishWithKey) continue;
    } else if (meta.id === 3) {
      // === LEVEL 3: EXECUTIVE PENTHOUSE with Sealed Laser Chokepoint ===
      grid[1][11] = 'D';
      grid[1][10] = '.';
      grid[2][11] = '.';

      // Seal the executive corner with a single Timed Laser Barrier 'B' so timing the laser matters!
      grid[1][8] = '#';
      grid[2][8] = '#';
      grid[3][8] = '#';
      grid[3][9] = '#';
      grid[3][10] = '#';
      grid[3][11] = '#';
      if (Math.random() > 0.5) {
        grid[3][10] = 'B';
        grid[4][10] = '.';
      } else {
        grid[2][8] = 'B';
        grid[2][7] = '.';
      }
      // Open center hub for 360-degree CCTV camera at (6, 4)
      grid[4][6] = '.';
      grid[4][5] = '.';
      grid[4][7] = '.';
      grid[3][6] = '.';
      grid[5][6] = '.';

      if (!isReachable(grid, spawn, dropbox, new Set(['#']))) continue;
    } else {
      // === LEVEL 1: CLUB TREASURY ROOM ===
      grid[1][11] = 'D';
      grid[1][10] = '.';
      grid[2][11] = '.';
      if (!isReachable(grid, spawn, dropbox, new Set(['#']))) continue;
    }

    // Place 1 interactive Office Printer 'P' on an open mid/lower-corridor floor tile
    const printerCandidates = [];
    for (let y = 5; y <= 7; y++) {
      for (let x = 4; x <= 9; x++) {
        if (grid[y][x] === '.') printerCandidates.push({ x, y });
      }
    }
    if (printerCandidates.length > 0) {
      const pr = printerCandidates[Math.floor(Math.random() * printerCandidates.length)];
      grid[pr.y][pr.x] = 'P';
    }

    // Build dynamic guards & cameras adapted to the freshly randomized maze!
    let guards = [];
    let cameras = [];

    if (meta.id === 1) {
      guards = [
        {
          id: 'treasurer-1',
          name: 'Corrupt Treasurer',
          spriteKey: 'treasurer',
          speed: 2.0,
          visionRange: 3.6,
          fovDeg: 58,
          waypoints: findPatrolWaypoints(
            grid,
            (x, y) => x >= 4 && x <= 10 && y >= 2 && y <= 6,
            [
              { x: 5, y: 3 },
              { x: 9, y: 3 },
            ]
          ),
        },
      ];
      cameras = [
        {
          id: 'cam-1',
          x: 6,
          y: 1,
          baseAngleDeg: 105,
          sweepDeg: 45,
          sweepSpeed: 1.15,
          visionRange: 3.4,
          fovDeg: 46,
          full360: false,
        },
      ];
    } else if (meta.id === 2) {
      guards = [
        {
          id: 'security-1',
          name: 'Archive Security A',
          spriteKey: 'security',
          speed: 2.1,
          visionRange: 3.5,
          fovDeg: 56,
          waypoints: findPatrolWaypoints(
            grid,
            (x, y) => x >= 1 && x <= 5 && y >= 2 && y <= 5,
            [
              { x: 2, y: 3 },
              { x: 5, y: 3 },
            ]
          ),
        },
        {
          id: 'security-2',
          name: 'Archive Security B',
          spriteKey: 'security',
          speed: 2.2,
          visionRange: 3.6,
          fovDeg: 56,
          waypoints: findPatrolWaypoints(
            grid,
            (x, y) => x >= 6 && x <= 11 && y >= 4 && y <= 7,
            [
              { x: 7, y: 5 },
              { x: 10, y: 5 },
            ]
          ),
        },
      ];
      cameras = [
        {
          id: 'cam-2',
          x: 7,
          y: 1,
          baseAngleDeg: 135,
          sweepDeg: 40,
          sweepSpeed: 1.25,
          visionRange: 3.2,
          fovDeg: 44,
          full360: false,
        },
      ];
    } else {
      guards = [
        {
          id: 'penthouse-boss',
          name: 'Penthouse Boss',
          spriteKey: 'boss',
          speed: 2.75,
          visionRange: 3.9,
          fovDeg: 60,
          waypoints: findPatrolWaypoints(
            grid,
            (x, y) => x >= 7 && x <= 11 && y >= 4 && y <= 7,
            [
              { x: 7, y: 5 },
              { x: 11, y: 5 },
            ]
          ),
        },
        {
          id: 'security-3',
          name: 'Executive Security',
          spriteKey: 'security',
          speed: 2.15,
          visionRange: 3.4,
          fovDeg: 54,
          waypoints: findPatrolWaypoints(
            grid,
            (x, y) => x >= 1 && x <= 5 && y >= 1 && y <= 5,
            [
              { x: 1, y: 3 },
              { x: 5, y: 3 },
            ]
          ),
        },
      ];
      cameras = [
        {
          id: 'cam-360',
          x: 6,
          y: 4,
          baseAngleDeg: 0,
          sweepDeg: 360,
          sweepSpeed: 0.95,
          visionRange: 3.5,
          fovDeg: 48,
          full360: true,
        },
      ];
    }

    return {
      ...meta,
      grid: grid.map((r) => r.join('')),
      guards,
      cameras,
    };
  }

  // Fallback (should never trigger since attempt loop almost always succeeds on try #1)
  return {
    ...meta,
    grid: [
      '#############',
      '#K....###..D#',
      '#.###.###...#',
      '#.....###L###',
      '#.###.....#.#',
      '#....###....#',
      '#..###..P...#',
      '#S..........#',
      '#############',
    ],
    guards: [],
    cameras: [],
  };
}
