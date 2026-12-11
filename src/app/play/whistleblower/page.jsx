'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Clock,
  EyeOff,
  Heart,
  HelpCircle,
  KeyRound,
  Maximize2,
  Minimize2,
  Play,
  Printer,
  Radar,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import ResultCard from '@/components/ResultCard';
import {
  playAlert,
  playClick,
  playCollect,
  playDamage,
  playDisguise,
  playError,
  playPrinter,
  playWin,
} from '@/lib/sound';
import { LEVEL_TIME_LIMIT, WHISTLEBLOWER_LEVELS } from './levelsData';
import { createWhistleblowerEngine, MAX_HEARTS } from './stealthEngine';

function getStealthRank(score, totalAlarms, levelsCleared) {
  if (levelsCleared >= 3 && totalAlarms === 0) {
    return {
      title: 'Ghost Whistleblower',
      tagline: 'Zero alarms across all 3 floors—pure stealth perfection!',
    };
  }
  if (score >= 1600) {
    return {
      title: 'Shadow Auditor',
      tagline: 'Slipped past every CCTV and exposed the Executive Office!',
    };
  }
  if (score >= 800) {
    return {
      title: 'Covert Operative',
      tagline: 'Solid stealth instincts—master the File Disguise for Ghost Bonuses!',
    };
  }
  return {
    title: 'Rookie Mole',
    tagline: 'Hug desk corners, jam Printers, and pop [HIDE] when spotted!',
  };
}

export default function WhistleblowerPage() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const minimapRef = useRef(null);
  const engineRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [hud, setHud] = useState({
    status: 'idle',
    levelNumber: 1,
    totalLevels: WHISTLEBLOWER_LEVELS.length,
    levelName: WHISTLEBLOWER_LEVELS[0].name,
    levelSubtitle: WHISTLEBLOWER_LEVELS[0].subtitle,
    levelTip: WHISTLEBLOWER_LEVELS[0].tip,
    objective: 'Deliver Secret Audit File to MACC Drop-Box',
    stealthState: 'SAFE',
    timeLeft: LEVEL_TIME_LIMIT,
    hearts: MAX_HEARTS,
    score: 0,
    hasKeycard: false,
    disguiseCharges: 1,
    disguiseActive: false,
    disguiseTimeLeft: 0,
    printerActive: false,
    inAlert: false,
    levelAlarms: 0,
    levelClearSummary: null,
  });
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [gameOverResult, setGameOverResult] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = createWhistleblowerEngine(canvas, {
      onHudUpdate: (next) => setHud(next),
      onAlert: () => playAlert(),
      onCaught: () => playDamage(),
      onKeycard: () => playCollect(),
      onPrinter: () => playPrinter(),
      onDisguise: () => playDisguise(),
      onLevelClear: () => playWin(),
      onGameOver: (summary) => {
        if (summary.reason === 'cleared') {
          playWin();
        } else {
          playError();
        }
        setGameOverResult(summary);
      },
    });

    if (minimapRef.current) {
      engine.attachMinimap(minimapRef.current);
    }

    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Smooth 8-direction desktop controls: WASD / Arrows, Space = File Disguise, E = Printer
  useEffect(() => {
    const keyToDir = (code) => {
      if (code === 'ArrowUp' || code === 'KeyW') return 'up';
      if (code === 'ArrowDown' || code === 'KeyS') return 'down';
      if (code === 'ArrowLeft' || code === 'KeyA') return 'left';
      if (code === 'ArrowRight' || code === 'KeyD') return 'right';
      return null;
    };

    const onKeyDown = (e) => {
      if (gameOverResult) return;
      const dir = keyToDir(e.code);
      if (dir) {
        e.preventDefault();
        engineRef.current?.setDirectionKey(dir, true);
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) engineRef.current?.activateDisguise();
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) engineRef.current?.interactNearbyPrinter();
      }
    };

    const onKeyUp = (e) => {
      const dir = keyToDir(e.code);
      if (dir) {
        engineRef.current?.setDirectionKey(dir, false);
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameOverResult]);

  const handleStart = useCallback(() => {
    playClick();
    setGameOverResult(null);
    engineRef.current?.startNewGame();
  }, []);

  const handleNextLevel = useCallback(() => {
    playClick();
    engineRef.current?.nextLevel();
  }, []);

  useEffect(() => {
    document.body.style.overflow = isFullscreen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, [isFullscreen]);

  const handleToggleFullscreen = useCallback(async () => {
    playClick();
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        await stageRef.current?.requestFullscreen?.();
      } catch {
        // CSS full-viewport fallback
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) await document.exitFullscreen?.();
      } catch {
        // Ignore
      }
    }
  }, [isFullscreen]);

  const handleDpadDown = (dir) => (e) => {
    e.preventDefault();
    engineRef.current?.setHeldDir(dir);
  };

  const handleDpadUp = (e) => {
    e.preventDefault();
    engineRef.current?.setHeldDir(null);
  };

  const stealthBadgeClass =
    hud.stealthState === 'ALARM'
      ? 'animate-pulse border-amar-red-bright bg-amar-red text-white'
      : hud.stealthState === 'DETECTED'
        ? 'border-amar-red-bright bg-amar-red/90 text-white'
        : hud.stealthState === 'SUSPICIOUS'
          ? 'border-amar-gold bg-amar-gold text-amar-navy'
          : 'border-amar-green-bright bg-amar-green text-white';

  const rankInfo = gameOverResult
    ? getStealthRank(
        gameOverResult.score,
        gameOverResult.totalAlarms,
        gameOverResult.levelsCleared
      )
    : null;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6">
      {/* Collapsible How to Play */}
      <section className="overflow-hidden rounded-xl border-2 border-amar-navy bg-white shadow-brutal-sm dark:border-amar-gold/70 dark:bg-amar-navy">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHowToPlay((prev) => !prev);
          }}
          aria-expanded={showHowToPlay}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left font-heading text-xs font-bold uppercase tracking-wider text-amar-navy transition hover:bg-amar-silver/60 dark:text-amar-gold dark:hover:bg-amar-graphite sm:text-sm"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0" />
            How to Play — Whistleblower Stealth Infiltration
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${
              showHowToPlay ? 'rotate-180' : ''
            }`}
          />
        </button>
        {showHowToPlay && (
          <ul className="space-y-1.5 border-t-2 border-amar-navy/20 bg-amar-silver/40 px-4 py-3 text-xs leading-relaxed text-amar-navy dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver sm:text-sm">
            <li>
              • <strong>8-Direction Movement:</strong> Use <code className="font-mono">WASD</code> /
              Arrow Keys, the touch <strong>D-Pad</strong>, or <strong>tap any floor tile</strong>{' '}
              to guide Agent Maya around office furniture to the golden <strong>MACC Drop-Box</strong>.
            </li>
            <li>
              • <strong>Wall-Blocked Vision Cones &amp; 0.4s Grace:</strong> Walls and desks block
              hatched red vision cones. If spotted (<strong>!</strong>), step behind cover within
              0.4s to drop patrols to <strong>SUSPICIOUS (?)</strong> without triggering an alarm.
            </li>
            <li>
              • <strong>File Stack Disguise ([HIDE] / Space):</strong> 1× per floor—disguises Agent
              Maya as a stack of office folders for 2.5s so patrols walk right past.
            </li>
            <li>
              • <strong>Printer Distraction ([E] or Tap Printer):</strong> Triggers a wireless
              printer jam, luring the nearest guard away for 3 seconds.
            </li>
          </ul>
        )}
      </section>

      {/* Main Institutional Stealth Cabinet (Supports Mobile & Desktop Fullscreen!) */}
      <section
        ref={stageRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col bg-[#070d1a]'
            : 'relative overflow-hidden rounded-xl border-4 border-amar-navy bg-amar-navy-deep shadow-brutal-lg dark:border-amar-gold'
        }
      >
        {/* Top HUD: Compact Floating Translucent Strip in Fullscreen; Structured 2-Row Bar in Normal Mode */}
        {isFullscreen ? (
          <div className="pointer-events-none absolute inset-x-2 top-1.5 z-30 flex items-center justify-between gap-2 text-white">
            {/* Compact Left Telemetry Pill */}
            <div className="flex items-center gap-1.5 rounded-lg border border-amar-gold/50 bg-amar-navy/70 px-2 py-1 backdrop-blur-sm">
              <span className="rounded bg-amar-gold px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amar-navy">
                FL {hud.levelNumber}/{hud.totalLevels}
              </span>
              {hud.hasKeycard && (
                <span className="inline-flex items-center gap-0.5 rounded bg-amar-gold/25 px-1 py-0.5 font-mono text-[10px] font-bold text-amar-gold">
                  <KeyRound className="h-3 w-3" />
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 font-mono text-[11px] font-extrabold ${
                  hud.timeLeft <= 10 ? 'animate-pulse text-amar-red-bright' : 'text-white'
                }`}
              >
                <Clock className="h-3 w-3 text-amar-gold" />
                {hud.timeLeft}s
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase ${stealthBadgeClass}`}
              >
                {hud.stealthState}
              </span>
            </div>

            {/* Compact Right Hearts + Score + Translucent Exit */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <div className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-amar-navy/70 px-2 py-1 backdrop-blur-sm">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: MAX_HEARTS }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < hud.hearts
                          ? 'fill-amar-red-bright text-amar-red-bright'
                          : 'fill-amar-navy-deep text-amar-graphite'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono text-[11px] font-bold text-amar-gold">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label="Exit fullscreen"
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-black/60 bg-amar-gold/85 px-2.5 py-1 font-heading text-[11px] font-bold uppercase text-amar-navy backdrop-blur-sm transition hover:bg-amar-gold active:scale-95"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 border-b-4 border-amar-navy bg-amar-navy px-3 py-2.5 text-white dark:border-amar-gold/50 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4">
            {/* Mobile Row 1 / Desktop Left: AMAR Identity + Floor + Fullscreen (mobile top-right) */}
            <div className="flex items-center justify-between gap-2 sm:min-w-0 sm:justify-start">
              <div className="flex min-w-0 items-center gap-2">
                <img
                  src="/amar-icon.png"
                  alt="AMAR"
                  className="pixel-art h-8 w-8 shrink-0 rounded border border-amar-gold/60 bg-amar-navy-deep p-0.5 object-contain"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-amar-gold px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-amar-navy">
                      FL 0{hud.levelNumber}/0{hud.totalLevels}
                    </span>
                    {hud.hasKeycard && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-amar-gold bg-amar-gold/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amar-gold">
                        <KeyRound className="h-3 w-3" />
                        KEY
                      </span>
                    )}
                  </div>
                  <p className="truncate font-heading text-xs font-bold text-white sm:text-sm">
                    {hud.levelName}
                  </p>
                </div>
              </div>

              {/* Mobile-only Fullscreen button cleanly pinned to top-right of Row 1 */}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label="Enter fullscreen"
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-black bg-amar-gold px-3 py-1.5 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:hidden"
              >
                <Maximize2 className="h-4 w-4" />
                <span>Full</span>
              </button>
            </div>

            {/* Mobile Row 2 / Desktop Center+Right: Hearts & Score (left) + Timer & Status (right) + Desktop Fullscreen */}
            <div className="flex items-center justify-between gap-2 border-t border-amar-graphite/60 pt-2 sm:flex-1 sm:justify-end sm:gap-4 sm:border-t-0 sm:pt-0">
              {/* Hearts + Score */}
              <div className="flex items-center gap-2.5 sm:order-2">
                <div
                  className="flex items-center gap-1"
                  aria-label={`Integrity hearts: ${hud.hearts}`}
                >
                  {Array.from({ length: MAX_HEARTS }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 sm:h-5 sm:w-5 ${
                        i < hud.hearts
                          ? 'fill-amar-red-bright text-amar-red-bright'
                          : 'fill-amar-navy-deep text-amar-graphite'
                      }`}
                    />
                  ))}
                </div>
                <div className="rounded border border-amar-graphite bg-amar-navy-deep px-2 py-0.5 font-mono">
                  <span className="text-xs font-bold text-amar-gold sm:text-sm">
                    {hud.score.toLocaleString()}
                  </span>
                  <span className="ml-1 text-[10px] text-amar-silver/70">PTS</span>
                </div>
              </div>

              {/* Timer + Stealth Status Pill */}
              <div className="flex items-center gap-1.5 sm:order-1 sm:mx-auto">
                <span
                  className={`inline-flex items-center gap-1 rounded border-2 px-2.5 py-0.5 font-mono text-xs font-extrabold ${
                    hud.timeLeft <= 10
                      ? 'animate-pulse border-amar-red-bright bg-amar-red text-white'
                      : 'border-amar-graphite bg-amar-navy-deep text-white'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 text-amar-gold" />
                  {hud.timeLeft}s
                </span>
                <span
                  className={`rounded border-2 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider ${stealthBadgeClass}`}
                >
                  {hud.stealthState}
                </span>
              </div>

              {/* Desktop-only Fullscreen button pinned to far right */}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label="Enter fullscreen"
                className="hidden min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-black bg-amar-gold px-3 py-1.5 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:order-3 sm:inline-flex"
              >
                <Maximize2 className="h-4 w-4" />
                <span>Fullscreen</span>
              </button>
            </div>
          </div>
        )}

        {/* 13x9 Top-Down Stealth Canvas Viewport */}
        <div
          className={`relative mx-auto flex w-full select-none touch-none items-center justify-center bg-[#0a1222] ${
            isFullscreen ? 'h-full w-full flex-1 overflow-hidden' : 'max-w-[780px]'
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (hud.status !== 'playing') return;
              e.preventDefault();
              engineRef.current?.handleCanvasTap(e.clientX, e.clientY);
            }}
            className={
              isFullscreen
                ? 'block max-h-full max-w-full aspect-[13/9] h-auto w-full cursor-pointer object-contain'
                : 'block aspect-[13/9] w-full cursor-pointer'
            }
            aria-label="Whistleblower top-down stealth canvas. Tap a floor tile to move or tap a printer to distract guards."
          />

          {/* Start Mission Briefing Overlay — Fixed full-viewport modal so mobile NEVER clips */}
          {hud.status === 'idle' && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-3 text-center sm:p-4">
              <div className="arcade-scanlines my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-xl border-4 border-amar-navy bg-white p-4 text-amar-navy shadow-brutal-lg dark:border-amar-gold dark:bg-amar-navy dark:text-white sm:p-6">
                <div className="mx-auto mb-2.5 h-14 w-14 overflow-hidden rounded-xl border-2 border-amar-green bg-amar-navy-deep shadow-brutal-sm">
                  <img
                    src="/assets/characters/whistleblower-agent.png"
                    alt="Agent Maya"
                    className="pixel-art h-full w-full object-cover"
                  />
                </div>
                <span className="inline-flex items-center gap-1 rounded border border-black bg-amar-green px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  <Shield className="h-3 w-3" />
                  3-FLOOR STEALTH OPS • 45s EACH
                </span>
                <h1 className="mt-2 font-heading text-2xl font-bold sm:text-3xl">
                  Whistle<span className="text-amar-gold">blower</span>
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-sm">
                  Guide <strong>Agent Maya</strong> past patrolling security &amp; wall-blocked CCTV
                  cones to deliver the Secret Audit File into the golden{' '}
                  <strong>MACC Drop-Box</strong>. Clear with 0 alarms for a{' '}
                  <strong>+200 Ghost Bonus</strong>!
                </p>
                <button
                  type="button"
                  onClick={handleStart}
                  className="mt-4 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-amar-gold px-6 py-2.5 font-heading text-sm font-bold uppercase tracking-wider text-amar-navy shadow-brutal transition hover:bg-amar-gold-light active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Begin Infiltration
                </button>
              </div>
            </div>
          )}

          {/* Floor Cleared Intermission Overlay — Fixed full-viewport modal so mobile NEVER clips */}
          {hud.status === 'level_clear' && hud.levelClearSummary && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-3 text-center sm:p-4">
              <div className="arcade-scanlines my-auto max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-xl border-4 border-amar-gold bg-amar-navy p-4 text-white shadow-brutal-lg sm:p-5">
                <span className="inline-flex items-center gap-1 rounded border border-black bg-amar-green px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  <Sparkles className="h-3 w-3" />
                  FILE DELIVERED!
                </span>
                <h2 className="mt-2 font-heading text-xl font-bold text-amar-gold">
                  {hud.levelClearSummary.levelName} Clear
                </h2>
                <div className="mt-3 space-y-1.5 rounded-lg border-2 border-amar-graphite bg-amar-navy-deep p-3 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-amar-silver/80">Floor Clear</span>
                    <span className="font-bold text-white">
                      +{hud.levelClearSummary.baseBonus}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-amar-silver/80">Time Bonus</span>
                    <span className="font-bold text-amar-gold">
                      +{hud.levelClearSummary.timeBonus}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-amar-silver/80">Ghost Bonus (0 Alarms)</span>
                    <span
                      className={`font-bold ${
                        hud.levelClearSummary.ghostBonus > 0
                          ? 'text-amar-green-bright'
                          : 'text-amar-silver/50'
                      }`}
                    >
                      +{hud.levelClearSummary.ghostBonus}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleNextLevel}
                  className="mt-4 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-amar-gold px-5 py-2 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                >
                  Next: {hud.levelClearSummary.nextLevelName} →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Control Deck: Translucent Floating Corner Controls in Fullscreen; Structured Bar in Normal Mode */}
        {isFullscreen ? (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-30 flex items-end justify-between gap-2">
            {/* Larger Translucent Floating D-Pad (Bottom-Left) for effortless thumb play */}
            <div
              className="pointer-events-auto grid shrink-0 grid-cols-3 gap-1.5"
              aria-label="Directional pad"
            >
              <div />
              <button
                type="button"
                onPointerDown={handleDpadDown('up')}
                onPointerUp={handleDpadUp}
                onPointerLeave={handleDpadUp}
                onPointerCancel={handleDpadUp}
                aria-label="Move up"
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-xl border border-white/35 bg-amar-navy/60 text-white/95 backdrop-blur-sm active:bg-amar-gold/90 active:text-amar-navy"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={handleDpadDown('left')}
                onPointerUp={handleDpadUp}
                onPointerLeave={handleDpadUp}
                onPointerCancel={handleDpadUp}
                aria-label="Move left"
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-xl border border-white/35 bg-amar-navy/60 text-white/95 backdrop-blur-sm active:bg-amar-gold/90 active:text-amar-navy"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onPointerDown={handleDpadDown('down')}
                onPointerUp={handleDpadUp}
                onPointerLeave={handleDpadUp}
                onPointerCancel={handleDpadUp}
                aria-label="Move down"
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-xl border border-white/35 bg-amar-navy/60 text-white/95 backdrop-blur-sm active:bg-amar-gold/90 active:text-amar-navy"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                onPointerDown={handleDpadDown('right')}
                onPointerUp={handleDpadUp}
                onPointerLeave={handleDpadUp}
                onPointerCancel={handleDpadUp}
                aria-label="Move right"
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-xl border border-white/35 bg-amar-navy/60 text-white/95 backdrop-blur-sm active:bg-amar-gold/90 active:text-amar-navy"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            {/* Instant Multi-Touch Floating Action Buttons (onPointerDown works simultaneously while holding D-Pad!) */}
            <div className="pointer-events-auto flex flex-col gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.activateDisguise();
                }}
                disabled={
                  hud.status !== 'playing' || hud.disguiseCharges <= 0 || hud.disguiseActive
                }
                className={`inline-flex min-h-[48px] min-w-[116px] cursor-pointer select-none touch-none items-center justify-center gap-1.5 rounded-xl border border-white/35 px-4 py-2 font-heading text-xs font-bold uppercase tracking-wider backdrop-blur-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                  hud.disguiseActive
                    ? 'bg-amar-green-bright/85 text-amar-navy'
                    : 'bg-amar-gold/80 text-amar-navy'
                }`}
              >
                <EyeOff className="h-4 w-4 shrink-0" />
                <span>
                  {hud.disguiseActive ? `${hud.disguiseTimeLeft}s` : `HIDE (${hud.disguiseCharges})`}
                </span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.interactNearbyPrinter();
                }}
                disabled={hud.status !== 'playing' || hud.printerActive}
                className={`inline-flex min-h-[48px] min-w-[116px] cursor-pointer select-none touch-none items-center justify-center gap-1.5 rounded-xl border border-white/35 px-4 py-2 font-heading text-xs font-bold uppercase tracking-wider backdrop-blur-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                  hud.printerActive
                    ? 'bg-sky-300/80 text-amar-navy'
                    : 'bg-sky-500/80 text-amar-navy'
                }`}
              >
                <Printer className="h-4 w-4 shrink-0" />
                <span>{hud.printerActive ? 'JAMMED ♪' : 'PRINTER'}</span>
              </button>
            </div>
          </div>
        ) : (
        <div className="border-t-4 border-amar-gold/50 bg-amar-navy px-2.5 py-2.5 text-white sm:px-4 sm:py-3">
          <div className="flex flex-col items-center justify-between gap-2.5 sm:flex-row sm:gap-3">
            {/* Bottom Left: Live Tactical Minimap (sm+) + Touch D-Pad */}
            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
              <div className="hidden flex-col items-center rounded-lg border-2 border-amar-gold/60 bg-amar-navy-deep p-1.5 shadow-brutal-sm md:flex">
                <span className="mb-1 inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-amar-gold">
                  <Radar className="h-3 w-3" />
                  RADAR
                </span>
                <canvas
                  ref={minimapRef}
                  className="pixel-art block h-[72px] w-[104px] rounded border border-amar-graphite"
                  aria-label="Live floor minimap"
                />
              </div>

              {/* Touch D-Pad */}
              <div className="grid shrink-0 grid-cols-3 gap-1" aria-label="Directional pad">
                <div />
                <button
                  type="button"
                  onPointerDown={handleDpadDown('up')}
                  onPointerUp={handleDpadUp}
                  onPointerLeave={handleDpadUp}
                  onPointerCancel={handleDpadUp}
                  aria-label="Move up"
                  className="flex h-11 w-11 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={handleDpadDown('left')}
                  onPointerUp={handleDpadUp}
                  onPointerLeave={handleDpadUp}
                  onPointerCancel={handleDpadUp}
                  aria-label="Move left"
                  className="flex h-11 w-11 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={handleDpadDown('down')}
                  onPointerUp={handleDpadUp}
                  onPointerLeave={handleDpadUp}
                  onPointerCancel={handleDpadUp}
                  aria-label="Move down"
                  className="flex h-11 w-11 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={handleDpadDown('right')}
                  onPointerUp={handleDpadUp}
                  onPointerLeave={handleDpadUp}
                  onPointerCancel={handleDpadUp}
                  aria-label="Move right"
                  className="flex h-11 w-11 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Mobile-only right-hand Action Stack right beside D-Pad (instant multi-touch onPointerDown!) */}
              <div className="flex flex-1 flex-col gap-1.5 sm:hidden">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    engineRef.current?.activateDisguise();
                  }}
                  disabled={
                    hud.status !== 'playing' || hud.disguiseCharges <= 0 || hud.disguiseActive
                  }
                  className={`inline-flex min-h-[46px] w-full cursor-pointer select-none touch-none items-center justify-center gap-1.5 rounded-lg border-2 border-black px-3 py-2 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${
                    hud.disguiseActive
                      ? 'bg-amar-green-bright text-amar-navy'
                      : 'bg-amar-gold text-amar-navy'
                  }`}
                >
                  <EyeOff className="h-4 w-4 shrink-0" />
                  <span>
                    {hud.disguiseActive
                      ? `HIDDEN (${hud.disguiseTimeLeft}s)`
                      : `HIDE (${hud.disguiseCharges}×)`}
                  </span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    engineRef.current?.interactNearbyPrinter();
                  }}
                  disabled={hud.status !== 'playing' || hud.printerActive}
                  className={`inline-flex min-h-[44px] w-full cursor-pointer select-none touch-none items-center justify-center gap-1.5 rounded-lg border-2 border-black px-3 py-2 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${
                    hud.printerActive ? 'bg-sky-300 text-amar-navy' : 'bg-sky-500 text-amar-navy'
                  }`}
                >
                  <Printer className="h-4 w-4 shrink-0" />
                  <span>{hud.printerActive ? 'JAMMED ♪' : 'JAM PRINTER'}</span>
                </button>
              </div>
            </div>

            {/* Bottom Center: Mission Objective */}
            <div className="hidden max-w-xs text-left sm:block">
              <p className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-amar-gold">
                <Target className="h-3.5 w-3.5" />
                Current Objective
              </p>
              <p className="mt-0.5 font-heading text-xs font-bold text-white sm:text-sm">
                {hud.objective}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-amar-silver/75">{hud.levelTip}</p>
            </div>

            {/* Bottom Right (Desktop sm+): HIDE [SPACE] & JAM PRINTER [E] */}
            <div className="hidden gap-2 sm:flex sm:flex-col">
              <button
                type="button"
                onClick={() => engineRef.current?.activateDisguise()}
                disabled={
                  hud.status !== 'playing' || hud.disguiseCharges <= 0 || hud.disguiseActive
                }
                className={`inline-flex min-h-[46px] cursor-pointer select-none touch-manipulation items-center justify-center gap-1.5 rounded-lg border-2 border-black px-3.5 py-2 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${
                  hud.disguiseActive
                    ? 'bg-amar-green-bright text-amar-navy'
                    : 'bg-amar-gold text-amar-navy hover:bg-amar-gold-light'
                }`}
              >
                <EyeOff className="h-4 w-4 shrink-0" />
                <span>
                  {hud.disguiseActive
                    ? `HIDDEN (${hud.disguiseTimeLeft}s)`
                    : `HIDE [SPACE] (${hud.disguiseCharges}×)`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.interactNearbyPrinter()}
                disabled={hud.status !== 'playing' || hud.printerActive}
                className={`inline-flex min-h-[44px] cursor-pointer select-none touch-manipulation items-center justify-center gap-1.5 rounded-lg border-2 border-black px-3.5 py-2 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${
                  hud.printerActive
                    ? 'bg-sky-300 text-amar-navy'
                    : 'bg-sky-500 text-amar-navy hover:bg-sky-400'
                }`}
              >
                <Printer className="h-4 w-4 shrink-0" />
                <span>{hud.printerActive ? 'PRINTER JAMMED ♪' : 'JAM PRINTER [E]'}</span>
              </button>
            </div>
          </div>
        </div>
        )}

        <ResultCard
          isOpen={Boolean(gameOverResult)}
          game="whistleblower"
          gameTitle={
            gameOverResult?.reason === 'cleared'
              ? 'Whistleblower • Mission Clear!'
              : gameOverResult?.reason === 'time'
                ? 'Whistleblower • Time Up!'
                : 'Whistleblower • Cover Blown!'
          }
          score={gameOverResult?.score ?? 0}
          rankTitle={rankInfo?.title}
          subtitle={rankInfo?.tagline}
          stats={
            gameOverResult
              ? [
                  {
                    label: 'Floors Cleared',
                    value: `${gameOverResult.levelsCleared} / ${gameOverResult.totalLevels}`,
                  },
                  {
                    label: 'Alarms Triggered',
                    value: `${gameOverResult.totalAlarms} (${gameOverResult.totalAlarms === 0 ? 'GHOST!' : 'DETECTED'})`,
                  },
                ]
              : []
          }
          onPlayAgain={handleStart}
        />
      </section>
    </main>
  );
}
