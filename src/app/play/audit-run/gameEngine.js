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

  // Built-in custom pixel-art transparent sprites + optional manifest overrides
  const sprites = {};
  let klSkylineImg = null;
  if (typeof window !== 'undefined') {
    const bgImg = new window.Image();
    bgImg.onload = () => {
      klSkylineImg = bgImg;
    };
    bgImg.src = '/assets/environments/kl-campus-skyline.jpg';

    const defaultSprites = {
      playerRun: '/assets/sprites/agent-amar-run.png',
      playerRun2: '/assets/sprites/agent-amar-run-2.png?v=3',
      playerSlide: '/assets/sprites/agent-amar-slide.png?v=4',
      shady: '/assets/sprites/bribe-drone.png',
    };
    Object.entries(defaultSprites).forEach(([key, src]) => {
      const img = new window.Image();
      img.onload = () => {
        if (!sprites[key]) sprites[key] = img;
      };
      img.src = src;
    });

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
  let viewHeight = CANVAS_HEIGHT;
  let worldOffsetY = 0;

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

    // Enforce strict 1:1 square pixels so portrait fullscreen NEVER stretches the runner vertically!
    if (CANVAS_HEIGHT * aspect < MIN_VIEW_WIDTH) {
      viewWidth = MIN_VIEW_WIDTH;
      viewHeight = Math.round(MIN_VIEW_WIDTH / aspect);
      worldOffsetY = viewHeight - CANVAS_HEIGHT;
    } else {
      viewHeight = CANVAS_HEIGHT;
      viewWidth = Math.round(Math.min(MAX_VIEW_WIDTH, CANVAS_HEIGHT * aspect));
      worldOffsetY = 0;
    }
    state.player.x = getPlayerX();

    const targetW = Math.round(displayW * dpr);
    const targetH = Math.round(displayH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const scaleX = targetW / viewWidth;
    const scaleY = targetH / viewHeight;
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
    const prevStrideStep = Math.floor(p.runPhase / 2.2);
    p.runPhase += dt * (10 + (state.speed - BASE_SPEED) * 0.015);
    const currStrideStep = Math.floor(p.runPhase / 2.2);
    if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    if (p.grounded) {
      if (p.ducking) {
        // Continuous sparks & dust during tactical crouch-slide
        if (Math.random() < dt * 26) {
          spawnParticles(
            p.x + 12,
            GROUND_Y - 2,
            Math.random() > 0.45 ? '#D6AA42' : '#34d399',
            1,
            55
          );
        }
      } else if (currStrideStep !== prevStrideStep) {
        // Subtle footstep dust puff on each stride
        spawnParticles(p.x + 10, GROUND_Y - 2, 'rgba(148, 163, 184, 0.7)', 2, 42);
      }
    }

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
    // Extend sky upward cleanly into portrait fullscreen extra height
    const skyTop = -worldOffsetY;
    const sky = ctx.createLinearGradient(0, skyTop, 0, GROUND_Y);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.65, '#0b132b');
    sky.addColorStop(1, '#111c3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, skyTop, viewWidth, GROUND_Y - skyTop);

    for (const s of stars) {
      if (s.x > viewWidth) continue;
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.5 + s.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${twinkle * 0.55})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
      if (worldOffsetY > 40) {
        ctx.fillRect((s.x * 1.37) % viewWidth, s.y - worldOffsetY * 0.72, s.size, s.size);
      }
    }

    // Illustrated Kuala Lumpur Campus Skyline parallax layer (when loaded)
    if (klSkylineImg && klSkylineImg.naturalWidth > 0) {
      const drawH = GROUND_Y - Math.min(0, skyTop * 0.45);
      const drawW = Math.round((klSkylineImg.naturalWidth / klSkylineImg.naturalHeight) * drawH);
      const scrollX = (state.farOffset * 0.55) % drawW;
      ctx.save();
      ctx.globalAlpha = 0.62;
      for (let x = -scrollX; x < viewWidth + drawW; x += drawW) {
        ctx.drawImage(klSkylineImg, Math.floor(x), GROUND_Y - drawH, drawW + 1, drawH);
      }
      ctx.restore();
      // Subtle navy atmospheric scrim so foreground sprites pop cleanly
      ctx.fillStyle = 'rgba(10, 18, 34, 0.38)';
      ctx.fillRect(0, skyTop, viewWidth, GROUND_Y - skyTop);
    } else {
      drawSkylineLayer(farSkyline, state.farOffset, '#0f172a', 'rgba(214, 170, 66, 0.2)', 0.95);
      drawSkylineLayer(nearSkyline, state.nearOffset, '#162039', 'rgba(40, 123, 103, 0.26)', 0.95);
    }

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
      const slideImg = sprites.playerDuck || sprites.playerSlide || sprites.playerRun;
      if (slideImg) {
        // Lock to EXACT 1:1 pixel scale of the running sprite so Agent AMAR NEVER shrinks!
        const runRefH = sprites.playerRun?.naturalHeight || 256;
        const unitScale = 66 / Math.max(1, runRefH);
        const drawH = Math.round(slideImg.naturalHeight * unitScale);
        const drawW = Math.round(slideImg.naturalWidth * unitScale);
        const slideJitter = Math.sin(p.runPhase * 2.4) * 1.0;

        // Trailing speed lines behind Agent AMAR's tactical slide
        ctx.save();
        ctx.strokeStyle = 'rgba(214, 170, 66, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 24, GROUND_Y - 22 + slideJitter);
        ctx.lineTo(x + 2, GROUND_Y - 22 + slideJitter);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
        ctx.beginPath();
        ctx.moveTo(x - 32, GROUND_Y - 12 - slideJitter);
        ctx.lineTo(x + 6, GROUND_Y - 12 - slideJitter);
        ctx.moveTo(x - 18, GROUND_Y - 5);
        ctx.lineTo(x + 10, GROUND_Y - 5);
        ctx.stroke();

        // Draw wide horizontal slide sprite flush with GROUND_Y at exact 1:1 character scale
        ctx.drawImage(
          slideImg,
          Math.round(x + p.w * 0.5 - drawW * 0.45),
          Math.round(GROUND_Y - drawH + 2 + slideJitter),
          drawW,
          drawH
        );
        ctx.restore();
        ctx.restore();
        return;
      }
      // Animated crouch-running AMAR Auditor (pumping legs + slight bounce!)
      const crouchStride = Math.sin(p.runPhase * 1.25) * 7;
      const crouchBounce = Math.abs(Math.cos(p.runPhase * 1.25)) * 2;

      // Back pumping leg
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 8 - crouchStride, y + 18, 10, 10);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x + 8 - crouchStride, y + 27, 11, 3);

      // Front pumping leg
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 20 + crouchStride, y + 18, 10, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 20 + crouchStride, y + 27, 11, 3);

      // Low hunched blazer torso
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 5, y + 6 + crouchBounce, 29, 14);
      // Emerald integrity tie / sash
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x + 14, y + 10 + crouchBounce, 16, 4);
      // Gold AMAR badge
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 8, y + 9 + crouchBounce, 4, 4);

      // Head leaned forward
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 32, y + 3 + crouchBounce, 16, 13);
      // Visor / eyes
      ctx.fillStyle = crashed ? '#f43f5e' : '#34d399';
      ctx.fillRect(x + 41, y + 7 + crouchBounce, 7, 4);
      // Cap
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 30, y + 1 + crouchBounce, 20, 4);

      ctx.restore();
      return;
    }

    if (sprites.playerRun) {
      // Alternate between Frame 1 and Frame 2 for a real 2-frame leg-pumping sprint cycle!
      const useFrame2 =
        sprites.playerRun2 &&
        (!p.grounded || Math.floor(p.runPhase / 2.2) % 2 === 1);
      const activeSprite = useFrame2 ? sprites.playerRun2 : sprites.playerRun;
      const aspect = activeSprite.naturalWidth / Math.max(1, activeSprite.naturalHeight);
      const drawH = 66;
      const drawW = Math.round(drawH * aspect);
      const bob = p.grounded ? Math.abs(Math.sin(p.runPhase * 1.1)) * 4.5 : 0;
      const tilt = p.grounded
        ? 0.05 + Math.sin(p.runPhase * 1.1) * 0.06
        : p.vy < 0
          ? -0.14
          : 0.08;
      ctx.save();
      ctx.translate(x + p.w * 0.5, y + p.h - bob);
      ctx.rotate(crashed ? -0.45 : tilt);
      ctx.drawImage(activeSprite, -drawW / 2, -drawH + 2, drawW, drawH);
      ctx.restore();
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
      const img = sprites[obs.kind];
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const drawW = Math.max(obs.w + 18, Math.round(obs.h * aspect));
      const drawH = Math.round(drawW / aspect);
      const hover = obs.kind === 'shady' ? Math.sin(obs.phase * 2.2) * 5 : 0;
      const bank = obs.kind === 'shady' ? Math.sin(obs.phase * 1.6) * 0.09 : 0;
      const cx = Math.round(obs.x + obs.w / 2);
      const cy = Math.round(obs.y + obs.h / 2 + hover);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(bank);
      // Subtle crimson threat glow beneath drone
      ctx.fillStyle = 'rgba(169, 54, 59, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, drawH * 0.36, drawW * 0.36, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      ctx.restore();
      return;
    }
    if (obs.kind === 'bribe') {
      // 16-bit Redesigned "Under-the-Table Bribe Packet" with protruding RM cash bills & crimson wax seal
      const pulse = 0.5 + 0.5 * Math.sin(obs.phase * 2.4);

      // Ground contact shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.6)';
      ctx.beginPath();
      ctx.ellipse(x + obs.w / 2, GROUND_Y + 2, obs.w * 0.52, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Protruding green Ringgit bills peeking out the top of the envelope
      ctx.save();
      ctx.translate(x + obs.w * 0.5, y + 6);
      ctx.rotate(-0.14);
      ctx.fillStyle = '#287B67';
      ctx.fillRect(-16, -12, 22, 14);
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2;
      ctx.strokeRect(-16, -12, 22, 14);
      ctx.fillStyle = '#A7F3D0';
      ctx.fillRect(-12, -9, 14, 3);
      ctx.rotate(0.28);
      ctx.fillStyle = '#1E6655';
      ctx.fillRect(-4, -11, 20, 13);
      ctx.strokeRect(-4, -11, 20, 13);
      ctx.fillStyle = '#D6AA42';
      ctx.fillRect(0, -8, 12, 3);
      ctx.restore();

      // Kraft envelope body with 16-bit bevel shading
      ctx.fillStyle = '#B47B38';
      ctx.fillRect(x, y + 4, obs.w, obs.h - 4);
      ctx.fillStyle = '#D19952';
      ctx.fillRect(x + 2, y + 6, obs.w - 4, 6);
      ctx.fillStyle = '#8C5A23';
      ctx.fillRect(x + 2, y + obs.h - 6, obs.w - 4, 4);

      // Crisp dark outline + subtle red alert rim
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y + 4, obs.w, obs.h - 4);

      // Envelope triangular flap
      ctx.fillStyle = '#9E682B';
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 5);
      ctx.lineTo(x + obs.w / 2, y + 21);
      ctx.lineTo(x + obs.w - 2, y + 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5C3914';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Crimson wax seal with gold rim
      const sx = x + obs.w / 2;
      const sy = y + 21;
      ctx.fillStyle = `rgba(214, 69, 76, ${0.28 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#A9363B';
      ctx.beginPath();
      ctx.arc(sx, sy, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D6AA42';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FEF3C7';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RM', sx, sy + 0.5);
    } else if (obs.kind === 'tender') {
      // 16-bit Redesigned "Rigged Tender Lockbox" — beveled navy steel crate, hazard tape & protruding papers
      ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
      ctx.beginPath();
      ctx.ellipse(x + obs.w / 2, GROUND_Y + 2, obs.w * 0.56, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Protruding forged documents sticking out the top lid
      ctx.fillStyle = '#E8E9EC';
      ctx.fillRect(x + 8, y - 5, 16, 12);
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 8, y - 5, 16, 12);
      ctx.fillStyle = '#D6AA42';
      ctx.fillRect(x + 25, y - 3, 14, 10);
      ctx.strokeRect(x + 25, y - 3, 14, 10);

      // Main armored crate body (Deep Navy / Graphite steel)
      ctx.fillStyle = '#1B273D';
      ctx.fillRect(x, y + 6, obs.w, obs.h - 6);
      // Top steel lid overhang
      ctx.fillStyle = '#2B3B59';
      ctx.fillRect(x - 2, y + 4, obs.w + 4, 10);
      ctx.fillStyle = '#3E5275';
      ctx.fillRect(x, y + 5, obs.w, 3);

      // Outer crisp pixel border
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y + 6, obs.w, obs.h - 6);
      ctx.strokeRect(x - 2, y + 4, obs.w + 4, 10);

      // Gold corner rivets
      ctx.fillStyle = '#D6AA42';
      ctx.fillRect(x + 4, y + 17, 3, 3);
      ctx.fillRect(x + obs.w - 7, y + 17, 3, 3);
      ctx.fillRect(x + 4, y + obs.h - 14, 3, 3);
      ctx.fillRect(x + obs.w - 7, y + obs.h - 14, 3, 3);

      // Diagonal black & gold hazard caution strip at base
      const stripY = y + obs.h - 10;
      ctx.fillStyle = '#D6AA42';
      ctx.fillRect(x + 2, stripY, obs.w - 4, 7);
      ctx.fillStyle = '#050912';
      for (let sx = x + 2; sx < x + obs.w - 4; sx += 10) {
        ctx.fillRect(sx, stripY, 5, 7);
      }

      // Tilted crimson "RIGGED / FAKE" official ink stamp
      ctx.save();
      ctx.translate(x + obs.w / 2, y + 27);
      ctx.rotate(-0.1);
      ctx.fillStyle = '#A9363B';
      ctx.fillRect(-19, -8, 38, 16);
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-19, -8, 38, 16);
      ctx.fillStyle = '#FFF1F2';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FAKE', 0, 0.5);
      ctx.restore();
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
      // 16-bit Redesigned "Verified Audit Dossier" with gold AMAR emblem & cream paper edge
      const cx = x + item.w / 2;
      const cy = y + item.h / 2;
      ctx.fillStyle = 'rgba(40, 123, 103, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, item.w * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Folder back & tab
      ctx.fillStyle = '#1E6655';
      ctx.fillRect(x, y + 3, item.w, item.h - 3);
      ctx.fillRect(x, y - 1, 13, 5);
      // Cream document peeking out
      ctx.fillStyle = '#F4EFE1';
      ctx.fillRect(x + 4, y + 2, item.w - 8, 5);
      // Front beveled cover
      ctx.fillStyle = '#287B67';
      ctx.fillRect(x, y + 6, item.w, item.h - 6);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(x + 2, y + 7, item.w - 4, 2);

      // Dark pixel outline
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y + 3, item.w, item.h - 3);

      // Gold AMAR seal + lines
      ctx.fillStyle = '#D6AA42';
      ctx.fillRect(x + 5, y + 11, 7, 7);
      ctx.fillStyle = '#E8E9EC';
      ctx.fillRect(x + 15, y + 12, 9, 2);
      ctx.fillRect(x + 15, y + 16, 7, 2);
      ctx.fillRect(x + 5, y + 21, 17, 2);
    } else {
      // 16-bit Redesigned "Integrity Gold Star Emblem" with faceted shine
      const cx = x + item.w / 2;
      const cy = y + item.h / 2;
      const spin = Math.sin(item.phase * 1.4) * 0.14;
      ctx.fillStyle = 'rgba(214, 170, 66, 0.3)';
      ctx.beginPath();
      ctx.arc(cx, cy, item.w * 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(spin);

      ctx.fillStyle = '#D6AA42';
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const spikes = 5;
      const outerR = 14;
      const innerR = 6.5;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner bright gold highlight
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-2.5, -2.5, 5, 5);
      ctx.restore();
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
      const boxW = Math.min(compact ? 360 : 430, viewWidth - 32);
      const boxH = compact ? 84 : 90;
      const boxX = viewWidth / 2 - boxW / 2;
      const boxY = 104;

      ctx.save();
      ctx.fillStyle = 'rgba(16, 27, 49, 0.86)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = '#D6AA42';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.fillStyle = '#D6AA42';
      ctx.font = compact ? 'bold 14px monospace' : 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(compact ? 'TAP TO START RUN' : 'PRESS SPACE OR TAP', viewWidth / 2, boxY + 34);

      ctx.fillStyle = '#E8E9EC';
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
      ctx.fillRect(0, -worldOffsetY, viewWidth, viewHeight);
    }
  }

  function render(timeSec) {
    resizeCanvas();

    ctx.save();
    ctx.translate(0, worldOffsetY);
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
