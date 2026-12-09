import {
  generateWhistleblowerLevel,
  GRID_COLS,
  GRID_ROWS,
  LEVEL_TIME_LIMIT,
  TILE_SIZE,
  WHISTLEBLOWER_LEVELS,
} from './levelsData';

export const MAX_HEARTS = 3;
export const ALERT_GRACE_SEC = 0.4;
export const DISGUISE_DURATION_SEC = 2.5;
export const PRINTER_LURE_SEC = 3.0;

const CANVAS_W = GRID_COLS * TILE_SIZE;
const CANVAS_H = GRID_ROWS * TILE_SIZE;
const PLAYER_MOVE_SPEED = 4.6; // tiles/sec (normalized for smooth 8-direction movement!)
const PLAYER_RADIUS = 0.30; // tiles (smooth circle-vs-tile corner sliding)
const FRAME_PX = 72; // each cell in 3x4 216x288 sprite sheet

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Convert angle (radians) to 4-dir sprite sheet row: 0=down, 1=up, 2=left, 3=right
function angleToDirRow(angle) {
  const a = normalizeAngle(angle);
  if (a >= -Math.PI * 0.25 && a <= Math.PI * 0.25) return 3; // right
  if (a > Math.PI * 0.25 && a < Math.PI * 0.75) return 0; // down
  if (a < -Math.PI * 0.25 && a > -Math.PI * 0.75) return 1; // up
  return 2; // left
}

export function createWhistleblowerEngine(canvas, callbacks = {}) {
  const ctx = canvas.getContext('2d');

  // Preload 100% exclusive high-detail 16-bit Whistleblower sprites (zero reuse from other games!)
  const sprites = {};
  if (typeof window !== 'undefined') {
    const urls = {
      playerIdle: '/assets/sprites/whistleblower/maya-idle.png?v=7',
      playerWalk1: '/assets/sprites/whistleblower/maya-walk-1.png?v=7',
      playerWalk2: '/assets/sprites/whistleblower/maya-walk-2.png?v=7',
      treasurer1: '/assets/sprites/whistleblower/contractor-walk-1.png?v=7',
      treasurer2: '/assets/sprites/whistleblower/contractor-walk-2.png?v=7',
      security1: '/assets/sprites/whistleblower/contractor-walk-1.png?v=7',
      security2: '/assets/sprites/whistleblower/contractor-walk-2.png?v=7',
      boss1: '/assets/sprites/whistleblower/mafia-walk-1.png?v=7',
      boss2: '/assets/sprites/whistleblower/mafia-walk-2.png?v=7',
      disguise: '/assets/sprites/whistleblower/file-stack.png?v=7',
      propDesk: '/assets/sprites/whistleblower/prop-desk.png?v=6',
      propShelf: '/assets/sprites/whistleblower/prop-shelf.png?v=6',
      propCabinet: '/assets/sprites/whistleblower/prop-cabinet.png?v=6',
      propPrinter: '/assets/sprites/whistleblower/prop-printer.png?v=6',
      propDropbox: '/assets/sprites/whistleblower/prop-dropbox.png?v=6',
      bg_treasury: '/assets/environments/whistleblower-treasury.jpg',
      bg_archive: '/assets/environments/whistleblower-archive.jpg',
      bg_executive: '/assets/environments/whistleblower-executive.jpg',
    };
    Object.entries(urls).forEach(([key, src]) => {
      const img = new window.Image();
      img.onload = () => {
        sprites[key] = img;
      };
      img.src = src;
    });
  }

  // Diagonal hatch pattern for crisp, stealth-readable vision cones
  let hatchPatternSafe = null;
  let hatchPatternAlert = null;
  if (typeof document !== 'undefined') {
    const makeHatch = (bg, stripe) => {
      const patCanvas = document.createElement('canvas');
      patCanvas.width = 12;
      patCanvas.height = 12;
      const pctx = patCanvas.getContext('2d');
      pctx.fillStyle = bg;
      pctx.fillRect(0, 0, 12, 12);
      pctx.strokeStyle = stripe;
      pctx.lineWidth = 2;
      pctx.beginPath();
      pctx.moveTo(-2, 12);
      pctx.lineTo(12, -2);
      pctx.moveTo(4, 14);
      pctx.lineTo(14, 4);
      pctx.stroke();
      return ctx.createPattern(patCanvas, 'repeat');
    };
    hatchPatternSafe = makeHatch('rgba(169, 54, 59, 0.24)', 'rgba(244, 63, 94, 0.34)');
    hatchPatternAlert = makeHatch('rgba(225, 29, 72, 0.42)', 'rgba(254, 205, 211, 0.55)');
  }

  let rafId = null;
  let lastTs = 0;
  let destroyed = false;
  let minimapCanvas = null;

  const state = {
    status: 'idle', // 'idle' | 'playing' | 'level_clear' | 'gameover'
    levelIndex: 0,
    theme: 'treasury',
    timeLeft: LEVEL_TIME_LIMIT,
    hearts: MAX_HEARTS,
    totalScore: 0,
    levelAlarms: 0,
    totalAlarms: 0,
    levelsCleared: 0,
    hasKeycard: false,
    disguiseCharges: 1,
    disguiseTimer: 0,
    alertTimer: 0,
    alertSpotterId: null,
    damageFlash: 0,
    laserPhase: 0,
    laserActive: true,
    grid: [],
    propMap: [],
    spawn: { x: 1, y: 7 },
    player: {
      x: 1,
      y: 7,
      dirRow: 3, // 0=down, 1=up, 2=left, 3=right
      moving: false,
      animPhase: 0,
    },
    activeKeys: new Set(), // 'up' | 'down' | 'left' | 'right' for smooth 8-direction movement
    pathQueue: [],
    guards: [],
    cameras: [],
    printers: [],
    floatingTexts: [],
    dustParticles: [],
    levelClearSummary: null,
  };

  let lastHudKey = '';

  function computeStealthState() {
    if (state.damageFlash > 0) return 'ALARM';
    if (state.alertTimer > 0) return 'DETECTED';
    const anySuspicious =
      state.guards.some((g) => g.suspiciousTimer > 0) ||
      state.cameras.some((c) => c.suspiciousTimer > 0);
    if (anySuspicious) return 'SUSPICIOUS';
    return 'SAFE';
  }

  function computeObjectiveText() {
    if (state.levelIndex === 1 && !state.hasKeycard) {
      return 'Find Golden Keycard to unlock Vault Door';
    }
    if (state.levelIndex === 1 && state.hasKeycard) {
      return 'Vault Unlocked — Reach the MACC Drop-Box';
    }
    if (state.levelIndex === 2) {
      return 'Pass Laser Gate & deliver Secret Audit File';
    }
    return 'Deliver Secret Audit File to MACC Drop-Box';
  }

  function syncHud(force = false) {
    const levelDef = WHISTLEBLOWER_LEVELS[state.levelIndex] || WHISTLEBLOWER_LEVELS[0];
    const secLeft = Math.ceil(Math.max(0, state.timeLeft));
    const stealthState = computeStealthState();
    const printerActive = state.printers.some((p) => p.timer > 0);
    const key = [
      state.status,
      state.levelIndex,
      secLeft,
      state.hearts,
      state.totalScore,
      state.hasKeycard,
      state.disguiseCharges,
      state.disguiseTimer > 0,
      stealthState,
      printerActive,
      state.levelAlarms,
    ].join('|');
    if (force || key !== lastHudKey) {
      lastHudKey = key;
      callbacks.onHudUpdate?.({
        status: state.status,
        levelNumber: state.levelIndex + 1,
        totalLevels: WHISTLEBLOWER_LEVELS.length,
        levelName: levelDef.name,
        levelSubtitle: levelDef.subtitle,
        levelTip: levelDef.tip,
        objective: computeObjectiveText(),
        stealthState,
        timeLeft: secLeft,
        hearts: state.hearts,
        score: state.totalScore,
        hasKeycard: state.hasKeycard,
        disguiseCharges: state.disguiseCharges,
        disguiseActive: state.disguiseTimer > 0,
        disguiseTimeLeft: Number(state.disguiseTimer.toFixed(1)),
        printerActive,
        inAlert: state.alertTimer > 0,
        levelAlarms: state.levelAlarms,
        levelClearSummary: state.levelClearSummary,
      });
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(CANVAS_W * dpr);
    const targetH = Math.round(CANVAS_H * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addFloatingText(text, tileX, tileY, color = '#D6AA42') {
    state.floatingTexts.push({
      text,
      x: (tileX + 0.5) * TILE_SIZE,
      y: (tileY + 0.15) * TILE_SIZE,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function getTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= GRID_COLS || ty >= GRID_ROWS) return '#';
    return state.grid[ty]?.[tx] ?? '#';
  }

  function isWallForVision(tx, ty) {
    const tile = getTile(tx, ty);
    return tile === '#' || (tile === 'L' && !state.hasKeycard);
  }

  function isTileSolid(tx, ty, isGuard = false) {
    const tile = getTile(tx, ty);
    if (tile === '#') return true;
    if (tile === 'L' && !state.hasKeycard) return true;
    if (!isGuard && tile === 'B' && state.laserActive) return true;
    return false;
  }

  // Smooth circle-vs-grid collision so 8-direction movement glides cleanly around furniture corners
  function canOccupy(cx, cy, radius = PLAYER_RADIUS) {
    const minTx = Math.floor(cx + 0.5 - radius);
    const maxTx = Math.floor(cx + 0.5 + radius);
    const minTy = Math.floor(cy + 0.5 - radius);
    const maxTy = Math.floor(cy + 0.5 + radius);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (isTileSolid(tx, ty, false)) return false;
      }
    }
    return true;
  }

  function buildPropMap(grid, theme) {
    // Assign rich pixel-art office furniture props to interior wall tiles so rooms look hand-crafted!
    return grid.map((row, y) =>
      row.map((ch, x) => {
        if (ch !== '#') return null;
        // Outer perimeter walls stay structural architecture
        if (x === 0 || y === 0 || x === GRID_COLS - 1 || y === GRID_ROWS - 1) {
          return 'outer';
        }
        const hash = (x * 17 + y * 31) % 10;
        if (theme === 'treasury') {
          if (hash <= 3) return 'computer_desk';
          if (hash <= 6) return 'cabinet';
          if (hash === 7) return 'plant';
          return 'cubicle';
        }
        if (theme === 'archive') {
          if (hash <= 6) return 'archive_shelf';
          if (hash === 7) return 'crate';
          return 'cabinet';
        }
        // Executive Office
        if (hash <= 3) return 'exec_desk';
        if (hash <= 6) return 'server_console';
        if (hash === 7) return 'plant';
        return 'exec_wall';
      })
    );
  }

  function loadLevel(idx, nextStatus = 'playing') {
    const def = generateWhistleblowerLevel(idx);
    if (!def) return;

    state.levelIndex = idx;
    state.theme = def.theme || 'treasury';
    state.status = nextStatus;
    state.timeLeft = LEVEL_TIME_LIMIT;
    state.levelAlarms = 0;
    state.hasKeycard = false;
    state.disguiseCharges = 1;
    state.disguiseTimer = 0;
    state.alertTimer = 0;
    state.alertSpotterId = null;
    state.damageFlash = 0;
    state.laserPhase = 0;
    state.laserActive = true;
    state.pathQueue = [];
    state.activeKeys.clear();
    state.floatingTexts = [];
    state.dustParticles = [];
    state.levelClearSummary = null;

    state.grid = def.grid.map((row) => row.split(''));
    state.propMap = buildPropMap(state.grid, state.theme);
    state.printers = [];
    state.spawn = { x: 1, y: 7 };

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const ch = state.grid[y][x];
        if (ch === 'S') state.spawn = { x, y };
        else if (ch === 'P') state.printers.push({ x, y, timer: 0 });
      }
    }

    state.player = {
      x: state.spawn.x,
      y: state.spawn.y,
      dirRow: 3,
      moving: false,
      animPhase: 0,
    };

    state.guards = def.guards.map((g) => {
      const startWp = g.waypoints[0];
      const nextWp = g.waypoints[1] || startWp;
      return {
        ...g,
        x: startWp.x,
        y: startWp.y,
        wpIndex: 1 % g.waypoints.length,
        angle: Math.atan2(nextWp.y - startWp.y, nextWp.x - startWp.x),
        animPhase: Math.random() * 6,
        suspiciousTimer: 0,
        alertActive: false,
        lureTarget: null,
        lureTimer: 0,
      };
    });

    state.cameras = def.cameras.map((c) => ({
      ...c,
      phase: Math.random() * Math.PI * 2,
      angle: degToRad(c.baseAngleDeg),
      alertActive: false,
      suspiciousTimer: 0,
    }));

    syncHud(true);
  }

  function startNewGame() {
    state.hearts = MAX_HEARTS;
    state.totalScore = 0;
    state.totalAlarms = 0;
    state.levelsCleared = 0;
    loadLevel(0, 'playing');
  }

  function nextLevel() {
    if (state.levelIndex + 1 < WHISTLEBLOWER_LEVELS.length) {
      loadLevel(state.levelIndex + 1, 'playing');
    } else {
      finishGame('cleared');
    }
  }

  function finishGame(reason) {
    state.status = 'gameover';
    state.activeKeys.clear();
    syncHud(true);
    callbacks.onGameOver?.({
      score: state.totalScore,
      levelsCleared: state.levelsCleared,
      totalLevels: WHISTLEBLOWER_LEVELS.length,
      heartsLeft: state.hearts,
      totalAlarms: state.totalAlarms,
      reason,
    });
  }

  // BFS shortest path for mobile Tap-on-Tile AND smart Guard/Boss navigation around walls
  function computePath(startX, startY, goalX, goalY, isGuard = false) {
    if (startX === goalX && startY === goalY) return [];
    const queue = [{ x: startX, y: startY }];
    const visited = new Set([`${startX},${startY}`]);
    const parent = new Map();
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === goalX && cur.y === goalY) {
        const path = [];
        let k = `${goalX},${goalY}`;
        while (k !== `${startX},${startY}`) {
          const [px, py] = k.split(',').map(Number);
          path.unshift({ x: px, y: py });
          k = parent.get(k);
        }
        return path;
      }
      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const nk = `${nx},${ny}`;
        if (visited.has(nk) || isTileSolid(nx, ny, isGuard)) continue;
        visited.add(nk);
        parent.set(nk, `${cur.x},${cur.y}`);
        queue.push({ x: nx, y: ny });
      }
    }
    return [];
  }

  function setDirectionKey(dir, active) {
    if (!dir) {
      state.activeKeys.clear();
      return;
    }
    if (active) {
      state.activeKeys.add(dir);
      state.pathQueue = [];
    } else {
      state.activeKeys.delete(dir);
    }
  }

  function setHeldDir(dir) {
    state.activeKeys.clear();
    if (dir) {
      state.activeKeys.add(dir);
      state.pathQueue = [];
    }
  }

  function activateDisguise() {
    if (state.status !== 'playing') return;
    if (state.disguiseCharges <= 0 || state.disguiseTimer > 0) return;
    state.disguiseCharges -= 1;
    state.disguiseTimer = DISGUISE_DURATION_SEC;
    state.pathQueue = [];
    if (state.alertTimer > 0) {
      state.alertTimer = 0;
      state.guards.forEach((g) => {
        if (g.alertActive) {
          g.alertActive = false;
          g.suspiciousTimer = 1.6;
        }
      });
      state.cameras.forEach((c) => {
        c.alertActive = false;
      });
    }
    callbacks.onDisguise?.();
    addFloatingText('FILE DISGUISE!', state.player.x, state.player.y, '#34D399');
    syncHud(true);
  }

  function triggerPrinter(printer) {
    if (!printer || printer.timer > 0) return;
    printer.timer = PRINTER_LURE_SEC;
    callbacks.onPrinter?.();
    addFloatingText('♪ PRINTER JAM!', printer.x, printer.y, '#38BDF8');

    let nearest = null;
    let bestDist = Infinity;
    for (const g of state.guards) {
      const d = Math.hypot(g.x - printer.x, g.y - printer.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = g;
      }
    }
    if (nearest) {
      nearest.lureTarget = { x: printer.x, y: printer.y };
      nearest.lureTimer = PRINTER_LURE_SEC;
      nearest.suspiciousTimer = PRINTER_LURE_SEC;
    }
    syncHud(true);
  }

  function interactNearbyPrinter() {
    if (state.status !== 'playing') return;
    const px = state.player.x;
    const py = state.player.y;
    let nearestReady = null;
    let bestDist = Infinity;
    for (const pr of state.printers) {
      if (pr.timer > 0) continue;
      const d = Math.hypot(pr.x - px, pr.y - py);
      if (d < bestDist) {
        bestDist = d;
        nearestReady = pr;
      }
    }
    if (nearestReady) triggerPrinter(nearestReady);
  }

  function handleCanvasTap(clientX, clientY) {
    if (state.status !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    const ly = ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    const tx = Math.floor(lx / TILE_SIZE);
    const ty = Math.floor(ly / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= GRID_COLS || ty >= GRID_ROWS) return;

    const tapTileX = lx / TILE_SIZE - 0.5;
    const tapTileY = ly / TILE_SIZE - 0.5;
    const tappedPrinter = state.printers.find(
      (p) => (p.x === tx && p.y === ty) || Math.hypot(p.x - tapTileX, p.y - tapTileY) <= 0.72
    );
    if (tappedPrinter) {
      triggerPrinter(tappedPrinter);
      return;
    }

    if (isTileSolid(tx, ty, false)) return;
    const sx = Math.round(state.player.x);
    const sy = Math.round(state.player.y);
    const path = computePath(sx, sy, tx, ty);
    if (path.length > 0) {
      state.pathQueue = path;
      state.activeKeys.clear();
    }
  }

  function castRay(originX, originY, angle, maxDistPx) {
    const step = 4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let d = step; d <= maxDistPx; d += step) {
      const rx = originX + cos * d;
      const ry = originY + sin * d;
      const tx = Math.floor(rx / TILE_SIZE);
      const ty = Math.floor(ry / TILE_SIZE);
      if (isWallForVision(tx, ty)) {
        return { x: rx, y: ry, dist: d };
      }
    }
    return {
      x: originX + cos * maxDistPx,
      y: originY + sin * maxDistPx,
      dist: maxDistPx,
    };
  }

  function canSeePlayer(originTileX, originTileY, viewAngle, fovDeg, rangeTiles) {
    if (state.disguiseTimer > 0) return false;
    const ox = (originTileX + 0.5) * TILE_SIZE;
    const oy = (originTileY + 0.5) * TILE_SIZE;
    const px = (state.player.x + 0.5) * TILE_SIZE;
    const py = (state.player.y + 0.5) * TILE_SIZE;
    const dx = px - ox;
    const dy = py - oy;
    const dist = Math.hypot(dx, dy);
    const maxDist = rangeTiles * TILE_SIZE;
    if (dist > maxDist) return false;
    if (dist < TILE_SIZE * 0.45) return true;

    const angleToPlayer = Math.atan2(dy, dx);
    const diff = Math.abs(normalizeAngle(angleToPlayer - viewAngle));
    if (diff > degToRad(fovDeg * 0.5)) return false;

    const hit = castRay(ox, oy, angleToPlayer, dist);
    return hit.dist >= dist - 6;
  }

  function handlePlayerCaught() {
    state.levelAlarms += 1;
    state.totalAlarms += 1;
    state.hearts = Math.max(0, state.hearts - 1);
    state.alertTimer = 0;
    state.alertSpotterId = null;
    state.damageFlash = 0.45;
    state.pathQueue = [];
    state.activeKeys.clear();
    state.guards.forEach((g) => {
      g.alertActive = false;
      g.suspiciousTimer = 1.0;
    });
    state.cameras.forEach((c) => {
      c.alertActive = false;
    });
    callbacks.onCaught?.();

    if (state.hearts <= 0) {
      finishGame('hearts');
      return;
    }

    state.player.x = state.spawn.x;
    state.player.y = state.spawn.y;
    state.player.moving = false;
    addFloatingText('SPOTTED! -1 HEART', state.spawn.x, state.spawn.y, '#FB7185');
    syncHud(true);
  }

  function checkTileInteraction(tx, ty) {
    const tile = getTile(tx, ty);
    if (tile === 'K' && !state.hasKeycard) {
      state.hasKeycard = true;
      state.grid[ty][tx] = '.';
      callbacks.onKeycard?.();
      addFloatingText('KEYCARD ACQUIRED!', tx, ty, '#D6AA42');
      syncHud(true);
    } else if (tile === 'D') {
      const timeBonus = Math.ceil(Math.max(0, state.timeLeft)) * 10;
      const ghostBonus = state.levelAlarms === 0 ? 200 : 0;
      const levelScore = 300 + timeBonus + ghostBonus;
      state.totalScore += levelScore;
      state.levelsCleared += 1;
      state.pathQueue = [];
      state.activeKeys.clear();
      callbacks.onLevelClear?.();

      const isFinal = state.levelIndex + 1 >= WHISTLEBLOWER_LEVELS.length;
      if (isFinal) {
        finishGame('cleared');
      } else {
        state.status = 'level_clear';
        state.levelClearSummary = {
          levelName: WHISTLEBLOWER_LEVELS[state.levelIndex].name,
          baseBonus: 300,
          timeBonus,
          ghostBonus,
          levelScore,
          nextLevelName: WHISTLEBLOWER_LEVELS[state.levelIndex + 1].name,
        };
        syncHud(true);
      }
    }
  }

  function update(dt) {
    if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt);

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 32 * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    for (let i = state.dustParticles.length - 1; i >= 0; i--) {
      const dp = state.dustParticles[i];
      dp.life -= dt;
      dp.x += dp.vx * dt;
      dp.y += dp.vy * dt;
      if (dp.life <= 0) state.dustParticles.splice(i, 1);
    }

    if (state.status !== 'playing') return;

    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      callbacks.onCaught?.();
      finishGame('time');
      return;
    }

    if (state.disguiseTimer > 0) {
      state.disguiseTimer = Math.max(0, state.disguiseTimer - dt);
    }

    state.laserPhase = (state.laserPhase + dt) % 4.2;
    state.laserActive = state.laserPhase < 2.2;
    if (
      state.laserActive &&
      getTile(Math.round(state.player.x), Math.round(state.player.y)) === 'B'
    ) {
      handlePlayerCaught();
      return;
    }

    for (const pr of state.printers) {
      if (pr.timer > 0) pr.timer = Math.max(0, pr.timer - dt);
    }

    // === SMOOTH 8-DIRECTION MOVEMENT (with diagonal normalization!) ===
    const p = state.player;
    let vx = 0;
    let vy = 0;
    if (state.activeKeys.has('left')) vx -= 1;
    if (state.activeKeys.has('right')) vx += 1;
    if (state.activeKeys.has('up')) vy -= 1;
    if (state.activeKeys.has('down')) vy += 1;

    if (vx !== 0 || vy !== 0) {
      // Normalize diagonal vector so diagonal movement is NOT faster!
      const len = Math.hypot(vx, vy);
      const dx = (vx / len) * PLAYER_MOVE_SPEED * dt;
      const dy = (vy / len) * PLAYER_MOVE_SPEED * dt;

      if (Math.abs(vx) >= Math.abs(vy)) {
        p.dirRow = vx > 0 ? 3 : 2;
      } else {
        p.dirRow = vy > 0 ? 0 : 1;
      }

      // Axis-separated collision for silky smooth corner sliding
      if (canOccupy(p.x + dx, p.y)) p.x += dx;
      if (canOccupy(p.x, p.y + dy)) p.y += dy;
      const prevStep = Math.floor(p.animPhase);
      p.moving = true;
      p.animPhase += dt * 11;
      if (Math.floor(p.animPhase) !== prevStep) {
        state.dustParticles.push({
          x: (p.x + 0.5) * TILE_SIZE - (vx / len) * 6,
          y: (p.y + 0.5) * TILE_SIZE + 14,
          vx: -(vx / len) * 18 + (Math.random() - 0.5) * 14,
          vy: -(vy / len) * 12 - 6,
          size: 3.5,
          color: 'rgba(232, 233, 236, 0.55)',
          life: 0.28,
          maxLife: 0.28,
        });
      }
    } else if (state.pathQueue.length > 0) {
      // Mobile Tap-on-Tile smooth path following
      const next = state.pathQueue[0];
      const dx = next.x - p.x;
      const dy = next.y - p.y;
      const dist = Math.hypot(dx, dy);
      const step = PLAYER_MOVE_SPEED * dt;
      if (dist <= step) {
        if (canOccupy(next.x, next.y)) {
          p.x = next.x;
          p.y = next.y;
          state.pathQueue.shift();
        } else {
          state.pathQueue = [];
        }
      } else {
        const nx = p.x + (dx / dist) * step;
        const ny = p.y + (dy / dist) * step;
        if (canOccupy(nx, ny)) {
          p.x = nx;
          p.y = ny;
          p.dirRow = angleToDirRow(Math.atan2(dy, dx));
        } else {
          state.pathQueue = [];
        }
      }
      const prevStep = Math.floor(p.animPhase);
      p.moving = true;
      p.animPhase += dt * 11;
      if (Math.floor(p.animPhase) !== prevStep) {
        state.dustParticles.push({
          x: (p.x + 0.5) * TILE_SIZE,
          y: (p.y + 0.5) * TILE_SIZE + 14,
          vx: (Math.random() - 0.5) * 16,
          vy: -8,
          size: 3.5,
          color: 'rgba(232, 233, 236, 0.55)',
          life: 0.28,
          maxLife: 0.28,
        });
      }
    } else {
      p.moving = false;
    }

    // Check pickups & drop-box on current tile
    checkTileInteraction(Math.round(p.x), Math.round(p.y));
    if (state.status !== 'playing') return;

    // Update patrolling Security / Treasurer / Boss guards (with BFS pathfinding around walls!)
    let spottedBy = null;
    for (const g of state.guards) {
      if (g.suspiciousTimer > 0) g.suspiciousTimer = Math.max(0, g.suspiciousTimer - dt);

      let goal = g.waypoints[g.wpIndex];
      if (g.lureTimer > 0 && g.lureTarget) {
        g.lureTimer = Math.max(0, g.lureTimer - dt);
        goal = g.lureTarget;
        if (g.lureTimer === 0) {
          g.lureTarget = null;
          g.pathQueue = [];
          g.lastGoalKey = null;
        }
      }

      const goalKey = `${goal.x},${goal.y}`;
      if (!g.pathQueue) g.pathQueue = [];
      if (g.lastGoalKey !== goalKey) {
        g.lastGoalKey = goalKey;
        g.pathQueue = computePath(Math.round(g.x), Math.round(g.y), goal.x, goal.y, true);
      }

      const stepTarget = g.pathQueue.length > 0 ? g.pathQueue[0] : goal;
      const dx = stepTarget.x - g.x;
      const dy = stepTarget.y - g.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.08) {
        g.animPhase += dt * 7.5;
        const moveStep = Math.min(dist, g.speed * dt);
        const nx = g.x + (dx / dist) * moveStep;
        const ny = g.y + (dy / dist) * moveStep;
        if (!isTileSolid(Math.round(nx), Math.round(ny), true)) {
          g.x = nx;
          g.y = ny;
        } else {
          // Recompute path around any newly blocked obstacle or advance waypoint if unreachable
          g.pathQueue = computePath(Math.round(g.x), Math.round(g.y), goal.x, goal.y, true);
          if (g.pathQueue.length === 0 && !g.lureTarget) {
            g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
            g.lastGoalKey = null;
          }
        }
        const desiredAngle = Math.atan2(dy, dx);
        g.angle += normalizeAngle(desiredAngle - g.angle) * Math.min(1, dt * 10);
      } else if (g.pathQueue.length > 0) {
        g.x = stepTarget.x;
        g.y = stepTarget.y;
        g.pathQueue.shift();
      } else if (!g.lureTarget) {
        g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
        g.lastGoalKey = null;
      }

      const sees = canSeePlayer(g.x, g.y, g.angle, g.fovDeg, g.visionRange);
      g.alertActive = sees;
      if (sees && !spottedBy) spottedBy = g.id;
    }

    // Update CCTV cameras
    for (const c of state.cameras) {
      if (c.suspiciousTimer > 0) c.suspiciousTimer = Math.max(0, c.suspiciousTimer - dt);
      c.phase += dt * c.sweepSpeed;
      c.angle = c.full360
        ? normalizeAngle(c.phase)
        : degToRad(c.baseAngleDeg + Math.sin(c.phase) * c.sweepDeg);

      const sees = canSeePlayer(c.x, c.y, c.angle, c.fovDeg, c.visionRange);
      c.alertActive = sees;
      if (sees && !spottedBy) spottedBy = c.id;
    }

    // 0.4s "!" Alert Grace Window
    if (spottedBy) {
      if (state.alertTimer === 0) callbacks.onAlert?.();
      state.alertSpotterId = spottedBy;
      state.alertTimer += dt;
      if (state.alertTimer >= ALERT_GRACE_SEC) {
        handlePlayerCaught();
        return;
      }
    } else if (state.alertTimer > 0) {
      state.alertTimer = 0;
      const prevId = state.alertSpotterId;
      state.alertSpotterId = null;
      const g = state.guards.find((item) => item.id === prevId);
      if (g) g.suspiciousTimer = 1.6;
      const c = state.cameras.find((item) => item.id === prevId);
      if (c) c.suspiciousTimer = 1.4;
      addFloatingText('ESCAPED!', state.player.x, state.player.y, '#34D399');
    }

    syncHud(false);
  }

  function drawThemedFloor(x, y, px, py) {
    const even = (x + y) % 2 === 0;
    if (state.theme === 'treasury') {
      // Floor 1: Warm wood hallway border + cool office carpet interior
      const isHall = x === 1 || y === 7 || x === 11;
      if (isHall) {
        ctx.fillStyle = even ? '#2D241E' : '#261E19';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(214, 170, 66, 0.08)';
        ctx.fillRect(px, py + 14, TILE_SIZE, 2);
        ctx.fillRect(px, py + 32, TILE_SIZE, 2);
      } else {
        ctx.fillStyle = even ? '#18243A' : '#141E32';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      }
    } else if (state.theme === 'archive') {
      // Floor 2: Slate archive floor tiles with subtle grid joints
      ctx.fillStyle = even ? '#1B2230' : '#161C28';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    } else {
      // Floor 3: Deep executive navy & dark mahogany diamond trim
      ctx.fillStyle = even ? '#141A2E' : '#1A1728';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(214, 170, 66, 0.07)';
      ctx.fillRect(px + 20, py + 20, 8, 8);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  }

  function drawPropSprite(img, px, py, scale = 1.04, yOffset = -2) {
    if (!img || !img.naturalWidth) return false;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    let drawW = TILE_SIZE * scale;
    let drawH = drawW / aspect;
    if (drawH > TILE_SIZE * scale) {
      drawH = TILE_SIZE * scale;
      drawW = drawH * aspect;
    }
    const dx = Math.round(px + (TILE_SIZE - drawW) / 2);
    const dy = Math.round(py + (TILE_SIZE - drawH) / 2 + yOffset);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, dx, dy, Math.round(drawW), Math.round(drawH));
    return true;
  }

  function drawFurnitureWall(px, py, prop, timeSec, gx = 0, gy = 0) {
    if (prop === 'outer') {
      // Seamless 16-bit architectural institutional perimeter wall (continuous paneling + brass molding!)
      const isTop = gy === 0;
      const isBottom = gy === GRID_ROWS - 1;
      const isLeft = gx === 0;
      const isRight = gx === GRID_COLS - 1;
      const isCorner = (isTop || isBottom) && (isLeft || isRight);

      // Base dark architectural stone/mahogany wall fill
      const baseColor =
        state.theme === 'treasury'
          ? '#1A1822'
          : state.theme === 'archive'
            ? '#131C2B'
            : '#1A1320';
      const panelColor =
        state.theme === 'treasury'
          ? '#2A222E'
          : state.theme === 'archive'
            ? '#1E2C42'
            : '#2C1E2B';
      ctx.fillStyle = baseColor;
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

      // Subtle beveled top cap
      ctx.fillStyle = panelColor;
      ctx.fillRect(px, py + 4, TILE_SIZE, TILE_SIZE - 8);

      // Continuous golden institutional crown molding along the inner room boundary
      ctx.fillStyle = '#D6AA42';
      if (isTop && !isLeft && !isRight) {
        ctx.fillRect(px, py + TILE_SIZE - 5, TILE_SIZE, 3);
        ctx.fillStyle = '#070C17';
        ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
      } else if (isBottom && !isLeft && !isRight) {
        ctx.fillRect(px, py + 2, TILE_SIZE, 3);
        ctx.fillStyle = '#070C17';
        ctx.fillRect(px, py, TILE_SIZE, 2);
      } else if (isLeft && !isTop && !isBottom) {
        ctx.fillRect(px + TILE_SIZE - 5, py, 3, TILE_SIZE);
        ctx.fillStyle = '#070C17';
        ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
      } else if (isRight && !isTop && !isBottom) {
        ctx.fillRect(px + 2, py, 3, TILE_SIZE);
        ctx.fillStyle = '#070C17';
        ctx.fillRect(px, py, 2, TILE_SIZE);
      }

      // Architectural brass corner pillar caps
      if (isCorner) {
        ctx.fillStyle = '#25334D';
        ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        ctx.strokeStyle = '#D6AA42';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
        ctx.fillStyle = '#D6AA42';
        ctx.fillRect(px + 19, py + 19, 10, 10);
      } else if ((gx + gy) % 3 === 0) {
        // Subtle recessed wall sconce / architectural trim accent every 3 tiles
        ctx.fillStyle = 'rgba(214, 170, 66, 0.22)';
        ctx.fillRect(px + 18, py + 18, 12, 12);
      }
      return;
    }

    // Connected 16-bit architectural partition wall connecting adjacent interior furniture tiles!
    const isInteriorWall = (nx, ny) =>
      nx > 0 && ny > 0 && nx < GRID_COLS - 1 && ny < GRID_ROWS - 1 && state.grid[ny]?.[nx] === '#';
    const connL = isInteriorWall(gx - 1, gy);
    const connR = isInteriorWall(gx + 1, gy);
    const connU = isInteriorWall(gx, gy - 1);
    const connD = isInteriorWall(gx, gy + 1);
    const hasConnection = connL || connR || connU || connD;

    if (hasConnection) {
      const wallBase =
        state.theme === 'treasury'
          ? '#261F2B'
          : state.theme === 'archive'
            ? '#1B2538'
            : '#2A1D2B';
      const wallTop =
        state.theme === 'treasury'
          ? '#3E2F3B'
          : state.theme === 'archive'
            ? '#2A3A54'
            : '#422938';
      const trimGold = 'rgba(214, 170, 66, 0.55)';

      // Draw continuous connected partition plinth linking adjacent tiles horizontally & vertically
      const padL = connL ? 0 : 4;
      const padR = connR ? 0 : 4;
      const padU = connU ? 0 : 5;
      const padD = connD ? 0 : 5;
      ctx.fillStyle = wallBase;
      ctx.fillRect(px + padL, py + padU, TILE_SIZE - padL - padR, TILE_SIZE - padU - padD);
      ctx.fillStyle = wallTop;
      ctx.fillRect(px + padL, py + padU, TILE_SIZE - padL - padR, Math.max(8, TILE_SIZE - padU - padD - 10));

      // Crisp dark architectural outline ONLY on exposed outer edges (so connected tiles fuse seamlessly!)
      ctx.fillStyle = '#070C17';
      if (!connU) ctx.fillRect(px + padL, py + padU, TILE_SIZE - padL - padR, 2);
      if (!connD) ctx.fillRect(px + padL, py + TILE_SIZE - padD - 2, TILE_SIZE - padL - padR, 2);
      if (!connL) ctx.fillRect(px + padL, py + padU, 2, TILE_SIZE - padU - padD);
      if (!connR) ctx.fillRect(px + TILE_SIZE - padR - 2, py + padU, 2, TILE_SIZE - padU - padD);

      // Subtle continuous brass rail along the top of connected partitions
      ctx.fillStyle = trimGold;
      if (!connU) ctx.fillRect(px + padL + 2, py + padU + 2, TILE_SIZE - padL - padR - 4, 2);
    }

    if (prop === 'computer_desk' || prop === 'exec_desk') {
      if (drawPropSprite(sprites.propDesk, px, py, hasConnection ? 0.96 : 1.08, -2)) {
        if (Math.floor(timeSec * 3) % 2 === 0) {
          ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
          ctx.fillRect(px + 19, py + 10, 10, 4);
        }
        return;
      }
    }

    if (prop === 'archive_shelf') {
      if (drawPropSprite(sprites.propShelf, px, py, hasConnection ? 0.98 : 1.08, -3)) return;
    }

    if (
      prop === 'cabinet' ||
      prop === 'crate' ||
      prop === 'exec_wall' ||
      prop === 'server_console' ||
      prop === 'cubicle'
    ) {
      if (drawPropSprite(sprites.propCabinet, px, py, hasConnection ? 0.94 : 1.04, -2)) return;
    }

    if (prop === 'plant') {
      if (drawPropSprite(sprites.propCabinet, px, py, 0.94, -2)) return;
    }

    // Fallback filing cabinet
    ctx.fillStyle = '#2A3954';
    ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    ctx.fillStyle = '#3C5073';
    ctx.fillRect(px + 5, py + 5, TILE_SIZE - 10, 10);
    ctx.fillStyle = '#D6AA42';
    ctx.fillRect(px + 18, py + 21, 12, 3);
    ctx.fillRect(px + 18, py + 33, 12, 3);
    ctx.strokeStyle = '#050912';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
  }

  function drawGrid(timeSec) {
    // 1. Draw the illustrated 16-bit themed office floor backdrop across the interior playfield!
    const bgKey =
      state.theme === 'archive'
        ? 'bg_archive'
        : state.theme === 'executive'
          ? 'bg_executive'
          : 'bg_treasury';
    const bgImg = sprites[bgKey];
    const hasIllustratedFloor = Boolean(bgImg && bgImg.naturalWidth > 0);
    if (hasIllustratedFloor) {
      ctx.save();
      ctx.drawImage(
        bgImg,
        TILE_SIZE,
        TILE_SIZE,
        CANVAS_W - TILE_SIZE * 2,
        CANVAS_H - TILE_SIZE * 2
      );
      // Subtle dark scrim so vision cones, characters, and interactive tiles stay crystal-clear
      ctx.fillStyle = 'rgba(8, 14, 28, 0.24)';
      ctx.fillRect(TILE_SIZE, TILE_SIZE, CANVAS_W - TILE_SIZE * 2, CANVAS_H - TILE_SIZE * 2);
      ctx.restore();
    }

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const tile = state.grid[y][x];
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        if (!hasIllustratedFloor) {
          drawThemedFloor(x, y, px, py);
        }

        if (tile === '#') {
          const prop = state.propMap[y]?.[x] || 'cubicle';
          // Soft ambient drop shadow beneath interior office furniture so it sits grounded on the floor!
          if (prop !== 'outer') {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
            ctx.beginPath();
            ctx.ellipse(px + TILE_SIZE / 2, py + TILE_SIZE - 6, TILE_SIZE * 0.44, 7, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          drawFurnitureWall(px, py, prop, timeSec, x, y);
        } else if (tile === 'S') {
          ctx.fillStyle = 'rgba(40, 123, 103, 0.22)';
          ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.fillStyle = '#34D399';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('START', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
        } else if (tile === 'D') {
          const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5);
          // Pulsing gold & emerald extraction beacon under the 16-bit MACC Drop-Box
          ctx.fillStyle = `rgba(214, 170, 66, ${0.18 + pulse * 0.22})`;
          ctx.beginPath();
          ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 23 + pulse * 2, 0, Math.PI * 2);
          ctx.fill();
          if (!drawPropSprite(sprites.propDropbox, px, py, 1.08, -2)) {
            ctx.fillStyle = '#D6AA42';
            ctx.fillRect(px + 8, py + 8, TILE_SIZE - 16, TILE_SIZE - 16);
          }
          // Crisp floating MACC tag
          ctx.fillStyle = 'rgba(10, 18, 34, 0.85)';
          ctx.fillRect(px + 9, py + TILE_SIZE - 12, TILE_SIZE - 18, 10);
          ctx.fillStyle = '#FCD34D';
          ctx.font = 'bold 7px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('MACC', px + TILE_SIZE / 2, py + TILE_SIZE - 7);
        } else if (tile === 'K' && !state.hasKeycard) {
          // Detailed 16-bit Metallic Golden AMAR Security Keycard with shimmer & lanyard clip
          const bob = Math.sin(timeSec * 4.5) * 3;
          const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5);
          ctx.save();
          // Golden beacon halo
          ctx.fillStyle = `rgba(251, 191, 36, ${0.18 + pulse * 0.18})`;
          ctx.beginPath();
          ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.4 + pulse * 0.4})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const kx = px + 9;
          const ky = py + 14 + bob;
          // Lanyard top slot clip
          ctx.fillStyle = '#334155';
          ctx.fillRect(kx + 11, ky - 4, 8, 5);
          ctx.strokeStyle = '#050912';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(kx + 11, ky - 4, 8, 5);

          // Metallic gold card body with 3D bevel
          const grad = ctx.createLinearGradient(kx, ky, kx + 30, ky + 20);
          grad.addColorStop(0, '#FDE047');
          grad.addColorStop(0.5, '#D6AA42');
          grad.addColorStop(1, '#92400E');
          ctx.fillStyle = grad;
          ctx.fillRect(kx, ky, 30, 20);
          ctx.strokeStyle = '#050912';
          ctx.lineWidth = 2;
          ctx.strokeRect(kx, ky, 30, 20);

          // Inner navy clearance stripe & gold microchip
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(kx + 2, ky + 3, 26, 4);
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(kx + 4, ky + 10, 8, 6);
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 1;
          ctx.strokeRect(kx + 4, ky + 10, 8, 6);
          // Micro-lines on right
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(kx + 15, ky + 10, 11, 2);
          ctx.fillRect(kx + 15, ky + 14, 8, 2);
          // Animated specular shine glint
          const glintX = kx + 3 + ((timeSec * 28) % 24);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.fillRect(glintX, ky + 2, 3, 16);
          ctx.restore();
        } else if (tile === 'L') {
          if (state.hasKeycard) {
            // Retracted Armored Vault Doorway (OPEN) with glowing emerald clearance chevrons
            ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
            ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            // Left & right retracted armored blast door jambs
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(px + 1, py + 2, 8, TILE_SIZE - 4);
            ctx.fillRect(px + TILE_SIZE - 9, py + 2, 8, TILE_SIZE - 4);
            ctx.strokeStyle = '#050912';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 1, py + 2, 8, TILE_SIZE - 4);
            ctx.strokeRect(px + TILE_SIZE - 9, py + 2, 8, TILE_SIZE - 4);
            // Glowing emerald unlocked LEDs
            ctx.fillStyle = '#34D399';
            ctx.fillRect(px + 3, py + 6, 4, 4);
            ctx.fillRect(px + TILE_SIZE - 7, py + 6, 4, 4);
            // Subtle floor threshold chevron
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px + 18, py + 26);
            ctx.lineTo(px + 24, py + 20);
            ctx.lineTo(px + 30, py + 26);
            ctx.stroke();
          } else {
            // Heavy 16-bit Armored Steel Security Vault Door (LOCKED) with brass bolts & red keypad
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
            // Dual armored blast panels
            ctx.fillStyle = '#334155';
            ctx.fillRect(px + 4, py + 4, 18, TILE_SIZE - 8);
            ctx.fillRect(px + 26, py + 4, 18, TILE_SIZE - 8);
            // Center steel seal & heavy rivets
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(px + 22, py + 3, 4, TILE_SIZE - 6);
            ctx.fillStyle = '#D6AA42';
            ctx.fillRect(px + 6, py + 6, 3, 3);
            ctx.fillRect(px + 39, py + 6, 3, 3);
            ctx.fillRect(px + 6, py + 39, 3, 3);
            ctx.fillRect(px + 39, py + 39, 3, 3);
            // Outer brass security frame
            ctx.strokeStyle = '#D6AA42';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            // Glowing crimson security lock core / keypad
            const lockPulse = 0.65 + 0.35 * Math.sin(timeSec * 6);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(px + 14, py + 15, 20, 18);
            ctx.strokeStyle = '#F43F5E';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 14, py + 15, 20, 18);
            // Pixel padlock icon inside
            ctx.strokeStyle = `rgba(251, 113, 133, ${lockPulse})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px + 24, py + 21, 3.5, Math.PI, 0);
            ctx.stroke();
            ctx.fillStyle = `rgba(244, 63, 94, ${lockPulse})`;
            ctx.fillRect(px + 19, py + 22, 10, 8);
          }
        } else if (tile === 'P') {
          const pr = state.printers.find((item) => item.x === x && item.y === y);
          const active = pr && pr.timer > 0;
          // Ground shadow + active sonar ring when jammed
          ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
          ctx.beginPath();
          ctx.ellipse(px + TILE_SIZE / 2, py + TILE_SIZE - 6, TILE_SIZE * 0.4, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          if (active) {
            const ringR = 14 + ((timeSec * 24) % 16);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, ringR, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (!drawPropSprite(sprites.propPrinter, px, py, 1.06, -2)) {
            ctx.fillStyle = active ? '#0284C7' : '#475569';
            ctx.fillRect(px + 7, py + 12, TILE_SIZE - 14, TILE_SIZE - 20);
          }
          if (active) {
            const wave = Math.sin(timeSec * 14) * 3;
            ctx.fillStyle = '#38BDF8';
            ctx.font = 'bold 14px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('♪', px + TILE_SIZE / 2, py + 6 + wave);
          }
        } else if (tile === 'B') {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(px + 2, py + 2, 8, TILE_SIZE - 4);
          ctx.fillRect(px + TILE_SIZE - 10, py + 2, 8, TILE_SIZE - 4);
          if (state.laserActive) {
            ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
            ctx.fillRect(px + 10, py + 12, TILE_SIZE - 20, TILE_SIZE - 24);
            ctx.fillStyle = '#FB7185';
            ctx.fillRect(px + 10, py + 18, TILE_SIZE - 20, 4);
            ctx.fillRect(px + 10, py + 27, TILE_SIZE - 20, 4);
          } else {
            ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
            ctx.fillRect(px + 10, py + 22, TILE_SIZE - 20, 4);
          }
        }
      }
    }
  }

  function drawVisionCone(originTileX, originTileY, angle, fovDeg, rangeTiles, isAlert) {
    const ox = (originTileX + 0.5) * TILE_SIZE;
    const oy = (originTileY + 0.5) * TILE_SIZE;
    const halfFov = degToRad(fovDeg * 0.5);
    const maxDist = rangeTiles * TILE_SIZE;
    const rays = 28;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    for (let i = 0; i <= rays; i++) {
      const a = angle - halfFov + (i / rays) * (halfFov * 2);
      const hit = castRay(ox, oy, a, maxDist);
      ctx.lineTo(hit.x, hit.y);
    }
    ctx.closePath();
    ctx.fillStyle = isAlert
      ? hatchPatternAlert || 'rgba(244, 63, 94, 0.5)'
      : hatchPatternSafe || 'rgba(214, 69, 76, 0.28)';
    ctx.fill();
    ctx.strokeStyle = isAlert ? 'rgba(254, 205, 211, 0.92)' : 'rgba(244, 63, 94, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawHighDetailChar(
    img,
    cx,
    cy,
    facingLeft,
    animPhase,
    isMoving,
    drawH = 54,
    isAlert = false,
    isPaddedStride = false
  ) {
    if (!img || !img.naturalWidth) return;
    const effectiveH = isPaddedStride ? Math.round(drawH * 1.24) : drawH;
    const footPadOffset = isPaddedStride ? Math.round(effectiveH * 0.1) : 0;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const drawW = Math.round(effectiveH * aspect);

    // Expressive action stride physics: step hop + alternating lean rock + squash/stretch!
    const hop = isMoving ? Math.abs(Math.sin(animPhase * 1.8)) * 5.0 : 0;
    const strideRock = isMoving ? Math.sin(animPhase * 1.8) * 0.08 : 0;
    const alertShake = isAlert ? Math.sin(animPhase * 14) * 0.08 : 0;
    const sx = isMoving ? 1 + Math.cos(animPhase * 3.6) * 0.035 : 1;
    const sy = isMoving ? 1 - Math.cos(animPhase * 3.6) * 0.03 : 1 + Math.sin(animPhase * 0.6) * 0.015;
    const shadowScale = Math.max(0.75, 1 - hop * 0.03);

    // Ground contact shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16, Math.max(13, drawH * 0.34 * shadowScale), 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy + 16 + footPadOffset - hop));
    ctx.rotate(strideRock + alertShake);
    ctx.scale((facingLeft ? -1 : 1) * sx, sy);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, -Math.round(drawW / 2), -effectiveH, drawW, effectiveH);
    ctx.restore();
  }

  function drawBadge(cx, cy, symbol, bgColor) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#050912';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, cx, cy + 1);
    ctx.restore();
  }

  function drawEntities() {
    for (const c of state.cameras) {
      drawVisionCone(c.x, c.y, c.angle, c.fovDeg, c.visionRange, c.alertActive);
    }
    for (const g of state.guards) {
      drawVisionCone(g.x, g.y, g.angle, g.fovDeg, g.visionRange, g.alertActive);
    }

    if (state.pathQueue.length > 0) {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
      for (const node of state.pathQueue) {
        ctx.beginPath();
        ctx.arc((node.x + 0.5) * TILE_SIZE, (node.y + 0.5) * TILE_SIZE, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const c of state.cameras) {
      const cx = (c.x + 0.5) * TILE_SIZE;
      const cy = (c.y + 0.5) * TILE_SIZE;
      ctx.save();
      ctx.translate(cx, cy);
      // Circular wall-mount pivot base
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.rotate(c.angle);
      // Articulated steel camera housing with angled weather hood
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-10, -8, 22, 16);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-8, -6, 16, 5);
      // Cooling vents
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-6, 1, 8, 2);
      ctx.fillRect(-6, 4, 8, 2);
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -8, 22, 16);

      // Extended camera lens barrel + glass optic highlight
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(11, -5, 6, 10);
      ctx.fillStyle = c.alertActive ? '#F43F5E' : '#38BDF8';
      ctx.fillRect(14, -3, 3, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(15, -2, 1.5, 2);

      // Blinking REC LED on top of housing
      const recBlink = Math.floor(performance.now() / 300) % 2 === 0;
      ctx.fillStyle = c.alertActive ? '#FB7185' : recBlink ? '#EF4444' : '#7F1D1D';
      ctx.beginPath();
      ctx.arc(-4, -3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (c.alertActive) drawBadge(cx, cy - 22, '!', '#E11D48');
      else if (c.suspiciousTimer > 0) drawBadge(cx, cy - 22, '?', '#D97706');
    }

    // Draw guards & player sorted by Y for proper top-down depth sorting!
    const drawList = [
      ...state.guards.map((g) => ({ type: 'guard', y: g.y, data: g })),
      { type: 'player', y: state.player.y, data: state.player },
    ].sort((a, b) => a.y - b.y);

    // Footstep dust puffs beneath moving characters
    for (const dp of state.dustParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, dp.life / dp.maxLife);
      ctx.fillStyle = dp.color;
      ctx.beginPath();
      ctx.arc(dp.x, dp.y, dp.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const item of drawList) {
      if (item.type === 'guard') {
        const g = item.data;
        const gx = (g.x + 0.5) * TILE_SIZE;
        const gy = (g.y + 0.5) * TILE_SIZE;
        const stepToggle = Math.floor(g.animPhase) % 2 === 0;
        const img =
          g.spriteKey === 'boss'
            ? (stepToggle ? sprites.boss1 : sprites.boss2)
            : (stepToggle ? sprites.treasurer1 : sprites.treasurer2);
        const facingLeft = Math.cos(g.angle) < -0.15;
        drawHighDetailChar(
          img,
          gx,
          gy,
          facingLeft,
          g.animPhase,
          true,
          g.spriteKey === 'boss' ? 60 : 56,
          g.alertActive,
          true
        );
        if (g.alertActive) drawBadge(gx, gy - 44, '!', '#E11D48');
        else if (g.suspiciousTimer > 0) drawBadge(gx, gy - 44, '?', '#D97706');
      } else {
        const p = item.data;
        const px = (p.x + 0.5) * TILE_SIZE;
        const py = (p.y + 0.5) * TILE_SIZE;
        if (state.disguiseTimer > 0) {
          const ratio = state.disguiseTimer / DISGUISE_DURATION_SEC;
          ctx.save();
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, py + 2, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();
          ctx.restore();
          if (sprites.disguise) {
            ctx.imageSmoothingEnabled = true;
            const dAspect = sprites.disguise.naturalWidth / Math.max(1, sprites.disguise.naturalHeight);
            const dh = 42;
            const dw = Math.round(dh * dAspect);
            ctx.drawImage(sprites.disguise, Math.round(px - dw / 2), Math.round(py - dh / 2 + 2), dw, dh);
          }
        } else {
          const stepToggle = Math.floor(p.animPhase) % 2 === 0;
          const walkImg = stepToggle ? sprites.playerWalk1 : sprites.playerWalk2;
          const useWalk = p.moving && Boolean(walkImg);
          const img = useWalk ? walkImg : sprites.playerIdle;
          drawHighDetailChar(img, px, py, p.dirRow === 2, p.animPhase, p.moving, 54, false, useWalk);
        }

        if (state.alertTimer > 0) {
          const pct = Math.min(1, state.alertTimer / ALERT_GRACE_SEC);
          ctx.save();
          ctx.strokeStyle = '#FB7185';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(px, py, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    for (const ft of state.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#050912';
      ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    if (state.damageFlash > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${state.damageFlash * 0.9})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  function renderMinimap() {
    if (!minimapCanvas) return;
    const mctx = minimapCanvas.getContext('2d');
    if (!mctx) return;
    const cell = 8;
    const mw = GRID_COLS * cell;
    const mh = GRID_ROWS * cell;
    if (minimapCanvas.width !== mw || minimapCanvas.height !== mh) {
      minimapCanvas.width = mw;
      minimapCanvas.height = mh;
    }
    mctx.fillStyle = '#070E1C';
    mctx.fillRect(0, 0, mw, mh);

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const ch = state.grid[y]?.[x];
        if (ch === '#') mctx.fillStyle = '#334155';
        else if (ch === 'D') mctx.fillStyle = '#D6AA42';
        else if (ch === 'K' && !state.hasKeycard) mctx.fillStyle = '#FBBF24';
        else if (ch === 'L' && !state.hasKeycard) mctx.fillStyle = '#A9363B';
        else if (ch === 'P') mctx.fillStyle = '#38BDF8';
        else continue;
        mctx.fillRect(x * cell, y * cell, cell - 1, cell - 1);
      }
    }

    // Guards on radar (red dots)
    mctx.fillStyle = '#F43F5E';
    for (const g of state.guards) {
      mctx.fillRect(Math.round(g.x * cell) + 1, Math.round(g.y * cell) + 1, 5, 5);
    }
    // Agent Maya on radar (bright emerald dot)
    mctx.fillStyle = '#34D399';
    mctx.fillRect(Math.round(state.player.x * cell) + 1, Math.round(state.player.y * cell) + 1, 6, 6);
  }

  function render(timeSec) {
    resizeCanvas();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawGrid(timeSec);
    drawEntities();
    renderMinimap();
  }

  function loop(ts) {
    if (destroyed) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;

    update(dt);
    render(ts / 1000);
    rafId = window.requestAnimationFrame(loop);
  }

  loadLevel(0, 'idle');
  rafId = window.requestAnimationFrame(loop);

  return {
    startNewGame,
    nextLevel,
    setDirectionKey,
    setHeldDir,
    activateDisguise,
    interactNearbyPrinter,
    handleCanvasTap,
    attachMinimap(el) {
      minimapCanvas = el;
    },
    destroy() {
      destroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    },
  };
}
