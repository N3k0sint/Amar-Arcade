'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  FileCheck2,
  Gauge,
  HelpCircle,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Sparkles,
  Trophy,
} from 'lucide-react';
import ResultCard from '@/components/ResultCard';
import { playClick, playCollect, playError } from '@/lib/sound';
import { createAuditRunEngine } from './gameEngine';

function getAuditRunRank(score) {
  if (score >= 1000) {
    return {
      title: 'Untouchable Legend',
      tagline: 'Not a single bribe or shady tender could touch you!',
    };
  }
  if (score >= 500) {
    return {
      title: 'Certified Whistleblower',
      tagline: 'Lightning reflexes and spotless campus integrity!',
    };
  }
  if (score >= 200) {
    return {
      title: 'Sharp Inspector',
      tagline: 'Good eyes on those red flags—keep pushing for 500+!',
    };
  }
  return {
    title: 'Intern Auditor',
    tagline: 'Watch for brown envelopes and duck under shady deals!',
  };
}

export default function AuditRunPage() {
  const stageContainerRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  const [hud, setHud] = useState({
    score: 0,
    speedLevel: 1,
    collectibles: 0,
    obstaclesDodged: 0,
    status: 'idle',
  });
  const [sessionBest, setSessionBest] = useState(0);
  const [isDuckPressed, setIsDuckPressed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [gameOverResult, setGameOverResult] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = createAuditRunEngine(canvas, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
      },
      onJump: () => {
        playClick();
      },
      onCollect: () => {
        playCollect();
      },
      onCrash: () => {
        playError();
      },
      onGameOver: (summary) => {
        setSessionBest((prev) => Math.max(prev, summary.score));
        setIsDuckPressed(false);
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
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, [isFullscreen]);

  const handleToggleFullscreen = useCallback(async () => {
    playClick();
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (stageContainerRef.current?.requestFullscreen) {
          await stageContainerRef.current.requestFullscreen();
        }
        if (window.screen?.orientation?.lock) {
          await window.screen.orientation.lock('landscape').catch(() => {});
        }
      } catch {
        // Fallback to CSS full-viewport overlay
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
        if (window.screen?.orientation?.unlock) {
          window.screen.orientation.unlock();
        }
      } catch {
        // Ignore if native fullscreen wasn't active
      }
    }
  }, [isFullscreen]);

  const handleRestart = useCallback(() => {
    setGameOverResult(null);
    setIsDuckPressed(false);
    engineRef.current?.reset();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      if (gameOverResult) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) {
          engineRef.current?.jump();
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setIsDuckPressed(true);
        engineRef.current?.setDuck(true);
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setIsDuckPressed(false);
        engineRef.current?.setDuck(false);
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameOverResult, isFullscreen]);

  const handleCanvasPointerDown = (e) => {
    if (gameOverResult) return;
    e.preventDefault();
    engineRef.current?.jump();
  };

  const handleJumpButtonDown = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (gameOverResult) return;
    engineRef.current?.jump();
  };

  const handleDuckDown = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (gameOverResult) return;
    setIsDuckPressed(true);
    engineRef.current?.setDuck(true);
  };

  const handleDuckUp = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setIsDuckPressed(false);
    engineRef.current?.setDuck(false);
  };

  const rankInfo = gameOverResult ? getAuditRunRank(gameOverResult.score) : null;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-4 sm:px-6 sm:py-7">
      {/* Collapsible How to Play Tip */}
      <section className="rounded-xl border border-emerald-500/25 bg-slate-900/80">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHowToPlay((prev) => !prev);
          }}
          aria-expanded={showHowToPlay}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-emerald-300 transition hover:bg-slate-800/60 sm:text-sm"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0" />
            How to Play — Audit Run
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${
              showHowToPlay ? 'rotate-180' : ''
            }`}
          />
        </button>
        {showHowToPlay && (
          <ul className="space-y-1.5 border-t border-slate-800 px-4 py-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
            <li>
              • <strong>Jump:</strong> Press <code className="text-emerald-300">Space</code> /{' '}
              <code className="text-emerald-300">↑</code>, tap the canvas, or press{' '}
              <strong>JUMP</strong> to leap over Bribe Envelopes and Fake Tenders.
            </li>
            <li>
              • <strong>Duck / Slide:</strong> Hold <code className="text-amber-300">↓</code> or
              press <strong>DUCK</strong> to slide under mid-air Shady Deals.
            </li>
            <li>
              • <strong>Score Big:</strong> Grab <strong>Truth Files</strong> &amp;{' '}
              <strong>Integrity Stars</strong> (+50 pts). Speed ramps up every 10 seconds, and your
              best score syncs to the campus leaderboard!
            </li>
          </ul>
        )}
      </section>

      {/* Top Game HUD */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Score
          </p>
          <p className="mt-1 truncate font-arcade text-base font-bold text-amber-400 sm:text-lg">
            {hud.score.toLocaleString()}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Trophy className="h-3 w-3 shrink-0 text-amber-400" />
            Session Best
          </p>
          <p className="mt-1 truncate font-mono text-lg font-bold text-slate-100">
            {Math.max(sessionBest, hud.score).toLocaleString()}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Gauge className="h-3 w-3 shrink-0 text-emerald-400" />
            Speed Tier
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-emerald-400">
            LVL {hud.speedLevel}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <FileCheck2 className="h-3 w-3 shrink-0 text-emerald-400" />
            Evidence (+50)
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-emerald-300">
            {hud.collectibles}
          </p>
        </div>
      </section>

      {/* Responsive & Fullscreen-Capable Game Stage */}
      <section
        ref={stageContainerRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col bg-slate-950 p-2.5 sm:p-4'
            : 'relative overflow-hidden rounded-2xl border border-emerald-500/35 bg-slate-950 shadow-[0_0_40px_rgba(16,185,129,0.14)]'
        }
      >
        {/* Stage Top Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-900/90 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] text-slate-300">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                hud.status === 'running'
                  ? 'animate-pulse bg-emerald-400'
                  : hud.status === 'gameover'
                    ? 'bg-rose-500'
                    : 'bg-amber-400'
              }`}
            />
            <span className="truncate">
              {hud.status === 'running'
                ? 'AUDIT IN PROGRESS'
                : hud.status === 'gameover'
                  ? 'CORRUPTION HIT!'
                  : 'READY TO RUN'}
            </span>
          </div>

          {isFullscreen && (
            <div className="flex items-center gap-3 font-mono text-xs sm:text-sm">
              <span className="font-bold text-amber-400">
                SCORE: {hud.score.toLocaleString()}
              </span>
              <span className="hidden text-emerald-400 sm:inline">
                LVL {hud.speedLevel}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen mode' : 'Enter fullscreen mode'}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-emerald-300 transition hover:bg-emerald-500/25"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                <span>Exit</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                <span>Fullscreen</span>
              </>
            )}
          </button>
        </div>

        {/* Canvas Viewport */}
        <div
          onPointerDown={handleCanvasPointerDown}
          className={`relative w-full cursor-pointer select-none touch-none ${
            isFullscreen ? 'min-h-0 flex-1' : 'h-[260px] sm:h-auto sm:aspect-[5/2]'
          }`}
          role="application"
          aria-label="Audit Run game canvas. Tap or press Space to jump."
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Corner DUCK button for desktop/tablet touch users */}
          {!isFullscreen && (
            <button
              type="button"
              onPointerDown={handleDuckDown}
              onPointerUp={handleDuckUp}
              onPointerLeave={handleDuckUp}
              onPointerCancel={handleDuckUp}
              aria-label="Hold to duck or slide"
              className={`absolute bottom-3 right-3 z-20 hidden min-h-[48px] min-w-[96px] select-none touch-none items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider shadow-lg backdrop-blur-sm transition sm:inline-flex ${
                isDuckPressed
                  ? 'scale-95 border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-emerald-400/50 bg-slate-900/80 text-emerald-300 hover:bg-slate-800/90'
              }`}
            >
              <ArrowDown className="h-4 w-4" />
              DUCK
            </button>
          )}
        </div>

        {/* Dedicated Arcade Touch Control Deck on Mobile & Fullscreen */}
        <div
          className={`grid grid-cols-2 gap-2.5 border-t border-slate-800/90 bg-slate-900/95 p-2.5 ${
            isFullscreen ? 'grid' : 'grid sm:hidden'
          }`}
        >
          <button
            type="button"
            onPointerDown={handleJumpButtonDown}
            aria-label="Tap to jump"
            className="inline-flex min-h-[54px] select-none touch-none items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-3 font-mono text-sm font-bold uppercase tracking-wider text-emerald-300 active:scale-95 active:bg-emerald-500 active:text-slate-950"
          >
            <ArrowUp className="h-5 w-5" />
            JUMP
          </button>

          <button
            type="button"
            onPointerDown={handleDuckDown}
            onPointerUp={handleDuckUp}
            onPointerLeave={handleDuckUp}
            onPointerCancel={handleDuckUp}
            aria-label="Hold to duck or slide"
            className={`inline-flex min-h-[54px] select-none touch-none items-center justify-center gap-2 rounded-xl border px-4 py-3 font-mono text-sm font-bold uppercase tracking-wider transition ${
              isDuckPressed
                ? 'scale-95 border-amber-300 bg-amber-400 text-slate-950'
                : 'border-amber-400/50 bg-amber-500/15 text-amber-300'
            }`}
          >
            <ArrowDown className="h-5 w-5" />
            DUCK / SLIDE
          </button>
        </div>

        {/* Game Over ResultCard -> auto-POSTs to /api/leaderboard with game="audit_run" */}
        <ResultCard
          isOpen={Boolean(gameOverResult)}
          game="audit_run"
          gameTitle="Audit Run • Mission Over"
          score={gameOverResult?.score ?? 0}
          rankTitle={rankInfo?.title}
          subtitle={rankInfo?.tagline}
          stats={
            gameOverResult
              ? [
                  {
                    label: 'Evidence Grabbed',
                    value: `${gameOverResult.collectibles} (+${gameOverResult.bonusScore})`,
                  },
                  {
                    label: 'Hazards Dodged',
                    value: `${gameOverResult.obstaclesDodged} • LVL ${gameOverResult.speedLevel}`,
                  },
                ]
              : []
          }
          onPlayAgain={handleRestart}
        />
      </section>

      {/* Controls & Field Legend */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800/90 bg-slate-900/75 p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Controls
          </h2>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-emerald-300">
              <ArrowUp className="h-3.5 w-3.5" />
              SPACE / ↑ / TAP
            </span>
            <span className="text-slate-400">Jump</span>
            <span className="mx-1 text-slate-700">•</span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-amber-300">
              <ArrowDown className="h-3.5 w-3.5" />
              ↓ / DUCK BTN
            </span>
            <span className="text-slate-400">Duck / Fast-Fall</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-slate-900/75 p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Field Intel
          </h2>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Truth Files &amp; Integrity Stars: <strong>+50</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              Bribes, Fake Tenders &amp; Shady Deals: <strong>Avoid!</strong>
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
