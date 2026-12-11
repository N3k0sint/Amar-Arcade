'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Crosshair,
  Heart,
  HelpCircle,
  Maximize2,
  Minimize2,
  Play,
  RotateCw,
  ShieldAlert,
} from 'lucide-react';
import ResultCard from '@/components/ResultCard';
import {
  playClick,
  playDamage,
  playError,
  playHitmarker,
  playLaser,
  playReload,
  playWin,
} from '@/lib/sound';
import {
  createAuditDoomEngine,
  KILLS_PER_WAVE,
  MAX_AMMO,
  MAX_HEARTS,
} from './doomEngine';

function getDoomRank(score) {
  if (score >= 2200) {
    return {
      title: 'Doomsday Chief Auditor',
      tagline: 'Rip and audit—until every bribe is busted!',
    };
  }
  if (score >= 1300) {
    return {
      title: 'Elite Compliance Marksman',
      tagline: 'Deadeye accuracy and zero friendly fire!',
    };
  }
  if (score >= 600) {
    return {
      title: 'Corridor Enforcer',
      tagline: 'Solid trigger discipline—watch out for 2-hit Shady Bosses!',
    };
  }
  return {
    title: 'Cadet Scanner Op',
    tagline: 'Remember to reload [R] and hold fire on Whistleblowers!',
  };
}

function AuditorFacePortrait({ face = 'normal' }) {
  const ringStyle =
    face === 'hurt'
      ? 'border-amar-red-bright bg-amar-red/40'
      : face === 'shocked'
        ? 'border-amar-gold bg-amar-gold/30'
        : face === 'smirk'
          ? 'border-amar-green-bright bg-amar-green/35'
          : 'border-amar-gold/80 bg-amar-navy-deep';

  const statusTag =
    face === 'hurt'
      ? { text: 'HURT', cls: 'bg-amar-red text-white' }
      : face === 'shocked'
        ? { text: 'ALLY!', cls: 'bg-amar-gold text-amar-navy' }
        : face === 'smirk'
          ? { text: 'HOT!', cls: 'bg-amar-green text-white' }
          : null;

  return (
    <div
      className={`relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 shadow-brutal-sm transition-colors sm:h-16 sm:w-16 ${ringStyle}`}
      title={`Agent AMAR Status: ${face.toUpperCase()}`}
    >
      <img
        src="/assets/characters/agent-amar.jpg"
        alt={`Agent AMAR (${face})`}
        className={`pixel-art h-full w-full object-cover transition-transform ${
          face === 'hurt' ? 'scale-105 brightness-90 saturate-150' : ''
        }`}
      />
      {face === 'hurt' && (
        <div className="pointer-events-none absolute inset-0 bg-amar-red/35" />
      )}
      {statusTag && (
        <span
          className={`absolute bottom-0 inset-x-0 text-center font-mono text-[9px] font-extrabold uppercase leading-tight ${statusTag.cls}`}
        >
          {statusTag.text}
        </span>
      )}
    </div>
  );
}

export default function AuditDoomPage() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  const [hud, setHud] = useState({
    status: 'idle',
    score: 0,
    ammo: MAX_AMMO,
    hearts: MAX_HEARTS,
    elapsedSec: 0,
    wave: 1,
    bustedCount: 0,
    streak: 0,
    reloading: false,
    reloadProgress: 0,
    face: 'normal',
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [gameOverResult, setGameOverResult] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = createAuditDoomEngine(canvas, {
      onHudUpdate: (next) => setHud(next),
      onShoot: () => playLaser(),
      onReload: () => playReload(),
      onHitmarker: () => playHitmarker(),
      onCivilianHit: () => playError(),
      onEmpty: () => playError(),
      onDamage: () => playDamage(),
      onGameOver: (summary) => {
        if (summary.reason === 'time' && summary.score >= 600) {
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
        // CSS fallback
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

  const handleStart = useCallback(() => {
    playClick();
    setGameOverResult(null);
    engineRef.current?.start();
  }, []);

  const handleReload = useCallback(() => {
    engineRef.current?.reload();
  }, []);

  // Keyboard: R to reload, Escape to exit CSS fullscreen
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      if (e.code === 'KeyR' && !e.repeat) {
        e.preventDefault();
        engineRef.current?.reload();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const handleCanvasPointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    engineRef.current?.setAimFromClient(e.clientX, e.clientY, true);
  };

  const handleCanvasPointerLeave = () => {
    engineRef.current?.hideCrosshair();
  };

  const handleCanvasPointerDown = (e) => {
    if (hud.status !== 'running' || gameOverResult) return;
    if (e.button === 2) {
      e.preventDefault();
      engineRef.current?.reload();
      return;
    }
    e.preventDefault();
    engineRef.current?.shootAtClient(e.clientX, e.clientY);
  };

  const rankInfo = gameOverResult ? getDoomRank(gameOverResult.score) : null;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6">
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
            How to Play — Audit Doom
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
              • <strong>Combat Waves:</strong> No timer! Survive with 3 Integrity Hearts—every{' '}
              <strong>{KILLS_PER_WAVE} busts</strong> advances the wave. Watch for the{' '}
              <strong>Godfather Boss</strong> (Wave 3+, 2-Hit, +300) and the{' '}
              <strong>Syndicate Mastermind</strong> (Wave 5+, 3-Hit, +500)!
            </li>
            <li>
              • <strong>Hold Fire:</strong> Do NOT shoot green-badged <strong>Whistleblowers</strong> or{' '}
              <strong>Interns</strong> (-150 pts &amp; resets streak)!
            </li>
            <li>
              • <strong>Reload:</strong> Press <code className="font-mono">R</code>, Right-Click, or tap the{' '}
              <strong>RELOAD</strong> button when your 6-shot clip runs dry.
            </li>
          </ul>
        )}
      </section>

      {/* Main AMAR Doom Cabinet Frame */}
      <section
        ref={stageRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col bg-slate-950'
            : 'relative overflow-hidden rounded-xl border-4 border-amar-navy bg-amar-navy-deep shadow-brutal-lg dark:border-amar-gold'
        }
      >
        {/* Top Bezel Bar: Compact Floating Translucent Overlay in Fullscreen; Solid Bezel in Normal Mode */}
        {isFullscreen ? (
          <div className="pointer-events-none absolute inset-x-2.5 top-2 z-30 flex items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-2 rounded-lg border border-amar-gold/50 bg-amar-navy/65 px-2.5 py-1 font-mono text-xs font-bold backdrop-blur-sm">
              <span className="text-amar-gold">W{hud.wave}</span>
              <span className="text-white">{hud.score.toLocaleString()}</span>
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
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label="Exit fullscreen"
              className="pointer-events-auto inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-black/60 bg-amar-gold/85 px-2.5 py-1 font-heading text-[11px] font-bold uppercase text-amar-navy backdrop-blur-sm transition hover:bg-amar-gold active:scale-95"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Exit</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 border-b-4 border-amar-navy bg-amar-navy px-3 py-2 text-white dark:border-amar-gold/50">
            <div className="flex min-w-0 items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              <Crosshair className="h-4 w-4 shrink-0 text-amar-green-bright" />
              <span className="truncate text-amar-gold">WAVE {hud.wave}</span>
              <span className="rounded border border-amar-graphite bg-amar-navy-deep px-2 py-0.5 text-[11px] font-bold text-amar-green-bright">
                {hud.bustedCount} BUSTED
              </span>
              <span className="hidden rounded border border-amar-graphite bg-amar-navy-deep px-2 py-0.5 text-[11px] font-bold text-white sm:inline">
                {hud.elapsedSec}s
              </span>
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label="Enter fullscreen"
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-black bg-amar-gold px-3 py-1.5 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              <Maximize2 className="h-4 w-4" />
              <span>Fullscreen</span>
            </button>
          </div>
        )}

        {/* First-Person Corridor Canvas Viewport */}
        <div
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          onPointerDown={handleCanvasPointerDown}
          onContextMenu={(e) => e.preventDefault()}
          className={`relative w-full select-none touch-none overflow-hidden bg-slate-950 ${
            hud.status === 'running' ? 'sm:cursor-none' : 'cursor-pointer'
          } ${isFullscreen ? 'h-full min-h-0 flex-1' : 'h-[310px] sm:h-auto sm:aspect-[900/460]'}`}
          role="application"
          aria-label="Audit Doom first-person corridor canvas. Click or tap targets to shoot."
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Start Overlay when Idle */}
          {hud.status === 'idle' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-amar-navy-deep/80 p-3 text-center sm:p-4">
              <div className="arcade-scanlines my-auto w-full max-w-md rounded-xl border-4 border-amar-navy bg-white p-4 text-amar-navy shadow-brutal-lg dark:border-amar-gold dark:bg-amar-navy dark:text-white sm:p-6">
                <div className="mb-3 flex items-center justify-center gap-3">
                  <div className="h-12 w-12 overflow-hidden rounded-lg border-2 border-amar-green bg-amar-navy-deep shadow-brutal-sm">
                    <img
                      src="/assets/characters/agent-amar.jpg"
                      alt="Agent AMAR"
                      className="pixel-art h-full w-full object-cover"
                    />
                  </div>
                  <span className="font-arcade text-[10px] text-amar-gold">VS</span>
                  <div className="h-12 w-12 overflow-hidden rounded-lg border-2 border-amar-red bg-amar-navy-deep shadow-brutal-sm">
                    <img
                      src="/assets/characters/the-corruptor.jpg"
                      alt="The Corruptor"
                      className="pixel-art h-full w-full object-cover"
                    />
                  </div>
                </div>
                <span className="inline-block rounded border border-black bg-amar-red px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  ENDLESS WAVE COMBAT • 3 HEARTS
                </span>
                <h1 className="mt-2 font-heading text-2xl font-bold sm:text-3xl">
                  Audit <span className="text-amar-gold">Doom</span>
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-sm">
                  No timer—pure combat survival! Bust Drones (+100), Contractors (+150), Godfather
                  Boss (W3+, +300), and Syndicate Mastermind (W5+, 3-Hit, +500). Hold fire on Allies!
                </p>
                <button
                  type="button"
                  onClick={handleStart}
                  className="mt-4 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-amar-gold px-6 py-2.5 font-heading text-sm font-bold uppercase tracking-wider text-amar-navy shadow-brutal transition hover:bg-amar-gold-light active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Lock &amp; Load
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom HUD: Translucent Floating Ammo + Reload in Fullscreen; Structured Doom Bar in Normal Mode */}
        {isFullscreen ? (
          <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-30 flex items-end justify-end gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-amar-navy/65 px-2.5 py-2 backdrop-blur-sm">
              <span className="font-mono text-[11px] font-bold text-white">
                {hud.ammo}/{MAX_AMMO}
              </span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: MAX_AMMO }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-3 w-2 rounded-sm border border-black/70 ${
                      i < hud.ammo ? 'bg-amar-green-bright' : 'bg-amar-graphite/60'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleReload}
              onPointerDown={(e) => {
                if (e.pointerType === 'touch') {
                  e.preventDefault();
                  handleReload();
                }
              }}
              disabled={hud.status !== 'running' || hud.reloading || hud.ammo >= MAX_AMMO}
              className={`pointer-events-auto inline-flex min-h-[44px] cursor-pointer select-none touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-white/35 px-3.5 py-2 font-heading text-xs font-bold uppercase tracking-wider backdrop-blur-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${
                hud.ammo === 0 && !hud.reloading
                  ? 'animate-pulse bg-amar-red/85 text-white'
                  : hud.reloading
                    ? 'bg-amar-gold/80 text-amar-navy'
                    : 'bg-amar-green/75 text-white'
              }`}
            >
              <RotateCw className={`h-4 w-4 shrink-0 ${hud.reloading ? 'animate-spin' : ''}`} />
              <span>{hud.reloading ? '...' : 'Reload'}</span>
            </button>
          </div>
        ) : (
        <div className="flex flex-col gap-2 border-t-4 border-amar-gold/60 bg-amar-navy px-2.5 py-2.5 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
          {/* Row 1 (Mobile) / Left+Center (Desktop): Score + Agent AMAR Portrait & Hearts */}
          <div className="flex items-center justify-between gap-2.5 sm:flex-1 sm:justify-start sm:gap-4">
            <div className="min-w-[104px] flex-1 rounded-lg border-2 border-amar-graphite bg-amar-navy-deep px-2.5 py-1.5 sm:max-w-[170px] sm:flex-initial">
              <p className="font-mono text-[9px] font-bold uppercase text-amar-silver/70 sm:text-[10px]">
                SCORE {hud.streak >= 3 ? `• ${hud.streak}×` : ''}
              </p>
              <p className="truncate font-mono text-lg font-bold text-amar-gold sm:text-2xl">
                {hud.score.toLocaleString()}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <AuditorFacePortrait face={hud.face} />
              <div className="flex flex-col items-start">
                <span className="font-mono text-[9px] font-bold uppercase text-amar-silver/70 sm:text-[10px]">
                  INTEGRITY
                </span>
                <div className="mt-1 flex items-center gap-1">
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
              </div>
            </div>
          </div>

          {/* Row 2 (Mobile) / Right (Desktop): Visual Ammo Cells + Instant Responsive RELOAD Button */}
          <div className="flex items-center justify-between gap-2 sm:shrink-0 sm:justify-end sm:gap-2.5">
            <div className="flex items-center gap-2 rounded-lg border-2 border-amar-graphite bg-amar-navy-deep px-2.5 py-2 sm:flex-col sm:items-start sm:gap-1 sm:py-1.5">
              <p className="font-mono text-[10px] font-bold uppercase text-amar-silver/75">
                AMMO <span className="text-white">{hud.ammo}/{MAX_AMMO}</span>
              </p>
              <div className="flex items-center gap-1">
                {Array.from({ length: MAX_AMMO }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-3.5 w-2.5 rounded-sm border border-black ${
                      i < hud.ammo ? 'bg-amar-green-bright' : 'bg-amar-graphite'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleReload}
              onPointerDown={(e) => {
                if (e.pointerType === 'touch') {
                  e.preventDefault();
                  handleReload();
                }
              }}
              disabled={hud.status !== 'running' || hud.reloading || hud.ammo >= MAX_AMMO}
              className={`inline-flex min-h-[48px] flex-1 cursor-pointer select-none touch-manipulation items-center justify-center gap-1.5 rounded-lg border-2 border-black px-3 py-2 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-55 sm:flex-initial sm:px-4 ${
                hud.ammo === 0 && !hud.reloading
                  ? 'animate-pulse bg-amar-red text-white'
                  : hud.reloading
                    ? 'bg-amar-gold text-amar-navy'
                    : 'bg-amar-green text-white hover:bg-amar-green-bright'
              }`}
            >
              <RotateCw className={`h-4 w-4 shrink-0 ${hud.reloading ? 'animate-spin' : ''}`} />
              <span className="whitespace-nowrap">
                {hud.reloading ? 'Reloading...' : 'Reload'}
              </span>
            </button>
          </div>
        </div>
        )}

        {/* ResultCard -> submits to Turso SQLite with game="approve_reject" */}
        <ResultCard
          isOpen={Boolean(gameOverResult)}
          game="approve_reject"
          gameTitle={
            gameOverResult?.reason === 'hearts'
              ? 'Integrity Breached!'
              : 'Audit Doom • Sector Clear'
          }
          score={gameOverResult?.score ?? 0}
          rankTitle={rankInfo?.title}
          subtitle={rankInfo?.tagline}
          stats={
            gameOverResult
              ? [
                  {
                    label: 'Targets Busted',
                    value: `${gameOverResult.bustedCount} (${gameOverResult.accuracy}%)`,
                  },
                  {
                    label: 'Wave / Best Streak',
                    value: `W${gameOverResult.waveReached} • ${gameOverResult.bestStreak}×`,
                  },
                ]
              : []
          }
          onPlayAgain={handleStart}
        />
      </section>

      {/* Quick Target Guide Strip */}
      <section className="rounded-xl border-2 border-black bg-[#fdfbf4] p-3.5 shadow-brutal-sm dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
            <Crosshair className="h-3.5 w-3.5" />
            Drone +100 • Contractor +150 • Godfather (W3+) +300 • Mastermind (W5+, 3-Hit) +500
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <ShieldAlert className="h-3.5 w-3.5" />
            Hold Fire on Whistleblowers &amp; Interns (-150)
          </span>
        </div>
      </section>
    </main>
  );
}
