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
import { playClick, playCollect, playError, playJump } from '@/lib/sound';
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
      onHudUpdate: (nextHud) => setHud(nextHud),
      onJump: () => playJump(),
      onCollect: () => playCollect(),
      onCrash: () => playError(),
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
    document.body.style.overflow = isFullscreen ? 'hidden' : '';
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
        // Ignore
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
        if (!e.repeat) engineRef.current?.jump();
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
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6">
      {/* Collapsible How to Play */}
      <section className="overflow-hidden rounded-xl border-2 border-black bg-[#fdfbf4] shadow-brutal-sm dark:border-emerald-400/70 dark:bg-[#111827]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHowToPlay((prev) => !prev);
          }}
          aria-expanded={showHowToPlay}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left font-arcade text-xs font-bold uppercase text-zinc-950 transition hover:bg-emerald-200 dark:text-emerald-400 dark:hover:bg-zinc-800"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0" />
            HOW TO PLAY — AUDIT RUN
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${
              showHowToPlay ? 'rotate-180' : ''
            }`}
          />
        </button>
        {showHowToPlay && (
          <ul className="space-y-1.5 border-t-2 border-black bg-emerald-50 px-4 py-3 font-mono text-xs leading-relaxed text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
            <li>
              • <strong>JUMP:</strong> Press <code>Space</code> / <code>↑</code>, tap the screen,
              or press <strong>JUMP</strong> to clear Bribe Envelopes &amp; Fake Tenders.
            </li>
            <li>
              • <strong>DUCK / SLIDE:</strong> Hold <code>↓</code> or press <strong>DUCK</strong>{' '}
              to slide under flying Shady Deals.
            </li>
            <li>
              • <strong>BONUS:</strong> Grab Truth Files &amp; Integrity Stars for{' '}
              <strong>+50 pts</strong>. Speed increases every 10 seconds!
            </li>
          </ul>
        )}
      </section>

      {/* Neo-Brutalist HUD */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div className="min-w-0 rounded-lg border-2 border-black bg-[#fdfbf4] px-3 py-2 text-zinc-950 shadow-brutal-sm dark:bg-[#111827] dark:text-white">
          <p className="font-mono text-[10px] font-extrabold uppercase text-zinc-500 dark:text-zinc-400">
            SCORE
          </p>
          <p className="mt-0.5 truncate font-arcade text-xl font-bold text-amber-600 dark:text-amber-400">
            {hud.score.toLocaleString()}
          </p>
        </div>

        <div className="min-w-0 rounded-lg border-2 border-black bg-[#fdfbf4] px-3 py-2 text-zinc-950 shadow-brutal-sm dark:bg-[#111827] dark:text-white">
          <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500 dark:text-zinc-400">
            <Trophy className="h-3 w-3 shrink-0 text-amber-500" />
            SESSION BEST
          </p>
          <p className="mt-0.5 truncate font-arcade text-xl font-bold">
            {Math.max(sessionBest, hud.score).toLocaleString()}
          </p>
        </div>

        <div className="min-w-0 rounded-lg border-2 border-black bg-[#fdfbf4] px-3 py-2 text-zinc-950 shadow-brutal-sm dark:bg-[#111827] dark:text-white">
          <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500 dark:text-zinc-400">
            <Gauge className="h-3 w-3 shrink-0 text-emerald-500" />
            SPEED TIER
          </p>
          <p className="mt-0.5 font-arcade text-xl font-bold text-emerald-600 dark:text-emerald-400">
            LVL {hud.speedLevel}
          </p>
        </div>

        <div className="min-w-0 rounded-lg border-2 border-black bg-[#fdfbf4] px-3 py-2 text-zinc-950 shadow-brutal-sm dark:bg-[#111827] dark:text-white">
          <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500 dark:text-zinc-400">
            <FileCheck2 className="h-3 w-3 shrink-0 text-emerald-500" />
            FILES (+50)
          </p>
          <p className="mt-0.5 font-arcade text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {hud.collectibles}
          </p>
        </div>
      </section>

      {/* Retro Arcade Cabinet Screen */}
      <section
        ref={stageContainerRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col bg-zinc-950 p-2.5 sm:p-4'
            : 'relative overflow-hidden rounded-xl border-4 border-black bg-zinc-950 shadow-brutal-lg dark:border-emerald-400'
        }
      >
        {/* Cabinet Top Bezel */}
        <div className="flex items-center justify-between gap-2 border-b-4 border-black bg-zinc-900 px-3 py-2 text-white">
          <div className="flex min-w-0 items-center gap-2 font-arcade text-[11px]">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full border border-black ${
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
            <div className="flex items-center gap-3 font-arcade text-xs sm:text-sm">
              <span className="text-amber-400">SCORE: {hud.score.toLocaleString()}</span>
              <span className="hidden text-emerald-400 sm:inline">LVL {hud.speedLevel}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen mode' : 'Enter fullscreen mode'}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-black bg-emerald-400 px-3 py-1.5 font-arcade text-xs font-bold uppercase text-zinc-950 shadow-brutal-sm transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                <span>EXIT</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                <span>FULLSCREEN</span>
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

          {!isFullscreen && (
            <button
              type="button"
              onPointerDown={handleDuckDown}
              onPointerUp={handleDuckUp}
              onPointerLeave={handleDuckUp}
              onPointerCancel={handleDuckUp}
              aria-label="Hold to duck or slide"
              className={`absolute bottom-3 right-3 z-20 hidden min-h-[48px] min-w-[96px] select-none touch-none items-center justify-center gap-1.5 rounded-lg border-2 border-black px-4 py-2 font-arcade text-xs font-bold uppercase shadow-brutal-sm transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:inline-flex ${
                isDuckPressed
                  ? 'bg-amber-400 text-zinc-950'
                  : 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300'
              }`}
            >
              <ArrowDown className="h-4 w-4" />
              DUCK
            </button>
          )}
        </div>

        {/* Dedicated Arcade Touch Control Deck on Mobile & Fullscreen */}
        <div
          className={`grid grid-cols-2 gap-2.5 border-t-4 border-black bg-zinc-900 p-2.5 ${
            isFullscreen ? 'grid' : 'grid sm:hidden'
          }`}
        >
          <button
            type="button"
            onPointerDown={handleJumpButtonDown}
            aria-label="Tap to jump"
            className="inline-flex min-h-[54px] select-none touch-none items-center justify-center gap-2 rounded-lg border-2 border-black bg-emerald-400 px-4 py-3 font-arcade text-sm font-bold uppercase text-zinc-950 shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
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
            className={`inline-flex min-h-[54px] select-none touch-none items-center justify-center gap-2 rounded-lg border-2 border-black px-4 py-3 font-arcade text-sm font-bold uppercase shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
              isDuckPressed
                ? 'bg-rose-500 text-white'
                : 'bg-amber-400 text-zinc-950'
            }`}
          >
            <ArrowDown className="h-5 w-5" />
            DUCK / SLIDE
          </button>
        </div>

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

      {/* Controls & Field Intel Cards */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border-2 border-black bg-[#fdfbf4] p-4 shadow-brutal-sm dark:bg-[#111827]">
          <h2 className="font-arcade text-xs font-bold uppercase text-zinc-950 dark:text-white">
            CONTROLS
          </h2>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-xs font-bold">
            <span className="inline-flex items-center gap-1 rounded border-2 border-black bg-emerald-300 px-2.5 py-1 text-zinc-950">
              <ArrowUp className="h-3.5 w-3.5" />
              SPACE / ↑ / TAP
            </span>
            <span className="text-zinc-600 dark:text-zinc-400">Jump</span>
            <span className="inline-flex items-center gap-1 rounded border-2 border-black bg-amber-300 px-2.5 py-1 text-zinc-950">
              <ArrowDown className="h-3.5 w-3.5" />
              ↓ / DUCK
            </span>
            <span className="text-zinc-600 dark:text-zinc-400">Slide</span>
          </div>
        </div>

        <div className="rounded-xl border-2 border-black bg-[#fdfbf4] p-4 shadow-brutal-sm dark:bg-[#111827]">
          <h2 className="font-arcade text-xs font-bold uppercase text-zinc-950 dark:text-white">
            FIELD INTEL
          </h2>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
              Truth Files &amp; Stars: +50
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              Bribes &amp; Shady Deals: Avoid!
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
