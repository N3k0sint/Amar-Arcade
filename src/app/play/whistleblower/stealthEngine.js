import {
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
const PLAYER_MOVE_SPEED = 5.4; // tiles/sec

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createWhistleblowerEngine(canvas, callbacks = {}) {
  const ctx = canvas.getContext('2d');

  // Preload GBA top-down character & disguise sprites
  const sprites = {};
  if (typeof window !== 'undefined') {
    const urls = {
      player: '/assets/sprites/whistleblower/agent-whistleblower.png',
      disguise: '/assets/sprites/whistleblower/file-stack.png',
      treasurer: '/assets/sprites/whistleblower/treasurer-patrol.png',
      vendor: '/assets/sprites/whistleblower/vendor-patrol.png',
      boss: '/assets/sprites/whistleblower/penthouse-boss.png',
    };
    Object.entries(urls).forEach(([key, src]) => {
      const img = new window.Image();
      img.onload = () => {
        sprites[key] = img;
      };
      img.src = src;
    });
  }

  let rafId = null;
  let lastTs = 0;
  let destroyed = false;

  const state = {
    status: 'idle', // 'idle' | 'playing' | 'level_clear' | 'gameover'
    levelIndex: 0,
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
    spawn: { x: 1, y: 7 },
    player: {
      x: 1,
      y: 7,
      targetX: 1,
      targetY: 7,
      moving: false,
      facing: 'right',
      bobPhase: 0,
    },
    pathQueue: [],
    heldDir: null,
    guards: [],
    cameras: [],
    printers: [], // { x, y, timer }
    floatingTexts: [],
    levelClearSummary: null,
  };

  let lastHudKey = '';

  function syncHud(force = false) {
    const levelDef = WHISTLEBLOWER_LEVELS[state.levelIndex] || WHISTLEBLOWER_LEVELS[0];
    const secLeft = Math.ceil(Math.max(0, state.timeLeft));
    const key = [
      state.status,
      state.levelIndex,
      secLeft,
      state.hearts,
      state.totalScore,
      state.hasKeycard,
      state.disguiseCharges,
      state.disguiseTimer > 0,
      state.alertTimer > 0,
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
        timeLeft: secLeft,
        hearts: state.hearts,
        score: state.totalScore,
        hasKeycard: state.hasKeycard,
        disguiseCharges: state.disguiseCharges,
        disguiseActive: state.disguiseTimer > 0,
        disguiseTimeLeft: Number(state.disguiseTimer.toFixed(1)),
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

  function isWalkable(tx, ty, isGuard = false) {
    const tile = getTile(tx, ty);
    if (tile === '#') return false;
    if (tile === 'L' && !state.hasKeycard) return false;
    if (!isGuard && tile === 'B' && state.laserActive) return false;
    return true;
  }

  function loadLevel(idx, nextStatus = 'playing') {
    const def = WHISTLEBLOWER_LEVELS[idx];
    if (!def) return;

    state.levelIndex = idx;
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
    state.heldDir = null;
    state.floatingTexts = [];
    state.levelClearSummary = null;

    state.grid = def.grid.map((row) => row.split(''));
    state.printers = [];
    state.spawn = { x: 1, y: 7 };

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const ch = state.grid[y][x];
        if (ch === 'S') {
          state.spawn = { x, y };
        } else if (ch === 'P') {
          state.printers.push({ x, y, timer: 0 });
        }
      }
    }

    state.player = {
      x: state.spawn.x,
      y: state.spawn.y,
      targetX: state.spawn.x,
      targetY: state.spawn.y,
      moving: false,
      facing: 'right',
      bobPhase: 0,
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
        bobPhase: Math.random() * Math.PI * 2,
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

  // BFS shortest path so mobile/mouse Tap-on-Tile walks smoothly around cubicle corners
  function computePath(startX, startY, goalX, goalY) {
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
        if (visited.has(nk)) continue;
        if (!isWalkable(nx, ny, false)) continue;
        visited.add(nk);
        parent.set(nk, `${cur.x},${cur.y}`);
        queue.push({ x: nx, y: ny });
      }
    }
    return [];
  }

  function tryStepDir(dir) {
    if (state.status !== 'playing') return;
    if (state.player.moving) return;
    const delta =
      dir === 'up'
        ? [0, -1]
        : dir === 'down'
          ? [0, 1]
          : dir === 'left'
            ? [-1, 0]
            : [1, 0];
    state.player.facing = dir;
    const nx = Math.round(state.player.x) + delta[0];
    const ny = Math.round(state.player.y) + delta[1];
    if (isWalkable(nx, ny, false)) {
      state.player.targetX = nx;
      state.player.targetY = ny;
      state.player.moving = true;
    }
  }

  function setHeldDir(dir) {
    state.heldDir = dir;
    if (dir) {
      state.pathQueue = [];
      tryStepDir(dir);
    }
  }

  function activateDisguise() {
    if (state.status !== 'playing') return;
    if (state.disguiseCharges <= 0 || state.disguiseTimer > 0) return;
    state.disguiseCharges -= 1;
    state.disguiseTimer = DISGUISE_DURATION_SEC;
    state.pathQueue = [];
    // Popping disguise during grace window escapes detection!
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

    // Lure the nearest patrolling guard away for 3 seconds!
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
  }

  function interactNearbyPrinter() {
    if (state.status !== 'playing') return;
    const px = state.player.x;
    const py = state.player.y;
    for (const pr of state.printers) {
      if (Math.hypot(pr.x - px, pr.y - py) <= 2.4) {
        triggerPrinter(pr);
        return;
      }
    }
  }

  function handleCanvasTap(clientX, clientY) {
    if (state.status !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    const ly = ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    const tx = Math.floor(lx / TILE_SIZE);
    const ty = Math.floor(ly / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= GRID_COLS || ty >= GRID_ROWS) return;

    // Tapping a Printer tile directly jams & beeps it to lure the nearest boss!
    const tappedPrinter = state.printers.find((p) => p.x === tx && p.y === ty);
    if (tappedPrinter) {
      triggerPrinter(tappedPrinter);
      return;
    }

    if (!isWalkable(tx, ty, false)) return;
    const sx = Math.round(state.player.targetX);
    const sy = Math.round(state.player.targetY);
    const path = computePath(sx, sy, tx, ty);
    if (path.length > 0) {
      state.pathQueue = path;
      state.heldDir = null;
    }
  }

  // Wall-clipped raycast for BOTH vision cone rendering AND exact line-of-sight detection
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
    if (dist < TILE_SIZE * 0.48) return true;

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
    state.damageFlash = 0.4;
    state.pathQueue = [];
    state.heldDir = null;
    state.guards.forEach((g) => {
      g.alertActive = false;
      g.suspiciousTimer = 0.9;
    });
    state.cameras.forEach((c) => {
      c.alertActive = false;
    });
    callbacks.onCaught?.();

    if (state.hearts <= 0) {
      finishGame('hearts');
      return;
    }

    // Respawn player safely at level spawn point
    state.player.x = state.spawn.x;
    state.player.y = state.spawn.y;
    state.player.targetX = state.spawn.x;
    state.player.targetY = state.spawn.y;
    state.player.moving = false;
    addFloatingText('SPOTTED! -1 HEART', state.spawn.x, state.spawn.y, '#FB7185');
    syncHud(true);
  }

  function handleReachTile(tx, ty) {
    const tile = getTile(tx, ty);
    if (tile === 'K' && !state.hasKeycard) {
      state.hasKeycard = true;
      state.grid[ty][tx] = '.';
      callbacks.onKeycard?.();
      addFloatingText('KEYCARD UNLOCKED!', tx, ty, '#D6AA42');
      syncHud(true);
    } else if (tile === 'P') {
      const pr = state.printers.find((p) => p.x === tx && p.y === ty);
      if (pr && pr.timer <= 0) triggerPrinter(pr);
    } else if (tile === 'D') {
      const timeBonus = Math.ceil(Math.max(0, state.timeLeft)) * 10;
      const ghostBonus = state.levelAlarms === 0 ? 200 : 0;
      const levelScore = 300 + timeBonus + ghostBonus;
      state.totalScore += levelScore;
      state.levelsCleared += 1;
      state.pathQueue = [];
      state.heldDir = null;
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

    if (state.status !== 'playing') return;

    // Countdown timer (45s per level)
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      callbacks.onCaught?.();
      finishGame('time');
      return;
    }

    // Disguise timer
    if (state.disguiseTimer > 0) {
      state.disguiseTimer = Math.max(0, state.disguiseTimer - dt);
    }

    // Laser barrier cycle (Level 3: ON 2.2s, OFF 2.0s)
    state.laserPhase = (state.laserPhase + dt) % 4.2;
    state.laserActive = state.laserPhase < 2.2;
    // Check if player got caught on an activating laser tile
    if (
      state.laserActive &&
      getTile(Math.round(state.player.x), Math.round(state.player.y)) === 'B'
    ) {
      handlePlayerCaught();
      return;
    }

    // Printers countdown
    for (const pr of state.printers) {
      if (pr.timer > 0) pr.timer = Math.max(0, pr.timer - dt);
    }

    // Smooth player tile interpolation
    const p = state.player;
    if (p.moving) {
      p.bobPhase += dt * 14;
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = PLAYER_MOVE_SPEED * dt;
      if (dist <= step) {
        p.x = p.targetX;
        p.y = p.targetY;
        p.moving = false;
        handleReachTile(p.x, p.y);
        if (state.status !== 'playing') return;
      } else {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      }
    }

    if (!p.moving) {
      if (state.heldDir) {
        tryStepDir(state.heldDir);
      } else if (state.pathQueue.length > 0) {
        const nextTile = state.pathQueue.shift();
        if (isWalkable(nextTile.x, nextTile.y, false)) {
          const dx = nextTile.x - Math.round(p.x);
          const dy = nextTile.y - Math.round(p.y);
          if (dx > 0) p.facing = 'right';
          else if (dx < 0) p.facing = 'left';
          else if (dy > 0) p.facing = 'down';
          else if (dy < 0) p.facing = 'up';
          p.targetX = nextTile.x;
          p.targetY = nextTile.y;
          p.moving = true;
        } else {
          state.pathQueue = [];
        }
      }
    }

    // Update patrolling guards (including Printer Lure distraction!)
    let spottedBy = null;

    for (const g of state.guards) {
      g.bobPhase += dt * 8;
      if (g.suspiciousTimer > 0) g.suspiciousTimer = Math.max(0, g.suspiciousTimer - dt);

      let goal = g.waypoints[g.wpIndex];
      if (g.lureTimer > 0 && g.lureTarget) {
        g.lureTimer = Math.max(0, g.lureTimer - dt);
        goal = g.lureTarget;
        if (g.lureTimer === 0) g.lureTarget = null;
      }

      const dx = goal.x - g.x;
      const dy = goal.y - g.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.08) {
        const moveStep = Math.min(dist, g.speed * dt);
        const nx = g.x + (dx / dist) * moveStep;
        const ny = g.y + (dy / dist) * moveStep;
        if (isWalkable(Math.round(nx), Math.round(ny), true)) {
          g.x = nx;
          g.y = ny;
        }
        const desiredAngle = Math.atan2(dy, dx);
        g.angle += normalizeAngle(desiredAngle - g.angle) * Math.min(1, dt * 10);
      } else if (!g.lureTarget) {
        g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
      }

      const sees = canSeePlayer(g.x, g.y, g.angle, g.fovDeg, g.visionRange);
      g.alertActive = sees;
      if (sees && !spottedBy) spottedBy = g.id;
    }

    // Update CCTV cameras
    for (const c of state.cameras) {
      if (c.suspiciousTimer > 0) c.suspiciousTimer = Math.max(0, c.suspiciousTimer - dt);
      c.phase += dt * c.sweepSpeed;
      if (c.full360) {
        c.angle = normalizeAngle(c.phase);
      } else {
        c.angle = degToRad(c.baseAngleDeg + Math.sin(c.phase) * c.sweepDeg);
      }

      const sees = canSeePlayer(c.x, c.y, c.angle, c.fovDeg, c.visionRange);
      c.alertActive = sees;
      if (sees && !spottedBy) spottedBy = c.id;
    }

    // 0.4s "!" Alert Grace Window (step back into cover -> guard goes "?" Suspicious instead of losing a heart!)
    if (spottedBy) {
      if (state.alertTimer === 0) {
        callbacks.onAlert?.();
      }
      state.alertSpotterId = spottedBy;
      state.alertTimer += dt;
      if (state.alertTimer >= ALERT_GRACE_SEC) {
        handlePlayerCaught();
        return;
      }
    } else if (state.alertTimer > 0) {
      // Escaped in time during the 0.4s grace window!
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
    ctx.fillStyle = isAlert ? 'rgba(244, 63, 94, 0.52)' : 'rgba(214, 69, 76, 0.28)';
    ctx.fill();
    ctx.strokeStyle = isAlert ? 'rgba(254, 205, 211, 0.9)' : 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawGrid(timeSec) {
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const tile = state.grid[y][x];
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // Base GBA checkered dark navy office floor
        ctx.fillStyle = (x + y) % 2 === 0 ? '#111D35' : '#0E182D';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(214, 170, 66, 0.06)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

        if (tile === '#') {
          // 32-bit GBA beveled cubicle / vault wall
          ctx.fillStyle = '#1E2D4A';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#32486E';
          ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, 10);
          ctx.fillStyle = '#0B1324';
          ctx.fillRect(px + 2, py + TILE_SIZE - 7, TILE_SIZE - 4, 5);
          ctx.strokeStyle = '#050912';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          // Subtle gold trim dot
          ctx.fillStyle = 'rgba(214, 170, 66, 0.35)';
          ctx.fillRect(px + 6, py + 16, TILE_SIZE - 12, 2);
        } else if (tile === 'S') {
          ctx.fillStyle = 'rgba(40, 123, 103, 0.2)';
          ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.fillStyle = '#34D399';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('START', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
        } else if (tile === 'D') {
          // Golden MACC Drop-Box (Goal)
          const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5);
          ctx.fillStyle = `rgba(214, 170, 66, ${0.18 + pulse * 0.16})`;
          ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          ctx.fillStyle = '#D6AA42';
          ctx.fillRect(px + 8, py + 8, TILE_SIZE - 16, TILE_SIZE - 16);
          ctx.strokeStyle = '#050912';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(px + 8, py + 8, TILE_SIZE - 16, TILE_SIZE - 16);
          ctx.fillStyle = '#101B31';
          ctx.fillRect(px + 13, py + 14, TILE_SIZE - 26, 5);
          ctx.fillStyle = '#101B31';
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('MACC', px + TILE_SIZE / 2, py + 31);
        } else if (tile === 'K' && !state.hasKeycard) {
          // Glowing Golden Keycard
          const bob = Math.sin(timeSec * 5) * 3;
          ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.beginPath();
          ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FBBF24';
          ctx.fillRect(px + 11, py + 15 + bob, 26, 17);
          ctx.strokeStyle = '#050912';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 11, py + 15 + bob, 26, 17);
          ctx.fillStyle = '#101B31';
          ctx.fillRect(px + 14, py + 19 + bob, 8, 6);
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(px + 24, py + 20 + bob, 9, 3);
        } else if (tile === 'L') {
          if (state.hasKeycard) {
            ctx.fillStyle = 'rgba(40, 123, 103, 0.26)';
            ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.strokeStyle = '#34D399';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          } else {
            ctx.fillStyle = '#7F1D1D';
            ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.strokeStyle = '#D6AA42';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
            ctx.fillStyle = '#FEF3C7';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('LOCK', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
          }
        } else if (tile === 'P') {
          // Interactive Office Printer
          const pr = state.printers.find((item) => item.x === x && item.y === y);
          const active = pr && pr.timer > 0;
          ctx.fillStyle = active ? '#0284C7' : '#475569';
          ctx.fillRect(px + 7, py + 12, TILE_SIZE - 14, TILE_SIZE - 20);
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(px + 12, py + 7, TILE_SIZE - 24, 7);
          ctx.strokeStyle = '#050912';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 7, py + 12, TILE_SIZE - 14, TILE_SIZE - 20);
          ctx.fillStyle = active ? '#38BDF8' : '#34D399';
          ctx.fillRect(px + 11, py + 17, 6, 4);
          if (active) {
            const wave = Math.sin(timeSec * 14) * 3;
            ctx.fillStyle = '#38BDF8';
            ctx.font = 'bold 13px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('♪', px + TILE_SIZE / 2, py + 6 + wave);
          }
        } else if (tile === 'B') {
          // Timed Laser Barrier (Level 3)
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

  function drawEntities(timeSec) {
    // 1. Vision cones first (under characters)
    for (const c of state.cameras) {
      drawVisionCone(c.x, c.y, c.angle, c.fovDeg, c.visionRange, c.alertActive);
    }
    for (const g of state.guards) {
      drawVisionCone(g.x, g.y, g.angle, g.fovDeg, g.visionRange, g.alertActive);
    }

    // 2. Tap path preview dots
    if (state.pathQueue.length > 0) {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
      for (const node of state.pathQueue) {
        ctx.beginPath();
        ctx.arc(
          (node.x + 0.5) * TILE_SIZE,
          (node.y + 0.5) * TILE_SIZE,
          4,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    // 3. CCTV Cameras
    for (const c of state.cameras) {
      const cx = (c.x + 0.5) * TILE_SIZE;
      const cy = (c.y + 0.5) * TILE_SIZE;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(c.angle);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-10, -8, 22, 16);
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -8, 22, 16);
      ctx.fillStyle = c.alertActive ? '#F43F5E' : '#D6AA42';
      ctx.fillRect(8, -4, 6, 8);
      ctx.restore();
      if (c.alertActive) drawBadge(cx, cy - 22, '!', '#E11D48');
      else if (c.suspiciousTimer > 0) drawBadge(cx, cy - 22, '?', '#D97706');
    }

    // 4. Patrolling Guards
    for (const g of state.guards) {
      const gx = (g.x + 0.5) * TILE_SIZE;
      const gy = (g.y + 0.5) * TILE_SIZE;
      const bob = Math.abs(Math.sin(g.bobPhase)) * 2.5;
      const s = sprites[g.spriteKey];
      if (s) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(s, gx - 21, gy - 23 - bob, 42, 42);
      } else {
        ctx.fillStyle = '#A9363B';
        ctx.fillRect(gx - 14, gy - 14 - bob, 28, 28);
      }

      if (g.alertActive) {
        drawBadge(gx, gy - 28, '!', '#E11D48');
      } else if (g.suspiciousTimer > 0) {
        drawBadge(gx, gy - 28, '?', '#D97706');
      }
    }

    // 5. Player (Agent Maya OR Tall File Stack Disguise!)
    const p = state.player;
    const px = (p.x + 0.5) * TILE_SIZE;
    const py = (p.y + 0.5) * TILE_SIZE;
    const pbob = p.moving ? Math.abs(Math.sin(p.bobPhase)) * 3 : 0;

    if (state.disguiseTimer > 0) {
      // Glowing emerald disguise progress ring
      const ratio = state.disguiseTimer / DISGUISE_DURATION_SEC;
      ctx.save();
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.restore();

      if (sprites.disguise) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sprites.disguise, px - 20, py - 22, 40, 40);
      }
    } else if (sprites.player) {
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.translate(px, py - pbob);
      if (p.facing === 'left') ctx.scale(-1, 1);
      ctx.drawImage(sprites.player, -21, -23, 42, 42);
      ctx.restore();
    } else {
      ctx.fillStyle = '#34D399';
      ctx.fillRect(px - 14, py - 14 - pbob, 28, 28);
    }

    // Grace-window tension ring around player when spotted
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

    // 6. Floating texts & damage flash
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

  function render(timeSec) {
    resizeCanvas();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawGrid(timeSec);
    drawEntities(timeSec);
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
    setHeldDir,
    activateDisguise,
    interactNearbyPrinter,
    handleCanvasTap,
    destroy() {
      destroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    },
  };
}
