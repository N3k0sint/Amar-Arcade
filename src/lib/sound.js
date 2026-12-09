const MUTE_KEY = 'amar_soundMuted';

let audioCtx = null;
let muted = false;
let hydrated = false;

function hydrateMuteState() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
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
  playTone({
    frequency: 660,
    endFrequency: 880,
    duration: 0.055,
    type: 'square',
    volume: 0.05,
  });
}

export function playStamp() {
  // Chunky retro rubber-stamp thud
  playTone({
    frequency: 190,
    endFrequency: 65,
    duration: 0.11,
    type: 'triangle',
    volume: 0.12,
    delay: 0,
  });
  playTone({
    frequency: 120,
    endFrequency: 48,
    duration: 0.09,
    type: 'square',
    volume: 0.05,
    delay: 0.015,
  });
}

export function playSwipe() {
  // Crisp upward/glide card swipe synth
  playTone({
    frequency: 320,
    endFrequency: 780,
    duration: 0.09,
    type: 'sine',
    volume: 0.07,
  });
}

export function playCollect() {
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
}

export function playError() {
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
}

export function playWin() {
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
}
