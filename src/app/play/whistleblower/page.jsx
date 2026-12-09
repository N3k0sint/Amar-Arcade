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
  Play,
  Printer,
  Shield,
  Sparkles,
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
      tagline: 'Slipped past every CCTV and exposed the Executive Penthouse!',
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
    tagline: 'Hug cubicle corners, jam Printers, and pop [HIDE] when spotted!',
  };
}

export default function WhistleblowerPage() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  const [hud, setHud] = useState({
    status: 'idle',
    levelNumber: 1,
    totalLevels: WHISTLEBLOWER_LEVELS.length,
    levelName: WHISTLEBLOWER_LEVELS[0].name,
    levelSubtitle: WHISTLEBLOWER_LEVELS[0].subtitle,
    levelTip: WHISTLEBLOWER_LEVELS[0].tip,
    timeLeft: LEVEL_TIME_LIMIT,
    hearts: MAX_HEARTS,
    score: 0,
    hasKeycard: false,
    disguiseCharges: 1,
    disguiseActive: false,
    disguiseTimeLeft: 0,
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

    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Desktop keyboard controls: WASD / Arrows, Space = File Disguise, E = Printer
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
        engineRef.current?.setHeldDir(dir);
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
        engineRef.current?.setHeldDir(null);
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

  const handleDpadDown = (dir) => (e) => {
    e.preventDefault();
    engineRef.current?.setHeldDir(dir);
  };

  const handleDpadUp = (e) => {
    e.preventDefault();
    engineRef.current?.setHeldDir(null);
  };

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
            How to Play — Whistleblower (GBA Stealth)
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
              • <strong>Move:</strong> Use <code className="font-mono">WASD</code> / Arrow Keys,
              the GBA <strong>D-Pad</strong> below, or <strong>tap any floor tile</strong> to
              sneak around cubicle corners to the golden <strong>MACC Drop-Box</strong>.
            </li>
            <li>
              • <strong>Wall-Blocked Cones &amp; 0.4s Grace:</strong> Walls block red vision cones.
              If a guard flashes <strong>!</strong>, step back behind cover within 0.4s to escape
              cleanly!
            </li>
            <li>
              • <strong>File Stack Disguise ([HIDE] / Space):</strong> 1× per floor—disguises you
              as a stack of office folders for 2.5s so bosses walk right past you.
            </li>
            <li>
              • <strong>Printer Distraction:</strong> Tap a blue/grey <strong>Printer</strong> tile
              (or press <code className="font-mono">E</code>) to jam &amp; beep it, luring the
              nearest boss away for 3s!
            </li>
          </ul>
        )}
      </section>

      {/* Main GBA Stealth Cabinet */}
      <section className="relative overflow-hidden rounded-xl border-4 border-amar-navy bg-amar-navy-deep shadow-brutal-lg dark:border-amar-gold">
        {/* Top GBA Status HUD */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-4 border-amar-navy bg-amar-navy px-3 py-2.5 text-white dark:border-amar-gold/50 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="rounded border-2 border-black bg-amar-gold px-2 py-0.5 font-mono text-[11px] font-extrabold uppercase text-amar-navy">
              LVL {hud.levelNumber}/{hud.totalLevels}
            </span>
            <span className="truncate font-heading text-xs font-bold text-white sm:text-sm">
              {hud.levelName}
            </span>
            {hud.hasKeycard && (
              <span className="inline-flex items-center gap-1 rounded border border-amar-gold bg-amar-gold/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amar-gold">
                <KeyRound className="h-3 w-3" />
                KEY
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Integrity Hearts */}
            <div className="flex items-center gap-1" aria-label={`Integrity hearts: ${hud.hearts}`}>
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

            {/* 45s Countdown */}
            <span
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-xs font-bold ${
                hud.timeLeft <= 10
                  ? 'animate-pulse border-amar-red-bright bg-amar-red text-white'
                  : 'border-amar-graphite bg-amar-navy-deep text-amar-silver'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {hud.timeLeft}s
            </span>

            {/* Total Score */}
            <span className="font-mono text-sm font-bold text-amar-gold sm:text-base">
              {hud.score.toLocaleString()} PTS
            </span>
          </div>
        </div>

        {/* 13x9 GBA Top-Down Stealth Canvas Viewport */}
        <div className="relative mx-auto w-full max-w-[780px] select-none touch-none bg-[#0a1222]">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (hud.status !== 'playing') return;
              e.preventDefault();
              engineRef.current?.handleCanvasTap(e.clientX, e.clientY);
            }}
            className="block aspect-[13/9] w-full cursor-pointer"
            aria-label="Whistleblower stealth grid canvas. Tap a tile to move or tap a printer to distract guards."
          />

          {/* Start Mission Briefing Overlay */}
          {hud.status === 'idle' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-amar-navy-deep/85 p-3 text-center sm:p-4">
              <div className="arcade-scanlines my-auto w-full max-w-md rounded-xl border-4 border-amar-navy bg-white p-4 text-amar-navy shadow-brutal-lg dark:border-amar-gold dark:bg-amar-navy dark:text-white sm:p-6">
                <div className="mx-auto mb-2.5 h-14 w-14 overflow-hidden rounded-xl border-2 border-amar-green bg-amar-navy-deep shadow-brutal-sm">
                  <img
                    src="/assets/characters/whistleblower-agent.png"
                    alt="Agent Maya - Whistleblower"
                    className="pixel-art h-full w-full object-cover"
                  />
                </div>
                <span className="inline-flex items-center gap-1 rounded border border-black bg-amar-green px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  <Shield className="h-3 w-3" />
                  GBA STEALTH OPS • 3 FLOORS • 45s EACH
                </span>
                <h1 className="mt-2 font-heading text-2xl font-bold sm:text-3xl">
                  Whistle<span className="text-amar-gold">blower</span>
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-sm">
                  Sneak past patrolling bosses &amp; CCTV cones to drop the Secret Audit File into
                  the golden <strong>MACC Drop-Box</strong>. Clear with 0 alarms for a{' '}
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

          {/* Floor Cleared Intermission Overlay */}
          {hud.status === 'level_clear' && hud.levelClearSummary && (
            <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-amar-navy-deep/85 p-3 text-center">
              <div className="arcade-scanlines my-auto w-full max-w-sm rounded-xl border-4 border-amar-gold bg-amar-navy p-4 text-white shadow-brutal-lg sm:p-5">
                <span className="inline-flex items-center gap-1 rounded border border-black bg-amar-green px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  <Sparkles className="h-3 w-3" />
                  FILE DELIVERED!
                </span>
                <h2 className="mt-2 font-heading text-xl font-bold text-amar-gold">
                  {hud.levelClearSummary.levelName} Clear
                </h2>
                <div className="mt-3 space-y-1.5 rounded-lg border-2 border-amar-graphite bg-amar-navy-deep p-3 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-amar-silver/80">Level Clear</span>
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

        {/* GBA Controls Deck: D-Pad + [HIDE] File Disguise + [PRINTER] Distraction */}
        <div className="border-t-4 border-amar-gold/50 bg-amar-navy px-3 py-3 text-white sm:px-5">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            {/* Left: GBA Cross D-Pad */}
            <div className="grid grid-cols-3 gap-1.5" aria-label="GBA directional pad">
              <div />
              <button
                type="button"
                onPointerDown={handleDpadDown('up')}
                onPointerUp={handleDpadUp}
                onPointerLeave={handleDpadUp}
                onPointerCancel={handleDpadUp}
                aria-label="Move up"
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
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
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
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
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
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
                className="flex h-12 w-12 cursor-pointer select-none touch-none items-center justify-center rounded-lg border-2 border-black bg-amar-graphite text-white shadow-brutal-sm active:translate-y-[1px] active:bg-amar-gold active:text-amar-navy"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            {/* Center: Current Floor Objective Tip */}
            <div className="max-w-xs text-center sm:text-left">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amar-gold">
                Tactical Intel
              </p>
              <p className="mt-0.5 text-xs leading-snug text-amar-silver/90">{hud.levelTip}</p>
            </div>

            {/* Right: [HIDE] File Disguise & [PRINTER] Buttons */}
            <div className="flex w-full gap-2 sm:w-auto sm:flex-col">
              <button
                type="button"
                onClick={() => engineRef.current?.activateDisguise()}
                disabled={
                  hud.status !== 'playing' || hud.disguiseCharges <= 0 || hud.disguiseActive
                }
                className={`inline-flex min-h-[48px] flex-1 cursor-pointer select-none touch-manipulation items-center justify-center gap-2 rounded-lg border-2 border-black px-4 py-2 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${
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
                disabled={hud.status !== 'playing'}
                className="inline-flex min-h-[44px] flex-1 cursor-pointer select-none touch-manipulation items-center justify-center gap-2 rounded-lg border-2 border-black bg-sky-500 px-4 py-2 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-sky-400 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Printer className="h-4 w-4 shrink-0" />
                <span>JAM PRINTER [E]</span>
              </button>
            </div>
          </div>
        </div>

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
