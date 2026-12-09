// 13x9 GBA Top-Down Stealth Grid Levels for "Whistleblower"
// Tile legend:
//   # = Cubicle Wall (blocks movement & line-of-sight)
//   . = Office Floor
//   S = Player Spawn
//   D = Golden MACC Drop-Box (Exit)
//   K = Golden Keycard (unlocks L)
//   L = Locked Security Door
//   P = Interactive Office Printer (lures nearest boss for 3s)
//   B = Timed Laser Barrier (Level 3)

export const GRID_COLS = 13;
export const GRID_ROWS = 9;
export const TILE_SIZE = 48;
export const LEVEL_TIME_LIMIT = 45; // seconds per level

export const WHISTLEBLOWER_LEVELS = [
  {
    id: 1,
    name: 'Club Treasury Room',
    subtitle: 'Sneak past the Corrupt Treasurer & sweeping CCTV to reach the MACC Drop-Box.',
    tip: 'Duck behind cubicle walls or tap the Printer to lure the Treasurer away!',
    grid: [
      '#############',
      '#...#......D#',
      '#...#..##...#',
      '#......##...#',
      '###..#......#',
      '#....#..###.#',
      '#..###......#',
      '#S...P......#',
      '#############',
    ],
    guards: [
      {
        id: 'treasurer-1',
        name: 'Corrupt Treasurer',
        spriteKey: 'treasurer',
        speed: 2.0, // tiles/sec
        visionRange: 3.6,
        fovDeg: 58,
        waypoints: [
          { x: 6, y: 3 },
          { x: 10, y: 3 },
          { x: 10, y: 6 },
          { x: 6, y: 6 },
        ],
      },
    ],
    cameras: [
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
    ],
  },
  {
    id: 2,
    name: 'Procurement Wing',
    subtitle: 'Grab the Golden Keycard to unlock the Security Door while dodging 2 Shady Vendors.',
    tip: 'Use [HIDE] File Stack Disguise (1× per level) if cornered in the corridor!',
    grid: [
      '#############',
      '#K....#....D#',
      '#.###.#.##..#',
      '#.....#.##..#',
      '#.###.#.#L###',
      '#.......#...#',
      '#..###..#...#',
      '#S.....P....#',
      '#############',
    ],
    guards: [
      {
        id: 'vendor-1',
        name: 'Shady Vendor A',
        spriteKey: 'vendor',
        speed: 2.15,
        visionRange: 3.5,
        fovDeg: 56,
        waypoints: [
          { x: 1, y: 3 },
          { x: 5, y: 3 },
          { x: 5, y: 1 },
          { x: 5, y: 5 },
          { x: 1, y: 5 },
        ],
      },
      {
        id: 'vendor-2',
        name: 'Shady Vendor B',
        spriteKey: 'vendor',
        speed: 2.25,
        visionRange: 3.6,
        fovDeg: 56,
        waypoints: [
          { x: 7, y: 5 },
          { x: 7, y: 1 },
          { x: 7, y: 6 },
          { x: 11, y: 6 },
          { x: 11, y: 5 },
          { x: 7, y: 5 },
        ],
      },
    ],
    cameras: [
      {
        id: 'cam-2',
        x: 9,
        y: 1,
        baseAngleDeg: 135,
        sweepDeg: 38,
        sweepSpeed: 1.3,
        visionRange: 3.2,
        fovDeg: 44,
        full360: false,
      },
    ],
  },
  {
    id: 3,
    name: 'Executive Penthouse',
    subtitle: 'Evade the 360° CCTV, timed laser barrier, and fast Penthouse Boss to expose the vault.',
    tip: 'Wait for the red Laser Barrier to blink off, and jam the Printer to pull the Boss away!',
    grid: [
      '#############',
      '#.....#....D#',
      '#.##..#B##..#',
      '#.##....##..#',
      '#....#......#',
      '###..#..###.#',
      '#....#..P...#',
      '#S..P.......#',
      '#############',
    ],
    guards: [
      {
        id: 'penthouse-boss',
        name: 'Penthouse Boss',
        spriteKey: 'boss',
        speed: 2.85,
        visionRange: 4.0,
        fovDeg: 62,
        waypoints: [
          { x: 11, y: 3 },
          { x: 11, y: 6 },
          { x: 7, y: 6 },
          { x: 7, y: 4 },
          { x: 11, y: 4 },
        ],
      },
      {
        id: 'treasurer-3',
        name: 'Vault Guard',
        spriteKey: 'treasurer',
        speed: 2.2,
        visionRange: 3.4,
        fovDeg: 54,
        waypoints: [
          { x: 1, y: 4 },
          { x: 4, y: 4 },
          { x: 4, y: 1 },
          { x: 1, y: 1 },
        ],
      },
    ],
    cameras: [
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
    ],
  },
];
