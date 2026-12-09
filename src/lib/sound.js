const MUTE_KEY = 'amar_soundMuted';

let audioCtx = null;
let muted = false;
let hydrated = false;

// Optional real SFX manifest loaded from /assets/sfx/manifest.json
// Users can drop stamp.mp3, paper.mp3, jump.mp3, collect.mp3, error.mp3, win.mp3 into /public/assets/sfx/
// and enable them in /public/assets/sfx/manifest.json (zero 404s when empty!).
let customSfxMap = {};
let manifestLoaded = false;
const failedKeys = new Set();

function loadSfxManifestOnce() {
  if (manifestLoaded || typeof window === 'undefined') return;
  manifestLoaded = true;
  fetch('/assets/sfx/manifest.json', { cache: 'force-cache' })
    .then((res) => (res.ok ? res.json() : {}))
    .then((json) => {
      if (json && typeof json === 'object') {
        customSfxMap = json;
      }
    })
    .catch(() => {
      customSfxMap = {};
    });
}

function hydrateMuteState() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  loadSfxManifestOnce();
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    muted = false;
  }
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tryPlayCustomSfx(key, fallbackFn) {
  hydrateMuteState();
  if (muted) return;

  const file = customSfxMap[key];
  if (file && !failedKeys.has(key) && typeof Audio !== 'undefined') {
    const src = file.startsWith('/') ? file : `/assets/sfx/${file}`;
    const audio = new Audio(src);
    audio.volume = 0.55;
    audio.play().catch(() => {
      failedKeys.add(key);
      fallbackFn();
    });
    return;
  }

  fallbackFn();
}

function playTone({
  frequency,
  endFrequency = null,
  duration = 0.08,
  type = 'square',
  volume = 0.08,
  delay = 0,
}) {
  hydrateMuteState();
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFrequency !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function isMuted() {
  hydrateMuteState();
  return muted;
}

export function setMuted(nextMuted) {
  muted = Boolean(nextMuted);
  hydrated = true;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MUTE_KEY, String(muted));
    } catch {
      // Ignore storage errors
    }
  }
  return muted;
}

export function toggleMute() {
  const next = setMuted(!isMuted());
  if (!next) {
    playClick();
  }
  return next;
}

export function playClick() {
  tryPlayCustomSfx('click', () => {
    playTone({
      frequency: 660,
      endFrequency: 880,
      duration: 0.055,
      type: 'square',
      volume: 0.05,
    });
  });
}

export function playJump() {
  tryPlayCustomSfx('jump', () => {
    playTone({
      frequency: 340,
      endFrequency: 720,
      duration: 0.09,
      type: 'square',
      volume: 0.06,
    });
  });
}

export function playPaper() {
  tryPlayCustomSfx('paper', () => {
    // Crisp paper-slide swoosh
    playTone({
      frequency: 900,
      endFrequency: 320,
      duration: 0.075,
      type: 'triangle',
      volume: 0.045,
    });
  });
}

export function playStamp() {
  tryPlayCustomSfx('stamp', () => {
    // Heavy retro rubber-stamp slam
    playTone({
      frequency: 170,
      endFrequency: 52,
      duration: 0.13,
      type: 'triangle',
      volume: 0.14,
      delay: 0,
    });
    playTone({
      frequency: 110,
      endFrequency: 42,
      duration: 0.1,
      type: 'square',
      volume: 0.06,
      delay: 0.015,
    });
  });
}

export function playSwipe() {
  tryPlayCustomSfx('paper', () => {
    playTone({
      frequency: 320,
      endFrequency: 780,
      duration: 0.09,
      type: 'sine',
      volume: 0.07,
    });
  });
}

export function playCollect() {
  tryPlayCustomSfx('collect', () => {
    playTone({
      frequency: 587.33,
      duration: 0.07,
      type: 'square',
      volume: 0.06,
      delay: 0,
    });
    playTone({
      frequency: 880,
      duration: 0.11,
      type: 'square',
      volume: 0.06,
      delay: 0.065,
    });
  });
}

export function playError() {
  tryPlayCustomSfx('error', () => {
    playTone({
      frequency: 220,
      endFrequency: 110,
      duration: 0.16,
      type: 'sawtooth',
      volume: 0.07,
      delay: 0,
    });
    playTone({
      frequency: 150,
      endFrequency: 85,
      duration: 0.2,
      type: 'sawtooth',
      volume: 0.06,
      delay: 0.12,
    });
  });
}

export function playWin() {
  tryPlayCustomSfx('win', () => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone({
        frequency: freq,
        duration: idx === notes.length - 1 ? 0.28 : 0.09,
        type: 'triangle',
        volume: 0.09,
        delay: idx * 0.085,
      });
    });
  });
}

export function playLaser() {
  tryPlayCustomSfx('laser', () => {
    // Punchy retro Doom/arcade scanner blast
    playTone({
      frequency: 760,
      endFrequency: 140,
      duration: 0.11,
      type: 'sawtooth',
      volume: 0.09,
      delay: 0,
    });
    playTone({
      frequency: 190,
      endFrequency: 55,
      duration: 0.09,
      type: 'square',
      volume: 0.07,
      delay: 0.01,
    });
  });
}

export function playReload() {
  tryPlayCustomSfx('reload', () => {
    // Crisp mechanical 2-click magazine snap
    playTone({
      frequency: 420,
      endFrequency: 280,
      duration: 0.05,
      type: 'square',
      volume: 0.06,
      delay: 0,
    });
    playTone({
      frequency: 620,
      endFrequency: 880,
      duration: 0.06,
      type: 'triangle',
      volume: 0.07,
      delay: 0.18,
    });
  });
}

export function playHitmarker() {
  tryPlayCustomSfx('hitmarker', () => {
    playTone({
      frequency: 1320,
      endFrequency: 1760,
      duration: 0.045,
      type: 'square',
      volume: 0.06,
      delay: 0,
    });
  });
}

export function playDamage() {
  tryPlayCustomSfx('damage', () => {
    playTone({
      frequency: 140,
      endFrequency: 48,
      duration: 0.22,
      type: 'sawtooth',
      volume: 0.12,
      delay: 0,
    });
    playTone({
      frequency: 95,
      endFrequency: 38,
      duration: 0.18,
      type: 'square',
      volume: 0.08,
      delay: 0.04,
    });
  });
}

export function playAlert() {
  tryPlayCustomSfx('alert', () => {
    // Classic Metal Gear-style sharp "!" exclamation alert sting
    playTone({
      frequency: 980,
      endFrequency: 1480,
      duration: 0.09,
      type: 'sawtooth',
      volume: 0.1,
      delay: 0,
    });
    playTone({
      frequency: 1320,
      endFrequency: 880,
      duration: 0.14,
      type: 'square',
      volume: 0.08,
      delay: 0.07,
    });
  });
}

export function playPrinter() {
  tryPlayCustomSfx('printer', () => {
    // Rhythmic office printer jam beep-beep-beep
    [740, 920, 740].forEach((freq, idx) => {
      playTone({
        frequency: freq,
        duration: 0.06,
        type: 'square',
        volume: 0.06,
        delay: idx * 0.08,
      });
    });
  });
}

export function playDisguise() {
  tryPlayCustomSfx('disguise', () => {
    // Quick paper-stack disguise pop
    playTone({
      frequency: 280,
      endFrequency: 520,
      duration: 0.08,
      type: 'triangle',
      volume: 0.09,
      delay: 0,
    });
  });
}
