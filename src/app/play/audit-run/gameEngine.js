export const CANVAS_HEIGHT = 360;
export const GROUND_Y = 296;

const MIN_VIEW_WIDTH = 460;
const MAX_VIEW_WIDTH = 960;

const BASE_SPEED = 360;
const SPEED_STEP = 45;
const MAX_SPEED = 780;
const SPEED_RAMP_INTERVAL = 10; // seconds

const JUMP_VELOCITY = -690;
const GRAVITY = 1950;
const FAST_FALL_GRAVITY = 3800;

const PLAYER_STAND_W = 40;
const PLAYER_STAND_H = 58;
const PLAYER_DUCK_W = 52;
const PLAYER_DUCK_H = 30;

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function createSkyline(count, minW, maxW, minH, maxH, gapMin, gapMax) {
  const buildings = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const w = Math.floor(randRange(minW, maxW));
    const h = Math.floor(randRange(minH, maxH));
    const hasTower = i % 5 === 2;
    const hasAmarSign = i % 7 === 4;
    const seed = Math.floor(Math.random() * 1000);
    buildings.push({ x: cursor, w, h, hasTower, hasAmarSign, seed });
    cursor += w + Math.floor(randRange(gapMin, gapMax));
  }
  return { buildings, totalWidth: cursor };
}

function createStars(count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * MAX_VIEW_WIDTH,
      y: randRange(16, 140),
      size: Math.random() > 0.7 ? 2 : 1.5,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

export function createAuditRunEngine(canvas, callbacks = {}) {
  const ctx = canvas.getContext('2d');

  // Optional PNG sprite overrides from /public/assets/audit-run/manifest.json
  const sprites = {};
  if (typeof window !== 'undefined') {
    fetch('/assets/audit-run/manifest.json', { cache: 'force-cache' })
      .then((res) => (res.ok ? res.json() : {}))
      .then((manifest) => {
        if (!manifest || typeof manifest !== 'object') return;
        Object.entries(manifest).forEach(([key, file]) => {
          if (!file || typeof file !== 'string') return;
          const img = new window.Image();
          img.onload = () => {
            sprites[key] = img;
          };
          img.src = file.startsWith('/') ? file : `/assets/audit-run/${file}`;
        });
      })
      .catch(() => {});
  }

  const farSkyline = createSkyline(16, 56, 110, 80, 155, 8, 22);
  const nearSkyline = createSkyline(14, 70, 130, 48, 105, 16, 40);
  const stars = createStars(42);

  let rafId = null;
  let lastTimestamp = 0;
  let destroyed = false;
  let viewWidth = 900;

  function getPlayerX() {
    return Math.round(Math.max(48, Math.min(110, viewWidth * 0.14)));
  }

  const state = {
    status: 'idle', // 'idle' | 'running' | 'gameover'
    elapsed: 0,
    speed: BASE_SPEED,
    speedLevel: 1,
    speedBannerTimer: 0,
    distancePx: 0,
    bonusScore: 0,
    score: 0,
    collectiblesCount: 0,
    obstaclesDodged: 0,
    groundOffset: 0,
    farOffset: 0,
    nearOffset: 0,
    shakeTimer: 0,
    crashFlashTimer: 0,
    obstacleTimer: 1.1,
    collectibleTimer: 1.5,
    player: {
      x: 110,
      y: GROUND_Y - PLAYER_STAND_H,
      vy: 0,
      w: PLAYER_STAND_W,
      h: PLAYER_STAND_H,
      grounded: true,
      ducking: false,
      jumpBuffer: 0,
      runPhase: 0,
    },
    obstacles: [],
    collectibles: [],
    floatingTexts: [],
    particles: [],
  };

  let lastReportedScore = -1;
  let lastReportedSpeedLevel = -1;
  let lastReportedCollectibles = -1;
  let lastReportedStatus = '';

  function syncHud(force = false) {
    if (
      force ||
      state.score !== lastReportedScore ||
      state.speedLevel !== lastReportedSpeedLevel ||
      state.collectiblesCount !== lastReportedCollectibles ||
      state.status !== lastReportedStatus
    ) {
      lastReportedScore = state.score;
      lastReportedSpeedLevel = state.speedLevel;
      lastReportedCollectibles = state.collectiblesCount;
      lastReportedStatus = state.status;
      callbacks.onHudUpdate?.({
        score: state.score,
        speedLevel: state.speedLevel,
        collectibles: state.collectiblesCount,
        obstaclesDodged: state.obstaclesDodged,
        status: state.status,
      });
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayW = Math.max(1, canvas.clientWidth || 900);
    const displayH = Math.max(1, canvas.clientHeight || CANVAS_HEIGHT);
    const aspect = displayW / displayH;

    viewWidth = Math.round(
      Math.max(MIN_VIEW_WIDTH, Math.min(MAX_VIEW_WIDTH, CANVAS_HEIGHT * aspect))
    );
    state.player.x = getPlayerX();

    const targetW = Math.round(displayW * dpr);
    const targetH = Math.round(displayH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const scaleX = targetW / viewWidth;
    const scaleY = targetH / CANVAS_HEIGHT;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  }

  function spawnParticles(x, y, color, count = 8, spread = 140) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x,
        y,
        vx: randRange(-spread, spread),
        vy: randRange(-spread * 1.1, -20),
        size: randRange(3, 6),
        color,
        life: randRange(0.25, 0.55),
        maxLife: 0.55,
      });
    }
  }

  function resetState(nextStatus = 'running') {
    state.status = nextStatus;
    state.elapsed = 0;
    state.speed = BASE_SPEED;
    state.speedLevel = 1;
    state.speedBannerTimer = 0;
    state.distancePx = 0;
    state.bonusScore = 0;
    state.score = 0;
    state.collectiblesCount = 0;
    state.obstaclesDodged = 0;
    state.shakeTimer = 0;
    state.crashFlashTimer = 0;
    state.obstacleTimer = 1.0;
    state.collectibleTimer = 1.3;
    state.obstacles = [];
    state.collectibles = [];
    state.floatingTexts = [];
    state.particles = [];

    const p = state.player;
    p.x = getPlayerX();
    p.w = PLAYER_STAND_W;
    p.h = PLAYER_STAND_H;
    p.y = GROUND_Y - PLAYER_STAND_H;
    p.vy = 0;
    p.grounded = true;
    p.ducking = false;
    p.jumpBuffer = 0;
    p.runPhase = 0;

    syncHud(true);
  }

  function executeJump() {
    const p = state.player;
    p.vy = JUMP_VELOCITY;
    p.grounded = false;
    p.jumpBuffer = 0;
    p.ducking = false;
    p.w = PLAYER_STAND_W;
    p.h = PLAYER_STAND_H;
    spawnParticles(p.x + p.w * 0.4, GROUND_Y - 2, '#10b981', 6, 90);
    callbacks.onJump?.();
  }

  function jump() {
    if (state.status === 'idle') {
      resetState('running');
      executeJump();
      return;
    }
    if (state.status !== 'running') return;

    if (state.player.grounded) {
      executeJump();
    } else {
      state.player.jumpBuffer = 0.12;
    }
  }

  function setDuck(active) {
    if (state.status !== 'running') {
      state.player.ducking = false;
      return;
    }
    const p = state.player;
    if (active && !p.ducking) {
      p.ducking = true;
      if (p.grounded) {
        p.w = PLAYER_DUCK_W;
        p.h = PLAYER_DUCK_H;
        p.y = GROUND_Y - PLAYER_DUCK_H;
      }
    } else if (!active && p.ducking) {
      p.ducking = false;
      p.w = PLAYER_STAND_W;
      p.h = PLAYER_STAND_H;
      if (p.grounded) {
        p.y = GROUND_Y - PLAYER_STAND_H;
      }
    }
  }

  function start() {
    resetState('running');
  }

  function spawnObstacle() {
    const allowAir = state.elapsed > 3.5;
    const roll = Math.random();
    let kind = 'bribe';

    if (allowAir && roll > 0.66) {
      kind = 'shady';
    } else if (roll > 0.34) {
      kind = 'tender';
    }

    const spawnX = viewWidth + 36;

    if (kind === 'bribe') {
      state.obstacles.push({
        kind,
        x: spawnX,
        y: GROUND_Y - 38,
        w: 44,
        h: 38,
        passed: false,
        phase: Math.random() * Math.PI * 2,
      });
    } else if (kind === 'tender') {
      state.obstacles.push({
        kind,
        x: spawnX,
        y: GROUND_Y - 52,
        w: 48,
        h: 52,
        passed: false,
        phase: Math.random() * Math.PI * 2,
      });
    } else {
      state.obstacles.push({
        kind,
        x: spawnX,
        y: GROUND_Y - 72,
        w: 56,
        h: 32,
        passed: false,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnCollectible() {
    const kind = Math.random() > 0.45 ? 'truth' : 'star';
    const size = 28;
    const x = viewWidth + 40;
    const lane = Math.random() > 0.45 ? GROUND_Y - 108 : GROUND_Y - 46;

    const tooClose = state.obstacles.some(
      (obs) => Math.abs(obs.x - x) < 110 && Math.abs(obs.y - lane) < 60
    );
    const y = tooClose ? GROUND_Y - 122 : lane;

    state.collectibles.push({
      kind,
      x,
      y,
      baseY: y,
      w: size,
      h: size,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function getPlayerHitbox() {
    const p = state.player;
    return {
      x: p.x + 7,
      y: p.y + 5,
      w: p.w - 14,
      h: p.h - 9,
    };
  }

  function getObstacleHitbox(obs) {
    return {
      x: obs.x + 6,
      y: obs.y + 5,
      w: obs.w - 12,
      h: obs.h - 9,
    };
  }

  function triggerGameOver() {
    state.status = 'gameover';
    state.shakeTimer = 0.25;
    state.crashFlashTimer = 0.28;
    const p = state.player;
    spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#f43f5e', 16, 220);
    callbacks.onCrash?.();
    syncHud(true);

    const distanceScore = Math.floor(state.distancePx / 18);
    callbacks.onGameOver?.({
      score: state.score,
      distanceScore,
      bonusScore: state.bonusScore,
      collectibles: state.collectiblesCount,
      obstaclesDodged: state.obstaclesDodged,
      speedLevel: state.speedLevel,
      elapsed: state.elapsed,
    });
  }

  function update(dt) {
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.crashFlashTimer > 0) {
      state.crashFlashTimer = Math.max(0, state.crashFlashTimer - dt);
    }
    if (state.speedBannerTimer > 0) {
      state.speedBannerTimer = Math.max(0, state.speedBannerTimer - dt);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 52 * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    if (state.status === 'idle') {
      state.farOffset = (state.farOffset + 24 * dt) % farSkyline.totalWidth;
      state.nearOffset = (state.nearOffset + 60 * dt) % nearSkyline.totalWidth;
      state.groundOffset = (state.groundOffset + 140 * dt) % 48;
      state.player.runPhase += dt * 7;
      return;
    }

    if (state.status !== 'running') return;

    state.elapsed += dt;
    const nextLevel = Math.floor(state.elapsed / SPEED_RAMP_INTERVAL) + 1;
    if (nextLevel > state.speedLevel) {
      state.speedLevel = nextLevel;
      state.speedBannerTimer = 1.6;
    }
    state.speed = Math.min(MAX_SPEED, BASE_SPEED + (state.speedLevel - 1) * SPEED_STEP);

    state.distancePx += state.speed * dt;
    state.farOffset = (state.farOffset + state.speed * 0.14 * dt) % farSkyline.totalWidth;
    state.nearOffset = (state.nearOffset + state.speed * 0.36 * dt) % nearSkyline.totalWidth;
    state.groundOffset = (state.groundOffset + state.speed * dt) % 48;

    const distanceScore = Math.floor(state.distancePx / 18);
    state.score = distanceScore + state.bonusScore;

    const p = state.player;
    p.runPhase += dt * (10 + (state.speed - BASE_SPEED) * 0.015);
    if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    if (!p.grounded) {
      const grav = p.ducking ? FAST_FALL_GRAVITY : GRAVITY;
      p.vy += grav * dt;
      p.y += p.vy * dt;

      p.w = p.ducking ? PLAYER_DUCK_W : PLAYER_STAND_W;
      p.h = p.ducking ? PLAYER_DUCK_H : PLAYER_STAND_H;

      if (p.y + p.h >= GROUND_Y) {
        p.y = GROUND_Y - p.h;
        p.vy = 0;
        p.grounded = true;
        spawnParticles(p.x + p.w * 0.5, GROUND_Y - 2, '#94a3b8', 4, 65);
        if (p.jumpBuffer > 0) {
          executeJump();
        }
      }
    }

    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const speedFactor = BASE_SPEED / state.speed;
      state.obstacleTimer = randRange(0.95, 1.65) * Math.max(0.58, speedFactor);
    }

    state.collectibleTimer -= dt;
    if (state.collectibleTimer <= 0) {
      spawnCollectible();
      state.collectibleTimer = randRange(1.3, 2.3);
    }

    const playerBox = getPlayerHitbox();

    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      obs.x -= state.speed * dt;
      obs.phase += dt * 6;

      if (!obs.passed && obs.x + obs.w < p.x) {
        obs.passed = true;
        state.obstaclesDodged += 1;
      }

      if (rectsOverlap(playerBox, getObstacleHitbox(obs))) {
        triggerGameOver();
        return;
      }

      if (obs.x + obs.w < -40) {
        state.obstacles.splice(i, 1);
      }
    }

    for (let i = state.collectibles.length - 1; i >= 0; i--) {
      const item = state.collectibles[i];
      item.x -= state.speed * dt;
      item.phase += dt * 5;
      item.y = item.baseY + Math.sin(item.phase) * 5;

      const itemBox = {
        x: item.x - 3,
        y: item.y - 3,
        w: item.w + 6,
        h: item.h + 6,
      };

      if (rectsOverlap(playerBox, itemBox)) {
        state.bonusScore += 50;
        state.collectiblesCount += 1;
        state.score = Math.floor(state.distancePx / 18) + state.bonusScore;
        state.floatingTexts.push({
          text: '+50',
          x: item.x + item.w * 0.5,
          y: item.y,
          life: 0.85,
          maxLife: 0.85,
        });
        spawnParticles(
          item.x + item.w * 0.5,
          item.y + item.h * 0.5,
          item.kind === 'star' ? '#fbbf24' : '#34d399',
          10,
          150
        );
        callbacks.onCollect?.();
        state.collectibles.splice(i, 1);
        continue;
      }

      if (item.x + item.w < -40) {
        state.collectibles.splice(i, 1);
      }
    }

    syncHud(false);
  }

  function drawSkylineLayer(layer, offset, fillStyle, windowColor, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let repeat = 0; repeat < 2; repeat++) {
      const baseShift = repeat * layer.totalWidth - offset;
      for (const b of layer.buildings) {
        const bx = Math.floor(b.x + baseShift);
        if (bx + b.w < -20 || bx > viewWidth + 20) continue;
        const by = GROUND_Y - b.h;

        ctx.fillStyle = fillStyle;
        ctx.fillRect(bx, by, b.w, b.h);

        if (b.hasTower) {
          ctx.fillRect(bx + Math.floor(b.w * 0.3), by - 22, Math.floor(b.w * 0.4), 22);
          ctx.fillStyle = '#10b981';
          ctx.fillRect(bx + Math.floor(b.w * 0.46), by - 14, 6, 6);
          ctx.fillStyle = fillStyle;
        }

        if (b.hasAmarSign) {
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(bx + 8, by - 12, 34, 10);
          ctx.fillStyle = '#34d399';
          ctx.fillRect(bx + 11, by - 9, 28, 4);
          ctx.fillStyle = fillStyle;
        }

        ctx.fillStyle = windowColor;
        const cols = Math.floor((b.w - 14) / 14);
        const rows = Math.floor((b.h - 18) / 16);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if ((b.seed + r * 7 + c * 13) % 5 === 0) continue;
            ctx.fillRect(bx + 8 + c * 14, by + 10 + r * 16, 6, 8);
          }
        }
      }
    }
    ctx.restore();
  }

  function drawBackground(timeSec) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.65, '#0b132b');
    sky.addColorStop(1, '#111c3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewWidth, CANVAS_HEIGHT);

    for (const s of stars) {
      if (s.x > viewWidth) continue;
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.5 + s.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${twinkle * 0.55})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    drawSkylineLayer(farSkyline, state.farOffset, '#0f172a', 'rgba(251, 191, 36, 0.16)', 0.95);
    drawSkylineLayer(nearSkyline, state.nearOffset, '#162039', 'rgba(52, 211, 153, 0.22)', 0.95);

    ctx.fillStyle = '#090f20';
    ctx.fillRect(0, GROUND_Y, viewWidth, CANVAS_HEIGHT - GROUND_Y);

    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, GROUND_Y, viewWidth, 3);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
    ctx.fillRect(0, GROUND_Y + 3, viewWidth, 5);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    for (let x = -state.groundOffset; x < viewWidth + 48; x += 48) {
      ctx.fillRect(Math.floor(x), GROUND_Y + 24, 22, 4);
    }

    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    for (let x = -(state.groundOffset * 1.5) % 64; x < viewWidth + 64; x += 64) {
      ctx.fillRect(Math.floor(x), GROUND_Y + 46, 10, 3);
    }
  }

  function drawPlayer() {
    const p = state.player;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const crashed = state.status === 'gameover';

    ctx.save();

    const altitude = Math.max(0, GROUND_Y - (p.y + p.h));
    const shadowScale = Math.max(0.35, 1 - altitude / 160);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.beginPath();
    ctx.ellipse(
      x + p.w * 0.5,
      GROUND_Y + 4,
      p.w * 0.45 * shadowScale,
      4 * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    if (p.ducking && p.grounded) {
      if (sprites.playerDuck) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sprites.playerDuck, x, y, p.w, p.h);
        ctx.restore();
        return;
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 4, y + 8, 30, 16);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x + 12, y + 12, 18, 5);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 32, y + 4, 16, 14);
      ctx.fillStyle = crashed ? '#f43f5e' : '#34d399';
      ctx.fillRect(x + 41, y + 8, 8, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 30, y + 1, 20, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y + 20, 14, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 2, y + 26, 10, 3);
      ctx.restore();
      return;
    }

    if (sprites.playerRun) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprites.playerRun, x, y, p.w, p.h);
      ctx.restore();
      return;
    }

    const stride = p.grounded ? Math.sin(p.runPhase) * 7 : 5;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 11 - stride, y + 42, 8, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 21 + stride, y + 42, 8, 16);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(x + 11 - stride, y + 55, 10, 3);
    ctx.fillRect(x + 21 + stride, y + 55, 10, 3);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 7, y + 20, 26, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 20, y + 21, 8, 14);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(x + 22, y + 22, 4, 14);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x + 11, y + 25, 5, 5);

    const armSwing = p.grounded ? Math.cos(p.runPhase) * 4 : -4;
    ctx.fillStyle = '#10b981';
    ctx.fillRect(x + 30, y + 26 + armSwing, 9, 12);
    ctx.fillStyle = '#ecfdf5';
    ctx.fillRect(x + 32, y + 28 + armSwing, 5, 8);

    ctx.fillStyle = '#fde68a';
    ctx.fillRect(x + 11, y + 4, 19, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 9, y + 1, 23, 5);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(x + 26, y + 4, 7, 2);
    ctx.fillStyle = crashed ? '#f43f5e' : '#020617';
    ctx.fillRect(x + 22, y + 9, 8, 4);
    if (!crashed) {
      ctx.fillStyle = '#34d399';
      ctx.fillRect(x + 24, y + 10, 4, 2);
    }

    ctx.restore();
  }

  function drawObstacle(obs) {
    const x = Math.round(obs.x);
    const y = Math.round(obs.y);

    ctx.save();
    if (sprites[obs.kind]) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprites[obs.kind], x, y, obs.w, obs.h);
      ctx.restore();
      return;
    }
    if (obs.kind === 'bribe') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(x - 3, y - 3, obs.w + 6, obs.h + 6);

      ctx.fillStyle = '#b45309';
      ctx.fillRect(x, y, obs.w, obs.h);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, obs.w - 2, obs.h - 2);

      ctx.beginPath();
      ctx.moveTo(x + 2, y + 2);
      ctx.lineTo(x + obs.w / 2, y + 18);
      ctx.lineTo(x + obs.w - 2, y + 2);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(x + obs.w / 2 - 7, y + 13, 14, 14);
      ctx.fillStyle = '#fff1f2';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', x + obs.w / 2, y + 21);
    } else if (obs.kind === 'tender') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.fillRect(x - 3, y - 3, obs.w + 6, obs.h + 6);

      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y + 22, obs.w, 30);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 4, y, obs.w - 8, 24);

      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(x, y + 22, obs.w, 4);
      ctx.fillRect(x + 6, y + 8, obs.w - 12, 11);
      ctx.fillStyle = '#fff1f2';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FAKE', x + obs.w / 2, y + 14);

      ctx.fillStyle = '#fb7185';
      ctx.fillRect(x + 12, y + 34, obs.w - 24, 4);
      ctx.fillRect(x + 18, y + 42, obs.w - 36, 4);
    } else {
      const wingFlap = Math.sin(obs.phase * 2.2) * 5;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
      ctx.fillRect(x - 3, y - 3, obs.w + 6, obs.h + 6);

      ctx.fillStyle = '#e11d48';
      ctx.fillRect(x - 8, y + 6 + wingFlap, 10, 6);
      ctx.fillRect(x + obs.w - 2, y + 6 - wingFlap, 10, 6);

      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(x, y + 4, obs.w, obs.h - 4);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 5, obs.w - 2, obs.h - 6);

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + obs.w / 2 - 8, y, 16, 4);

      ctx.fillStyle = '#fb7185';
      ctx.fillRect(x + 12, y + 14, 10, 5);
      ctx.fillRect(x + obs.w - 22, y + 14, 10, 5);
    }
    ctx.restore();
  }

  function drawCollectible(item) {
    const x = Math.round(item.x);
    const y = Math.round(item.y);

    ctx.save();
    if (sprites[item.kind]) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprites[item.kind], x, y, item.w, item.h);
      ctx.restore();
      return;
    }
    if (item.kind === 'truth') {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.26)';
      ctx.fillRect(x - 4, y - 4, item.w + 8, item.h + 8);

      ctx.fillStyle = '#10b981';
      ctx.fillRect(x, y + 4, item.w, item.h - 4);
      ctx.fillRect(x, y, 12, 5);

      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(x + 5, y + 10, item.w - 10, 3);
      ctx.fillRect(x + 5, y + 16, item.w - 13, 3);
      ctx.fillRect(x + 5, y + 22, item.w - 16, 3);
    } else {
      const cx = x + item.w / 2;
      const cy = y + item.h / 2;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, item.w * 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      const spikes = 5;
      const outerR = 13;
      const innerR = 6;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    }
    ctx.restore();
  }

  function drawEffects() {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    for (const ft of state.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#020617';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = '#34d399';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    if (state.speedBannerTimer > 0 && state.status === 'running') {
      const alpha = Math.min(1, state.speedBannerTimer / 0.4);
      const bannerW = Math.min(250, viewWidth - 36);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
      ctx.fillRect(viewWidth / 2 - bannerW / 2, 22, bannerW, 32);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(viewWidth / 2 - bannerW / 2, 22, bannerW, 32);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`SPEED UP! LEVEL ${state.speedLevel}`, viewWidth / 2, 38);
      ctx.restore();
    }

    if (state.status === 'idle') {
      const compact = viewWidth < 600;
      const boxW = Math.min(compact ? 360 : 420, viewWidth - 32);
      const boxH = compact ? 84 : 90;
      const boxX = viewWidth / 2 - boxW / 2;
      const boxY = 104;

      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.fillStyle = '#34d399';
      ctx.font = compact ? 'bold 14px monospace' : 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(compact ? 'TAP TO START RUN' : 'PRESS SPACE OR TAP', viewWidth / 2, boxY + 34);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = compact ? '12px monospace' : '13px monospace';
      ctx.fillText(
        compact ? 'Jump bribes • Duck shady deals' : 'Jump bribes • Duck shady deals • Grab +50 files',
        viewWidth / 2,
        boxY + 62
      );
      ctx.restore();
    }

    if (state.crashFlashTimer > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${state.crashFlashTimer * 1.1})`;
      ctx.fillRect(0, 0, viewWidth, CANVAS_HEIGHT);
    }
  }

  function render(timeSec) {
    resizeCanvas();

    ctx.save();
    if (state.shakeTimer > 0) {
      const intensity = state.shakeTimer * 28;
      ctx.translate(
        randRange(-intensity, intensity),
        randRange(-intensity, intensity)
      );
    }

    drawBackground(timeSec);

    for (const item of state.collectibles) {
      drawCollectible(item);
    }
    for (const obs of state.obstacles) {
      drawObstacle(obs);
    }

    drawPlayer();
    drawEffects();

    ctx.restore();
  }

  function loop(timestamp) {
    if (destroyed) return;
    if (!lastTimestamp) lastTimestamp = timestamp;
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = Math.min(rawDt, 0.05);

    update(dt);
    render(timestamp / 1000);

    rafId = window.requestAnimationFrame(loop);
  }

  syncHud(true);
  rafId = window.requestAnimationFrame(loop);

  return {
    start,
    reset: () => resetState('running'),
    jump,
    setDuck,
    getState: () => ({ ...state }),
    destroy() {
      destroyed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    },
  };
}
