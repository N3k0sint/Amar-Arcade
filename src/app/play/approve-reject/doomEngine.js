export const MAX_AMMO = 6;
export const MAX_HEARTS = 3;
export const KILLS_PER_WAVE = 10;
export const RELOAD_DURATION = 0.6; // seconds

// Relative spawn slot positions (0..1 of viewW and corridor floor height)
const SLOT_FACTORS = [
  { fx: 0.22, fy: 0.59, type: 'pillar-left' },
  { fx: 0.37, fy: 0.56, type: 'desk-left' },
  { fx: 0.5, fy: 0.53, type: 'center-hall' },
  { fx: 0.63, fy: 0.56, type: 'desk-right' },
  { fx: 0.78, fy: 0.59, type: 'pillar-right' },
];

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

export function createAuditDoomEngine(canvas, callbacks = {}) {
  const ctx = canvas.getContext('2d');

  // Illustrated 16-bit vault corridor backdrop + custom transparent character sprites
  let corridorImg = null;
  const sprites = {};
  if (typeof window !== 'undefined') {
    const img = new window.Image();
    img.onload = () => {
      corridorImg = img;
    };
    img.src = '/assets/environments/investigation-corridor.jpg';

    const spriteUrls = {
      drone: '/assets/sprites/bribe-drone.png',
      contractor: '/assets/sprites/corruptor-enemy.png',
      contractor1: '/assets/sprites/corruptor-walk-1.png?v=2',
      contractor2: '/assets/sprites/corruptor-walk-2.png?v=2',
      boss: '/assets/sprites/shady-boss.png?v=3',
      boss1: '/assets/sprites/boss-walk-1.png?v=2',
      boss2: '/assets/sprites/boss-walk-2.png?v=2',
      mastermind: '/assets/sprites/mastermind-boss.png',
      mastermind1: '/assets/sprites/mastermind-walk-1.png',
      mastermind2: '/assets/sprites/mastermind-walk-2.png',
      civilian: '/assets/sprites/ally-intern.png',
      civilian1: '/assets/sprites/ally-walk-1.png?v=2',
      civilian2: '/assets/sprites/ally-walk-2.png?v=2',
    };
    Object.entries(spriteUrls).forEach(([key, url]) => {
      const sImg = new window.Image();
      sImg.onload = () => {
        sprites[key] = sImg;
      };
      sImg.src = url;
    });
  }

  let rafId = null;
  let lastTimestamp = 0;
  let destroyed = false;
  let nextEntityId = 1;

  // Dynamic 1:1 logical viewport dimensions (zero stretching in portrait OR landscape!)
  let viewW = 900;
  let viewH = 460;

  const state = {
    status: 'idle',
    elapsed: 0,
    wave: 1,
    waveBannerTimer: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    bustedCount: 0,
    shotsFired: 0,
    shotsHit: 0,
    civiliansHit: 0,
    ammo: MAX_AMMO,
    hearts: MAX_HEARTS,
    reloadTimer: 0,
    muzzleTimer: 0,
    recoilTimer: 0,
    shakeTimer: 0,
    damageFlashTimer: 0,
    hurtFaceTimer: 0,
    shockFaceTimer: 0,
    spawnTimer: 0.7,
    civilianTimer: 4.5,
    aimX: 450,
    aimY: 230,
    gunX: 450,
    gunAngle: 0,
    showCrosshair: false,
    targets: [],
    hitmarkers: [],
    tracers: [],
    floatingTexts: [],
    particles: [],
  };

  let lastHudKey = '';

  function computeFaceState() {
    if (state.hurtFaceTimer > 0) return 'hurt';
    if (state.shockFaceTimer > 0) return 'shocked';
    if (state.hearts <= 1 && state.status === 'running') return 'hurt';
    if (state.streak >= 3) return 'smirk';
    return 'normal';
  }

  function syncHud(force = false) {
    const face = computeFaceState();
    const elapsedSec = Math.floor(Math.max(0, state.elapsed));
    const reloading = state.reloadTimer > 0;
    const key = `${state.status}|${state.score}|${state.ammo}|${state.hearts}|${elapsedSec}|${state.wave}|${state.bustedCount}|${state.streak}|${reloading}|${face}`;
    if (force || key !== lastHudKey) {
      lastHudKey = key;
      callbacks.onHudUpdate?.({
        status: state.status,
        score: state.score,
        ammo: state.ammo,
        hearts: state.hearts,
        elapsedSec,
        wave: state.wave,
        bustedCount: state.bustedCount,
        streak: state.streak,
        reloading,
        reloadProgress: reloading ? 1 - state.reloadTimer / RELOAD_DURATION : 0,
        face,
      });
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayW = Math.max(1, canvas.clientWidth || 900);
    const displayH = Math.max(1, canvas.clientHeight || 460);
    const aspect = displayW / displayH;

    // Preserve 1:1 square pixels across ALL aspect ratios (portrait fullscreen, normal mobile, wide desktop)
    if (aspect < 1) {
      // Portrait mode (e.g. mobile fullscreen): anchor width at 460 so sprites stay large & unstretched
      viewW = 460;
      viewH = Math.round(460 / aspect);
    } else {
      // Landscape / square mode: anchor height at 460 and expand width smoothly
      viewH = 460;
      viewW = Math.round(Math.max(460, Math.min(960, 460 * aspect)));
    }

    const targetW = Math.round(displayW * dpr);
    const targetH = Math.round(displayH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const scaleX = targetW / viewW;
    const scaleY = targetH / viewH;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  }

  function clientToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * viewW;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * viewH;
    return { x, y };
  }

  function spawnParticles(x, y, color, count = 10, spread = 180) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x,
        y,
        vx: randRange(-spread, spread),
        vy: randRange(-spread, spread * 0.6),
        size: randRange(3, 6),
        color,
        life: randRange(0.22, 0.5),
        maxLife: 0.5,
      });
    }
  }

  function addFloatingText(text, x, y, color = '#34d399', size = 18) {
    state.floatingTexts.push({
      text,
      x,
      y,
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  function reset(nextStatus = 'running') {
    state.status = nextStatus;
    state.elapsed = 0;
    state.wave = 1;
    state.waveBannerTimer = nextStatus === 'running' ? 1.4 : 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.bustedCount = 0;
    state.shotsFired = 0;
    state.shotsHit = 0;
    state.civiliansHit = 0;
    state.ammo = MAX_AMMO;
    state.hearts = MAX_HEARTS;
    state.reloadTimer = 0;
    state.muzzleTimer = 0;
    state.recoilTimer = 0;
    state.shakeTimer = 0;
    state.damageFlashTimer = 0;
    state.hurtFaceTimer = 0;
    state.shockFaceTimer = 0;
    state.spawnTimer = 0.55;
    state.civilianTimer = 4.2;
    state.targets = [];
    state.hitmarkers = [];
    state.tracers = [];
    state.floatingTexts = [];
    state.particles = [];
    syncHud(true);
  }

  function finishRun(reason) {
    state.status = 'gameover';
    syncHud(true);
    const accuracy =
      state.shotsFired > 0
        ? Math.round((state.shotsHit / state.shotsFired) * 100)
        : 0;
    callbacks.onGameOver?.({
      score: state.score,
      bustedCount: state.bustedCount,
      bestStreak: state.bestStreak,
      accuracy,
      waveReached: state.wave,
      heartsLeft: state.hearts,
      reason,
    });
  }

  function spawnEnemy() {
    const busySlots = new Set(
      state.targets.filter((t) => !t.isCivilian).map((t) => t.slotIdx)
    );
    const available = SLOT_FACTORS.map((_, idx) => idx).filter(
      (idx) => !busySlots.has(idx)
    );
    if (available.length === 0) return;

    const slotIdx = available[Math.floor(Math.random() * available.length)];
    const slot = SLOT_FACTORS[slotIdx];

    const hasActiveBoss = state.targets.some(
      (t) => !t.isCivilian && (t.kind === 'boss' || t.kind === 'mastermind')
    );
    const roll = Math.random();
    let kind = 'drone';
    // Wave 5+: Syndicate Mastermind (3-hit Overlord) + Godfather Boss; Wave 3-4: Godfather Boss (max 1 boss at a time)
    if (state.wave >= 5 && !hasActiveBoss && roll > 0.66) {
      kind = 'mastermind';
    } else if (state.wave >= 3 && !hasActiveBoss && roll > 0.72) {
      kind = 'boss';
    } else if (roll > 0.4) {
      kind = 'contractor';
    }

    const baseDuration =
      kind === 'mastermind'
        ? 5.0
        : kind === 'boss'
          ? 4.3
          : kind === 'contractor'
            ? 3.5
            : 3.1;
    const waveMultiplier = Math.max(0.45, 1 - (state.wave - 1) * 0.09);

    const sx = viewW * slot.fx;
    const sy = viewH * slot.fy - (kind === 'drone' ? 42 : 0);

    state.targets.push({
      id: nextEntityId++,
      isCivilian: false,
      kind,
      slotIdx,
      fx: slot.fx,
      fy: slot.fy,
      x: sx,
      y: sy,
      w: kind === 'mastermind' ? 98 : kind === 'boss' ? 92 : kind === 'contractor' ? 76 : 70,
      h: kind === 'mastermind' ? 122 : kind === 'boss' ? 112 : kind === 'contractor' ? 104 : 62,
      hp: kind === 'mastermind' ? 3 : kind === 'boss' ? 2 : 1,
      maxHp: kind === 'mastermind' ? 3 : kind === 'boss' ? 2 : 1,
      points: kind === 'mastermind' ? 500 : kind === 'boss' ? 300 : kind === 'contractor' ? 150 : 100,
      progress: 0,
      duration: baseDuration * waveMultiplier,
      hitFlash: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  function spawnCivilian() {
    const fromLeft = Math.random() > 0.5;
    const isWhistleblower = Math.random() > 0.5;
    const speed = viewW < 550 ? randRange(125, 165) : randRange(165, 225);
    state.targets.push({
      id: nextEntityId++,
      isCivilian: true,
      kind: isWhistleblower ? 'whistleblower' : 'intern',
      label: isWhistleblower ? 'WHISTLEBLOWER' : 'INTERN',
      x: fromLeft ? -60 : viewW + 60,
      y: viewH * 0.62,
      vx: fromLeft ? speed : -speed,
      w: 66,
      h: 96,
      scale: 0.85,
      hitFlash: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  function reload() {
    if (state.status !== 'running') return;
    if (state.reloadTimer > 0 || state.ammo >= MAX_AMMO) return;
    state.reloadTimer = RELOAD_DURATION;
    callbacks.onReload?.();
    syncHud(true);
  }

  function shootAtClient(clientX, clientY) {
    const { x, y } = clientToLogical(clientX, clientY);
    shoot(x, y);
  }

  function shoot(logicalX, logicalY) {
    if (state.status !== 'running') return;

    state.aimX = logicalX;
    state.aimY = logicalY;

    if (state.reloadTimer > 0) return;

    if (state.ammo <= 0) {
      callbacks.onEmpty?.();
      addFloatingText('RELOAD! [R]', logicalX, logicalY - 12, '#fb7185', 15);
      return;
    }

    state.ammo -= 1;
    state.shotsFired += 1;
    state.muzzleTimer = 0.085;
    state.recoilTimer = 0.14;
    state.shakeTimer = 0.09;
    // Snap pistol aim smoothly toward tap/click and fire tracer from exact rotated barrel tip
    const baseGunX = Math.max(viewW * 0.22, Math.min(viewW * 0.78, viewW * 0.5 + (logicalX - viewW * 0.5) * 0.42));
    const baseGunY = viewH - 52;
    const dxAim = logicalX - baseGunX;
    const dyAim = Math.min(-40, logicalY - baseGunY);
    const angle = Math.max(-0.62, Math.min(0.62, Math.atan2(dxAim, -dyAim)));
    state.gunX = baseGunX;
    state.gunAngle = angle;
    const muzzleDist = 92;
    const mx = baseGunX + Math.sin(angle) * muzzleDist;
    const my = baseGunY - Math.cos(angle) * muzzleDist;
    state.tracers.push({
      x1: Math.round(mx),
      y1: Math.round(my),
      x2: logicalX,
      y2: logicalY,
      life: 0.11,
      maxLife: 0.11,
    });
    callbacks.onShoot?.();

    const sorted = [...state.targets].sort((a, b) => {
      const sa = a.isCivilian ? a.scale : 0.45 + a.progress * 0.72;
      const sb = b.isCivilian ? b.scale : 0.45 + b.progress * 0.72;
      return sb - sa;
    });

    let hitSomething = false;

    for (const t of sorted) {
      const scale = t.isCivilian ? t.scale : 0.45 + t.progress * 0.72;
      const drawW = t.w * scale;
      const drawH = t.h * scale;
      const left = t.x - drawW / 2 - 10;
      const right = t.x + drawW / 2 + 10;
      const top = t.y - drawH / 2 - 10;
      const bottom = t.y + drawH / 2 + 10;

      if (
        logicalX >= left &&
        logicalX <= right &&
        logicalY >= top &&
        logicalY <= bottom
      ) {
        hitSomething = true;

        if (t.isCivilian) {
          state.civiliansHit += 1;
          state.streak = 0;
          state.score = Math.max(0, state.score - 150);
          state.damageFlashTimer = 0.25;
          state.shockFaceTimer = 0.9;
          state.hitmarkers.push({
            x: logicalX,
            y: logicalY,
            color: '#f43f5e',
            life: 0.2,
          });
          spawnParticles(logicalX, logicalY, '#f43f5e', 12, 160);
          addFloatingText('-150 HOLD FIRE!', logicalX, logicalY - 14, '#fb7185', 16);
          state.targets = state.targets.filter((item) => item.id !== t.id);
          callbacks.onCivilianHit?.();
        } else {
          state.shotsHit += 1;
          t.hp -= 1;
          t.hitFlash = 0.14;
          state.hitmarkers.push({
            x: logicalX,
            y: logicalY,
            color: '#34d399',
            life: 0.18,
          });
          callbacks.onHitmarker?.();

          if (t.hp <= 0) {
            state.streak += 1;
            state.bestStreak = Math.max(state.bestStreak, state.streak);
            state.bustedCount += 1;
            const streakBonus = state.streak >= 5 ? 50 : 0;
            const totalPts = t.points + streakBonus;
            state.score += totalPts;
            const isBossTier = t.kind === 'boss' || t.kind === 'mastermind';
            spawnParticles(
              logicalX,
              logicalY,
              isBossTier ? '#fbbf24' : '#34d399',
              isBossTier ? 22 : 16,
              210
            );
            addFloatingText(
              t.kind === 'mastermind'
                ? `+${totalPts} MASTERMIND!`
                : streakBonus > 0
                  ? `+${totalPts} BUSTED!`
                  : `+${totalPts}`,
              logicalX,
              logicalY - 12,
              isBossTier ? '#fbbf24' : '#34d399',
              t.kind === 'mastermind' ? 22 : t.kind === 'boss' ? 20 : 18
            );
            state.targets = state.targets.filter((item) => item.id !== t.id);

            // Advance wave based on combat kills (10 kills per wave!)
            const nextWave = Math.floor(state.bustedCount / KILLS_PER_WAVE) + 1;
            if (nextWave > state.wave) {
              state.wave = nextWave;
              state.waveBannerTimer = 2.0;
            }
          } else {
            spawnParticles(logicalX, logicalY, '#fbbf24', 10, 150);
            addFloatingText(
              `CRACK! ${t.hp}/${t.maxHp}`,
              logicalX,
              logicalY - 14,
              '#fbbf24',
              16
            );
          }
        }
        break;
      }
    }

    if (!hitSomething) {
      spawnParticles(logicalX, logicalY, '#94a3b8', 4, 70);
    }

    syncHud(true);
  }

  function setAimFromClient(clientX, clientY, visible = true) {
    const { x, y } = clientToLogical(clientX, clientY);
    state.aimX = Math.max(0, Math.min(viewW, x));
    state.aimY = Math.max(0, Math.min(viewH, y));
    state.showCrosshair = visible;
  }

  function hideCrosshair() {
    state.showCrosshair = false;
  }

  function update(dt) {
    if (state.muzzleTimer > 0) state.muzzleTimer = Math.max(0, state.muzzleTimer - dt);
    if (state.recoilTimer > 0) state.recoilTimer = Math.max(0, state.recoilTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.damageFlashTimer > 0) {
      state.damageFlashTimer = Math.max(0, state.damageFlashTimer - dt);
    }
    if (state.hurtFaceTimer > 0) state.hurtFaceTimer = Math.max(0, state.hurtFaceTimer - dt);
    if (state.shockFaceTimer > 0) state.shockFaceTimer = Math.max(0, state.shockFaceTimer - dt);
    if (state.waveBannerTimer > 0) {
      state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 48 * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    for (let i = state.hitmarkers.length - 1; i >= 0; i--) {
      state.hitmarkers[i].life -= dt;
      if (state.hitmarkers[i].life <= 0) state.hitmarkers.splice(i, 1);
    }

    for (let i = state.tracers.length - 1; i >= 0; i--) {
      state.tracers[i].life -= dt;
      if (state.tracers[i].life <= 0) state.tracers.splice(i, 1);
    }

    if (state.status !== 'running') return;

    // Smoothly track cursor or latest tap with the first-person tactical pistol
    const targetGunX = Math.max(
      viewW * 0.22,
      Math.min(viewW * 0.78, viewW * 0.5 + (state.aimX - viewW * 0.5) * 0.42)
    );
    const dxTrack = state.aimX - targetGunX;
    const dyTrack = Math.min(-40, state.aimY - (viewH - 52));
    const targetAngle = Math.max(-0.62, Math.min(0.62, Math.atan2(dxTrack, -dyTrack)));
    const lerpRate = Math.min(1, dt * 18);
    state.gunX += (targetGunX - state.gunX) * lerpRate;
    state.gunAngle += (targetAngle - state.gunAngle) * lerpRate;

    if (state.reloadTimer > 0) {
      state.reloadTimer = Math.max(0, state.reloadTimer - dt);
      if (state.reloadTimer === 0) {
        state.ammo = MAX_AMMO;
        syncHud(true);
      }
    }

    state.elapsed += dt;

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnEnemy();
      const waveInterval = Math.max(0.44, 1.32 - (state.wave - 1) * 0.14);
      state.spawnTimer = randRange(waveInterval * 0.75, waveInterval * 1.15);
    }

    state.civilianTimer -= dt;
    if (state.civilianTimer <= 0) {
      spawnCivilian();
      state.civilianTimer = randRange(5.2, 8.2);
    }

    for (let i = state.targets.length - 1; i >= 0; i--) {
      const t = state.targets[i];
      t.bobPhase += dt * 6;
      if (t.hitFlash > 0) t.hitFlash = Math.max(0, t.hitFlash - dt);

      if (t.isCivilian) {
        t.x += t.vx * dt;
        t.y = viewH * 0.62 - Math.abs(Math.sin(t.bobPhase * 1.6)) * 6;
        if (t.x < -110 || t.x > viewW + 110) {
          state.targets.splice(i, 1);
        }
      } else {
        t.progress += dt / t.duration;
        if (t.kind === 'drone') {
          const swoopX = Math.sin(t.bobPhase * 0.85) * 20;
          const swoopY = Math.cos(t.bobPhase * 1.4) * 12;
          t.x = viewW * t.fx + swoopX;
          t.y = viewH * t.fy - 44 + t.progress * (viewH * 0.08) + swoopY;
        } else {
          // Advancing march weave so Contractor & Shady Boss actively stride forward
          const weaveX = Math.sin(t.bobPhase * 0.65) * 12;
          const stepBounce = -Math.abs(Math.sin(t.bobPhase * 1.5)) * 7;
          t.x = viewW * t.fx + weaveX;
          t.y = viewH * t.fy + t.progress * (viewH * 0.09) + stepBounce;
        }

        if (t.progress >= 1) {
          state.targets.splice(i, 1);
          state.hearts = Math.max(0, state.hearts - 1);
          state.streak = 0;
          state.damageFlashTimer = 0.35;
          state.shakeTimer = 0.26;
          state.hurtFaceTimer = 0.9;
          callbacks.onDamage?.();
          addFloatingText('-1 HEART!', t.x, viewH * 0.45, '#f43f5e', 20);

          if (state.hearts <= 0) {
            finishRun('hearts');
            return;
          }
        }
      }
    }

    syncHud(false);
  }

  function drawCorridor() {
    if (corridorImg && corridorImg.naturalWidth > 0) {
      // Aspect-preserving cover draw so the 16-bit corridor NEVER stretches in portrait OR landscape!
      const imgAspect = corridorImg.naturalWidth / corridorImg.naturalHeight;
      const viewAspect = viewW / viewH;
      let drawW = viewW;
      let drawH = viewH;
      let dx = 0;
      let dy = 0;
      if (viewAspect > imgAspect) {
        drawH = viewW / imgAspect;
        dy = (viewH - drawH) / 2;
      } else {
        drawW = viewH * imgAspect;
        dx = (viewW - drawW) / 2;
      }
      ctx.drawImage(corridorImg, dx, dy, drawW, drawH);
      // Subtle navy vignette so foreground targets & crosshairs pop sharply
      ctx.fillStyle = 'rgba(10, 18, 34, 0.28)';
      ctx.fillRect(0, 0, viewW, viewH);
      return;
    }

    const horizonY = Math.round(viewH * 0.42);
    const backW = Math.round(viewW * 0.44);
    const backH = Math.round(viewH * 0.36);
    const backX = Math.round((viewW - backW) / 2);
    const backY = Math.round(viewH * 0.24);
    const backBottom = backY + backH;

    // Ceiling
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    ceilGrad.addColorStop(0, '#090d16');
    ceilGrad.addColorStop(1, '#162033');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, viewW, horizonY);

    // Floor
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, viewH);
    floorGrad.addColorStop(0, '#111827');
    floorGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, viewW, viewH - horizonY);

    // Back wall
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(backX, backY, backW, backH);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(backX, backY, backW, backH);

    // Crisp unstretched vault sign
    const signW = Math.min(186, backW - 16);
    const signX = Math.round(viewW / 2 - signW / 2);
    const signY = backY + 14;
    ctx.fillStyle = '#022c22';
    ctx.fillRect(signX, signY, signW, 24);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(signX, signY, signW, 24);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signW < 160 ? 'AUDIT VAULT 09' : 'SECTOR 09 // AUDIT VAULT', viewW / 2, signY + 12);

    // Left perspective wall
    ctx.fillStyle = '#141e30';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(backX, backY);
    ctx.lineTo(backX, backBottom);
    ctx.lineTo(0, viewH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Right perspective wall
    ctx.fillStyle = '#141e30';
    ctx.beginPath();
    ctx.moveTo(viewW, 0);
    ctx.lineTo(backX + backW, backY);
    ctx.lineTo(backX + backW, backBottom);
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Perspective floor grid lines
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 6; i++) {
      const topX = backX + (backW / 6) * i;
      const botX = (viewW / 6) * i;
      ctx.beginPath();
      ctx.moveTo(topX, backBottom);
      ctx.lineTo(botX, viewH);
      ctx.stroke();
    }
    for (let j = 1; j <= 4; j++) {
      const fy = backBottom + ((viewH - backBottom) * j) / 4.2;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(viewW, fy);
      ctx.stroke();
    }

    // Ceiling fluorescent strips
    const lightW = Math.min(110, viewW * 0.22);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.fillRect(viewW / 2 - lightW / 2, Math.round(backY * 0.28), lightW, 7);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.fillRect(viewW / 2 - lightW * 0.35, Math.round(backY * 0.62), lightW * 0.7, 5);

    // Side pillars (proportional width, never stretched)
    const pillarW = Math.round(Math.max(28, Math.min(54, viewW * 0.065)));
    const pillarMargin = Math.round(viewW * 0.075);
    const pillarTop = Math.round(viewH * 0.1);
    const pillarH = Math.round(viewH * 0.78);

    const drawPillar = (px) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px, pillarTop, pillarW, pillarH);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeRect(px, pillarTop, pillarW, pillarH);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px + 5, pillarTop + 6, pillarW - 10, pillarH - 12);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(px + 3, pillarTop + pillarH - 28, pillarW - 6, 6);
    };
    drawPillar(pillarMargin);
    drawPillar(viewW - pillarMargin - pillarW);
  }

  function drawForegroundDesks(timeSec) {
    // 16-bit AMAR Vault Security Consoles (replacing plain dark rectangles)
    const deskW = Math.round(Math.min(168, viewW * 0.24));
    const deskH = 82;
    const deskY = viewH - deskH - 4;
    const blink = Math.floor(timeSec * 3) % 2 === 0;

    const drawConsole = (dx, isLeft) => {
      ctx.save();
      // Main beveled metallic chassis
      ctx.fillStyle = '#121E33';
      ctx.fillRect(dx, deskY + 12, deskW, deskH - 12);
      // Recessed front armor plate
      ctx.fillStyle = '#1C2C47';
      ctx.fillRect(dx + 8, deskY + 22, deskW - 16, deskH - 32);
      // Angled metallic top console lip
      ctx.fillStyle = '#2B3E5E';
      ctx.fillRect(dx - 5, deskY, deskW + 10, 14);
      ctx.fillStyle = '#47618A';
      ctx.fillRect(dx - 3, deskY + 2, deskW + 6, 3);

      // Institutional Gold trim line & corner bolts
      ctx.fillStyle = '#D6AA42';
      ctx.fillRect(dx - 5, deskY + 12, deskW + 10, 3);
      ctx.fillRect(dx + 12, deskY + 26, 4, 4);
      ctx.fillRect(dx + deskW - 16, deskY + 26, 4, 4);

      // Subtle terminal screen readout + blinking status LEDs
      const screenX = isLeft ? dx + 22 : dx + 18;
      const screenW = Math.max(46, deskW - 44);
      ctx.fillStyle = '#07131A';
      ctx.fillRect(screenX, deskY + 34, screenW, 24);
      ctx.strokeStyle = '#287B67';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(screenX, deskY + 34, screenW, 24);
      // Live terminal scan bars
      ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.fillRect(screenX + 6, deskY + 40, screenW * 0.55, 3);
      ctx.fillRect(screenX + 6, deskY + 47, screenW * 0.35, 3);
      // Status LEDs
      ctx.fillStyle = blink ? '#34D399' : '#14532D';
      ctx.fillRect(screenX + screenW - 12, deskY + 40, 5, 5);
      ctx.fillStyle = !blink ? '#D6AA42' : '#78350F';
      ctx.fillRect(screenX + screenW - 12, deskY + 48, 5, 5);

      // Crisp dark pixel border
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 3;
      ctx.strokeRect(dx, deskY + 12, deskW, deskH - 12);
      ctx.strokeRect(dx - 5, deskY, deskW + 10, 14);
      ctx.restore();
    };
    drawConsole(Math.round(viewW * 0.19), true);
    drawConsole(Math.round(viewW * 0.81 - deskW), false);
  }

  function drawTarget(t) {
    const scale = t.isCivilian ? t.scale : 0.45 + t.progress * 0.72;
    const w = t.w * scale;
    const h = t.h * scale;
    const x = Math.round(t.x - w / 2);
    const y = Math.round(t.y - h / 2);

    ctx.save();

    if (t.isCivilian) {
      const civFrame = Math.floor(t.bobPhase / 1.9) % 2 === 0 ? sprites.civilian1 : sprites.civilian2;
      const s = civFrame || sprites.civilian;
      if (s) {
        const aspect = s.naturalWidth / Math.max(1, s.naturalHeight);
        const drawH = h * 1.16;
        const drawW = drawH * aspect;
        const walkTilt = Math.sin(t.bobPhase * 1.6) * 0.06;
        const facing = t.vx < 0 ? -1 : 1;

        // Ground contact shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y + drawH * 0.48, drawW * 0.42, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Active walking stride tilt + facing direction
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(walkTilt);
        ctx.scale(facing, 1);
        ctx.drawImage(s, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        // Bright Integrity Green ALLY badge above head
        const tagW = Math.max(88, drawW + 14);
        const tagY = Math.round(t.y - drawH / 2) - 22;
        ctx.fillStyle = '#287B67';
        ctx.fillRect(t.x - tagW / 2, tagY, tagW, 18);
        ctx.strokeStyle = '#050912';
        ctx.lineWidth = 2;
        ctx.strokeRect(t.x - tagW / 2, tagY, tagW, 18);
        ctx.fillStyle = '#E8E9EC';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.label, t.x, tagY + 9);
        ctx.restore();
        return;
      }
      ctx.fillStyle = t.kind === 'whistleblower' ? '#047857' : '#0369a1';
      ctx.fillRect(x + w * 0.16, y + h * 0.34, w * 0.68, h * 0.58);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + w * 0.16, y + h * 0.34, w * 0.68, h * 0.58);

      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + w * 0.28, y + h * 0.08, w * 0.44, h * 0.26);
      ctx.strokeRect(x + w * 0.28, y + h * 0.08, w * 0.44, h * 0.26);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + w * 0.37, y + h * 0.16, 4, 4);
      ctx.fillRect(x + w * 0.56, y + h * 0.16, 4, 4);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + w * 0.62, y + h * 0.46, w * 0.28, h * 0.24);

      ctx.fillStyle = '#10b981';
      ctx.fillRect(x - 10, y - 22, w + 20, 18);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 10, y - 22, w + 20, 18);
      ctx.fillStyle = '#020617';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.label, t.x, y - 13);

      ctx.restore();
      return;
    }

    if (t.progress > 0.65) {
      ctx.fillStyle = `rgba(169, 54, 59, ${(t.progress - 0.65) * 1.1})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, Math.max(w, h) * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }

    const stepToggle = Math.floor(t.bobPhase / 1.9) % 2 === 0;
    const customEnemyImg =
      t.kind === 'contractor'
        ? (stepToggle ? sprites.contractor1 : sprites.contractor2) || sprites.contractor
        : t.kind === 'boss'
          ? (stepToggle ? sprites.boss1 : sprites.boss2) || sprites.boss
          : t.kind === 'mastermind'
            ? (stepToggle ? sprites.mastermind1 : sprites.mastermind2) || sprites.mastermind
            : sprites[t.kind];
    if (customEnemyImg) {
      const aspect = customEnemyImg.naturalWidth / Math.max(1, customEnemyImg.naturalHeight);
      const lungeBoost = t.progress > 0.78 ? 1 + (t.progress - 0.78) * 0.35 : 1;
      const drawH =
        (t.kind === 'drone'
          ? h * 1.14
          : t.kind === 'mastermind'
            ? h * 1.36
            : t.kind === 'boss'
              ? h * 1.3
              : h * 1.2) * lungeBoost;
      const drawW = drawH * aspect;
      const topY = Math.round(t.y - drawH / 2);

      // Ground contact shadow for marching enemies
      if (t.kind !== 'drone') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y + drawH * 0.48, drawW * 0.42, 6 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active motion: drone banks & hovers; contractor & boss march with shoulder sway + hit knockback!
      const tilt =
        t.kind === 'drone'
          ? Math.sin(t.bobPhase * 1.3) * 0.14
          : Math.sin(t.bobPhase * 1.5) * 0.07;
      const hitRecoil = t.hitFlash > 0 ? -0.16 : 0;
      const stretchX = t.kind === 'drone' ? 1 : 1 + Math.sin(t.bobPhase * 3) * 0.035;
      const stretchY = t.kind === 'drone' ? 1 : 1 - Math.sin(t.bobPhase * 3) * 0.03;

      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(tilt + hitRecoil);
      ctx.scale(stretchX, stretchY);

      if (t.hitFlash > 0) {
        ctx.filter = 'brightness(2.4)';
      }
      ctx.drawImage(customEnemyImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.filter = 'none';

      // Animated rotor blur above flying Bribe Drone
      if (t.kind === 'drone') {
        const rotorW = drawW * (0.24 + 0.08 * Math.sin(t.bobPhase * 6));
        ctx.fillStyle = 'rgba(214, 170, 66, 0.65)';
        ctx.beginPath();
        ctx.ellipse(-drawW * 0.34, -drawH * 0.34, rotorW, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(drawW * 0.34, -drawH * 0.34, rotorW, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (t.kind === 'boss' || t.kind === 'mastermind') {
        const isMastermind = t.kind === 'mastermind';
        const barW = Math.max(isMastermind ? 76 : 60, drawW * 0.82);
        const barX = t.x - barW / 2;
        const barY = topY - 18;
        ctx.fillStyle = '#050912';
        ctx.fillRect(barX - 2, barY - 2, barW + 4, 12);
        ctx.fillStyle =
          t.hp === t.maxHp
            ? isMastermind
              ? '#D6454C'
              : '#D6AA42'
            : t.hp === 2
              ? '#D6AA42'
              : '#FB7185';
        ctx.fillRect(barX, barY, barW * (t.hp / t.maxHp), 8);
        ctx.fillStyle = isMastermind ? '#FCA5A5' : '#FDE68A';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(isMastermind ? 'MASTERMIND' : 'GODFATHER', t.x, barY - 3);
      }

      ctx.restore();
      return;
    }

    if (t.kind === 'drone') {
      ctx.fillStyle = t.hitFlash > 0 ? '#ffffff' : '#b45309';
      ctx.fillRect(x, y + h * 0.2, w, h * 0.72);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y + h * 0.2, w, h * 0.72);

      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(x - 8, y + h * 0.12, w * 0.35, 6);
      ctx.fillRect(x + w * 0.72, y + h * 0.12, w * 0.35, 6);

      ctx.fillStyle = '#e11d48';
      ctx.fillRect(x + w * 0.32, y + h * 0.36, w * 0.36, h * 0.38);
      ctx.fillStyle = '#fff1f2';
      ctx.font = `bold ${Math.max(12, Math.round(18 * scale))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', t.x, y + h * 0.56);
    } else if (t.kind === 'contractor') {
      ctx.fillStyle = t.hitFlash > 0 ? '#ffffff' : '#1e1b4b';
      ctx.fillRect(x + w * 0.12, y + h * 0.34, w * 0.76, h * 0.62);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + w * 0.12, y + h * 0.34, w * 0.76, h * 0.62);

      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(x + w * 0.44, y + h * 0.36, w * 0.12, h * 0.34);

      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + w * 0.26, y + h * 0.06, w * 0.48, h * 0.28);
      ctx.strokeRect(x + w * 0.26, y + h * 0.06, w * 0.48, h * 0.28);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x + w * 0.28, y + h * 0.14, w * 0.44, h * 0.1);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(x + w * 0.34, y + h * 0.17, w * 0.1, 3);
      ctx.fillRect(x + w * 0.56, y + h * 0.17, w * 0.1, 3);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x + w * 0.52, y + h * 0.58, w * 0.46, h * 0.26);
      ctx.strokeRect(x + w * 0.52, y + h * 0.58, w * 0.46, h * 0.26);
    } else {
      ctx.fillStyle = t.hitFlash > 0 ? '#ffffff' : '#450a0a';
      ctx.fillRect(x + w * 0.06, y + h * 0.32, w * 0.88, h * 0.66);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(x + w * 0.06, y + h * 0.32, w * 0.88, h * 0.66);

      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + w * 0.14, y + h * 0.4, w * 0.72, 8);
      ctx.fillRect(x + w * 0.36, y + h * 0.54, w * 0.28, h * 0.18);

      ctx.fillStyle = '#991b1b';
      ctx.fillRect(x + w * 0.22, y + h * 0.04, w * 0.56, h * 0.28);
      ctx.strokeRect(x + w * 0.22, y + h * 0.04, w * 0.56, h * 0.28);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + w * 0.26, y + h * 0.14, w * 0.48, h * 0.09);

      const barW = Math.max(46, w * 0.7);
      const barX = t.x - barW / 2;
      const barY = y - 16;
      ctx.fillStyle = '#000000';
      ctx.fillRect(barX - 2, barY - 2, barW + 4, 11);
      ctx.fillStyle = t.hp === 2 ? '#fbbf24' : '#f43f5e';
      ctx.fillRect(barX, barY, barW * (t.hp / t.maxHp), 7);
    }

    ctx.restore();
  }

  function drawWeapon(timeSec) {
    // Real First-Person AMAR Tactical Pistol that smoothly follows & aims at cursor / tap!
    const idleBob = state.status === 'running' ? Math.sin(timeSec * 3.8) * 3 : 0;
    const recoilFrac = state.recoilTimer > 0 ? state.recoilTimer / 0.14 : 0;
    const recoilPush = recoilFrac * 24;
    const recoilKickRot = recoilFrac * 0.09;
    const reloadDip =
      state.reloadTimer > 0
        ? Math.sin((state.reloadTimer / RELOAD_DURATION) * Math.PI) * 95
        : 0;

    const baseGunX = state.status === 'running' ? state.gunX : viewW * 0.5;
    const angle = state.status === 'running' ? state.gunAngle : 0;
    const gx = Math.round(baseGunX);
    const gy = Math.round(viewH - 44 + idleBob + reloadDip);
    const coreColor =
      state.reloadTimer > 0 ? '#D6AA42' : state.ammo > 0 ? '#34D399' : '#D6454C';

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(angle);
    // Apply recoil straight back along the barrel axis
    ctx.translate(0, recoilPush);
    ctx.rotate(angle >= 0 ? -recoilKickRot : recoilKickRot);

    // 8-point starburst muzzle flash directly out of barrel tip (y = -98)
    if (state.muzzleTimer > 0) {
      ctx.save();
      ctx.translate(0, -100);
      ctx.fillStyle = 'rgba(214, 170, 66, 0.9)';
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const r = i % 2 === 0 ? 38 : 12;
        const a = (i * Math.PI) / 8;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ECFDF5';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // === 1. PISTOL BARREL & MUZZLE BRAKE ===
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-10, -96, 20, 18);
    ctx.strokeStyle = '#050912';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-10, -96, 20, 18);
    // Inner dark barrel bore
    ctx.fillStyle = '#020617';
    ctx.fillRect(-5, -94, 10, 8);
    // Gold front muzzle compensator collar
    ctx.fillStyle = '#D6AA42';
    ctx.fillRect(-12, -84, 24, 5);

    // === 2. TAPERED GUNMETAL PISTOL SLIDE (moves back on recoil!) ===
    const slideBack = Math.round(recoilFrac * 12);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(-14, -80 + slideBack);
    ctx.lineTo(14, -80 + slideBack);
    ctx.lineTo(19, -8 + slideBack);
    ctx.lineTo(-19, -8 + slideBack);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#050912';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top metallic bevel highlight on slide
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-10, -78 + slideBack);
    ctx.lineTo(10, -78 + slideBack);
    ctx.lineTo(13, -14 + slideBack);
    ctx.lineTo(-13, -14 + slideBack);
    ctx.closePath();
    ctx.fill();

    // Glowing emerald fiber-optic front sight + rear iron sight notch
    ctx.fillStyle = coreColor;
    ctx.fillRect(-2.5, -79 + slideBack, 5, 7);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-14, -14 + slideBack, 9, 7);
    ctx.fillRect(5, -14 + slideBack, 9, 7);
    ctx.fillStyle = coreColor;
    ctx.fillRect(-12, -12 + slideBack, 4, 3);
    ctx.fillRect(8, -12 + slideBack, 4, 3);

    // Institutional Gold tactical side rails & AMAR integrity energy strip
    ctx.fillStyle = '#D6AA42';
    ctx.fillRect(-17, -54 + slideBack, 4, 36);
    ctx.fillRect(13, -54 + slideBack, 4, 36);
    ctx.fillStyle = coreColor;
    ctx.fillRect(-4, -64 + slideBack, 8, 30);
    ctx.fillStyle = '#ECFDF5';
    ctx.fillRect(-1.5, -62 + slideBack, 3, 26);

    // Rear slide serrations
    ctx.fillStyle = '#0F172A';
    for (let sy = -34; sy <= -18; sy += 5) {
      ctx.fillRect(-16, sy + slideBack, 5, 2);
      ctx.fillRect(11, sy + slideBack, 5, 2);
    }

    // === 3. PISTOL RECEIVER, AMMO LEDS & TACTICAL GRIP ===
    ctx.fillStyle = '#111827';
    ctx.fillRect(-18, -10, 36, 26);
    ctx.strokeStyle = '#050912';
    ctx.lineWidth = 3;
    ctx.strokeRect(-18, -10, 36, 26);

    // Mini 6-dot ammo indicator on rear of slide
    for (let i = 0; i < MAX_AMMO; i++) {
      ctx.fillStyle = i < state.ammo ? coreColor : '#1F2937';
      ctx.fillRect(-14 + i * 5, -4, 3.5, 6);
    }

    // Ergonomic pistol handle & gloved tactical hands holding the sidearm
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-16, 14, 32, 54);
    ctx.strokeRect(-16, 14, 32, 54);
    // Gloved fingers wrapping around the grip
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-24, 16, 12, 34);
    ctx.fillRect(12, 16, 12, 34);
    ctx.strokeRect(-24, 16, 12, 34);
    ctx.strokeRect(12, 16, 12, 34);
    // Agent AMAR navy-gold jacket cuffs at wrist
    ctx.fillStyle = '#101B31';
    ctx.fillRect(-28, 44, 56, 28);
    ctx.fillStyle = '#D6AA42';
    ctx.fillRect(-26, 46, 52, 4);

    ctx.restore();
  }

  function drawCrosshair() {
    if (!state.showCrosshair || state.status !== 'running') return;
    const cx = Math.round(state.aimX);
    const cy = Math.round(state.aimY);
    const spread = state.recoilTimer > 0 ? 15 : 10;
    const color =
      state.reloadTimer > 0
        ? '#fbbf24'
        : state.ammo <= 0
          ? '#f43f5e'
          : '#34d399';

    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - spread - 8, cy);
    ctx.lineTo(cx - spread, cy);
    ctx.moveTo(cx + spread, cy);
    ctx.lineTo(cx + spread + 8, cy);
    ctx.moveTo(cx, cy - spread - 8);
    ctx.lineTo(cx, cy - spread);
    ctx.moveTo(cx, cy + spread);
    ctx.lineTo(cx, cy + spread + 8);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.fillRect(cx - 2, cy - 2, 4, 4);

    if (state.reloadTimer > 0) {
      const progress = 1 - state.reloadTimer / RELOAD_DURATION;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (state.ammo <= 0) {
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RELOAD!', cx, cy + 28);
    }

    ctx.restore();
  }

  function drawEffects() {
    // Glowing Audit Scanner laser tracer beams
    for (const tr of state.tracers) {
      const alpha = Math.max(0, tr.life / tr.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (const hm of state.hitmarkers) {
      ctx.save();
      ctx.strokeStyle = hm.color;
      ctx.lineWidth = 3;
      const r = 10;
      ctx.beginPath();
      ctx.moveTo(hm.x - r, hm.y - r);
      ctx.lineTo(hm.x + r, hm.y + r);
      ctx.moveTo(hm.x + r, hm.y - r);
      ctx.lineTo(hm.x - r, hm.y + r);
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    for (const ft of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `bold ${ft.size}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    if (state.waveBannerTimer > 0 && state.status === 'running') {
      const bw = Math.min(280, viewW - 32);
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.waveBannerTimer / 0.4);
      ctx.fillStyle = '#000000';
      ctx.fillRect(viewW / 2 - bw / 2 + 4, 24, bw, 36);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(viewW / 2 - bw / 2, 20, bw, 36);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeRect(viewW / 2 - bw / 2, 20, bw, 36);
      ctx.fillStyle = '#09090b';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        state.wave === 3
          ? 'WAVE 3 // GODFATHER INBOUND!'
          : state.wave === 5
            ? 'WAVE 5 // MASTERMIND ARRIVES!'
            : state.wave > 5
              ? `WAVE ${state.wave} // OVERDRIVE!`
              : `WAVE ${state.wave} // ENGAGE!`,
        viewW / 2,
        38
      );
      ctx.restore();
    }

    if (state.damageFlashTimer > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${state.damageFlashTimer * 1.15})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  function render(timeSec) {
    resizeCanvas();

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = state.shakeTimer * 32;
      ctx.translate(randRange(-mag, mag), randRange(-mag, mag));
    }

    drawCorridor();

    const backToFront = [...state.targets].sort((a, b) => {
      const sa = a.isCivilian ? a.scale : 0.45 + a.progress * 0.72;
      const sb = b.isCivilian ? b.scale : 0.45 + b.progress * 0.72;
      return sa - sb;
    });
    for (const t of backToFront) {
      drawTarget(t);
    }

    drawForegroundDesks(timeSec);
    drawWeapon(timeSec);
    drawEffects();
    drawCrosshair();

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
    start: () => reset('running'),
    shootAtClient,
    reload,
    setAimFromClient,
    hideCrosshair,
    destroy() {
      destroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    },
  };
}
