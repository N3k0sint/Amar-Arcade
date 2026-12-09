'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  ChevronDown,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import ResultCard from '@/components/ResultCard';
import { playClick, playCollect, playError, playSwipe } from '@/lib/sound';
import {
  GAME_OVER_REASONS,
  INITIAL_STATS,
  SCENARIOS,
  shuffleScenarios,
} from './scenariosData';

const SWIPE_THRESHOLD = 80;
const DRAG_PREVIEW_THRESHOLD = 18;
const BASE_SURVIVE_POINTS = 50;
const HIGH_INTEGRITY_BONUS = 25;

const STAT_META = [
  {
    key: 'integrity',
    label: 'Integrity',
    icon: ShieldCheck,
    barColor: 'bg-emerald-400',
    textColor: 'text-emerald-400',
    dotColor: 'bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.9)]',
  },
  {
    key: 'budget',
    label: 'Budget',
    icon: Wallet,
    barColor: 'bg-amber-400',
    textColor: 'text-amber-400',
    dotColor: 'bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.9)]',
  },
  {
    key: 'reputation',
    label: 'Reputation',
    icon: Award,
    barColor: 'bg-sky-400',
    textColor: 'text-sky-400',
    dotColor: 'bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.9)]',
  },
  {
    key: 'popularity',
    label: 'Popularity',
    icon: Users,
    barColor: 'bg-rose-400',
    textColor: 'text-rose-400',
    dotColor: 'bg-rose-300 shadow-[0_0_8px_rgba(251,113,133,0.9)]',
  },
];

const ACCENT_BADGE = {
  emerald: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  amber: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  sky: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  rose: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

function clampStat(val) {
  return Math.max(0, Math.min(100, val));
}

export default function IntegritySwipePage() {
  const [deck, setDeck] = useState(SCENARIOS);
  const [cardIndex, setCardIndex] = useState(0);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [daysSurvived, setDaysSurvived] = useState(0);
  const [score, setScore] = useState(0);
  const [lastOutcome, setLastOutcome] = useState(null); // { text, earned, highBonus }
  const [gameOverInfo, setGameOverInfo] = useState(null); // { statKey, headline, detail }
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  // Drag / swipe interaction state
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [flyDirection, setFlyDirection] = useState(null); // 'left' | 'right' | null
  const [hoverSide, setHoverSide] = useState(null); // 'left' | 'right' | null

  const pointerStartXRef = useRef(null);
  const activePointerIdRef = useRef(null);
  const transitionTimerRef = useRef(null);

  const currentCard = deck[cardIndex] || null;
  const isLocked = Boolean(flyDirection || gameOverInfo);

  useEffect(() => {
    setDeck(shuffleScenarios());
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  // Determine which choice is currently being previewed (drag takes priority over button hover)
  const previewSide = useMemo(() => {
    if (flyDirection) return flyDirection;
    if (dragX <= -DRAG_PREVIEW_THRESHOLD) return 'left';
    if (dragX >= DRAG_PREVIEW_THRESHOLD) return 'right';
    return hoverSide;
  }, [flyDirection, dragX, hoverSide]);

  const previewEffects = useMemo(() => {
    if (!currentCard || !previewSide) return null;
    return previewSide === 'left'
      ? currentCard.leftChoice.effects
      : currentCard.rightChoice.effects;
  }, [currentCard, previewSide]);

  const commitChoice = useCallback(
    (side) => {
      if (!currentCard || isLocked) return;

      const chosen =
        side === 'left' ? currentCard.leftChoice : currentCard.rightChoice;
      playSwipe();
      setFlyDirection(side);
      setIsDragging(false);
      setDragX(0);
      setHoverSide(null);

      transitionTimerRef.current = window.setTimeout(() => {
        const nextStats = {
          integrity: clampStat(stats.integrity + (chosen.effects.integrity || 0)),
          budget: clampStat(stats.budget + (chosen.effects.budget || 0)),
          reputation: clampStat(stats.reputation + (chosen.effects.reputation || 0)),
          popularity: clampStat(stats.popularity + (chosen.effects.popularity || 0)),
        };

        setStats(nextStats);

        // Check if any stat hit 0 -> immediate Game Over
        const zeroKey = ['integrity', 'budget', 'reputation', 'popularity'].find(
          (k) => nextStats[k] <= 0
        );

        if (zeroKey) {
          playError();
          setFlyDirection(null);
          setLastOutcome({
            text: chosen.outcome,
            earned: 0,
            highBonus: false,
          });
          setGameOverInfo({
            statKey: zeroKey,
            ...GAME_OVER_REASONS[zeroKey],
          });
          return;
        }

        // Survived the card!
        const highBonus = nextStats.integrity > 70;
        const earned = BASE_SURVIVE_POINTS + (highBonus ? HIGH_INTEGRITY_BONUS : 0);
        if (highBonus) {
          playCollect();
        }

        setDaysSurvived((prev) => prev + 1);
        setScore((prev) => prev + earned);
        setLastOutcome({
          text: chosen.outcome,
          earned,
          highBonus,
        });

        setFlyDirection(null);
        setCardIndex((prev) => {
          if (prev + 1 < deck.length) {
            return prev + 1;
          }
          setDeck(shuffleScenarios());
          return 0;
        });
      }, 220);
    },
    [currentCard, isLocked, stats, deck.length]
  );

  const handleRestart = useCallback(() => {
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current);
    }
    setDeck(shuffleScenarios());
    setCardIndex(0);
    setStats(INITIAL_STATS);
    setDaysSurvived(0);
    setScore(0);
    setLastOutcome(null);
    setGameOverInfo(null);
    setDragX(0);
    setIsDragging(false);
    setFlyDirection(null);
    setHoverSide(null);
  }, []);

  // Desktop ArrowLeft / ArrowRight shortcuts
  useEffect(() => {
    if (gameOverInfo) return undefined;
    const onKeyDown = (e) => {
      if (e.repeat || isLocked) return;
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        commitChoice('left');
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        commitChoice('right');
      }
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameOverInfo, isLocked, commitChoice]);

  // Unified touch & mouse drag handlers
  const handlePointerDown = (e) => {
    if (isLocked) return;
    activePointerIdRef.current = e.pointerId;
    pointerStartXRef.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || activePointerIdRef.current !== e.pointerId) return;
    const delta = e.clientX - pointerStartXRef.current;
    setDragX(Math.max(-180, Math.min(180, delta)));
  };

  const handlePointerEnd = (e) => {
    if (!isDragging || activePointerIdRef.current !== e.pointerId) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    activePointerIdRef.current = null;
    pointerStartXRef.current = null;
    setIsDragging(false);

    if (dragX <= -SWIPE_THRESHOLD) {
      commitChoice('left');
    } else if (dragX >= SWIPE_THRESHOLD) {
      commitChoice('right');
    } else {
      setDragX(0);
    }
  };

  // Compute card transform
  const cardTransform = flyDirection
    ? flyDirection === 'left'
      ? 'translateX(-120%) rotate(-18deg)'
      : 'translateX(120%) rotate(18deg)'
    : `translateX(${dragX}px) rotate(${(dragX * 0.05).toFixed(2)}deg)`;

  const cardOpacity = flyDirection ? 0 : 1;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-5 sm:px-6 sm:py-7">
      {/* Collapsible How to Play */}
      <section className="rounded-xl border border-rose-500/25 bg-slate-900/80">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHowToPlay((prev) => !prev);
          }}
          aria-expanded={showHowToPlay}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-rose-300 transition hover:bg-slate-800/60 sm:text-sm"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0" />
            How to Play — Integrity Swipe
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
              • <strong>Swipe or Tap:</strong> Drag the card left/right, tap the choice buttons
              below, or press <code className="text-rose-300">←</code> /{' '}
              <code className="text-emerald-300">→</code>.
            </li>
            <li>
              • <strong>Watch the Dots:</strong> Glowing dots above the 4 stat bars hint which
              stats will shift—keep <strong>Integrity, Budget, Reputation,</strong> and{' '}
              <strong>Popularity</strong> above <strong>0</strong>!
            </li>
            <li>
              • <strong>Score Bonus:</strong> Each card survived grants <strong>+50 pts</strong>{' '}
              (+25 bonus when Integrity stays above 70).
            </li>
          </ul>
        )}
      </section>

      {/* Top HUD: Days Survived, Score & 4 Reigns-Style Status Bars */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 shadow-xl sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1 font-mono text-xs font-bold text-slate-100">
              <CalendarDays className="h-3.5 w-3.5 text-emerald-400" />
              Day {daysSurvived}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              {score.toLocaleString()} pts
            </span>
          </div>

          {stats.integrity > 70 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3 w-3" />
              High Integrity +25
            </span>
          )}
        </div>

        {/* 4 Status Bars with Preview Hint Dots */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {STAT_META.map((stat) => {
            const Icon = stat.icon;
            const value = stats[stat.key];
            const delta = previewEffects ? previewEffects[stat.key] || 0 : 0;
            const hasImpact = delta !== 0;
            const isMajorImpact = Math.abs(delta) >= 15;
            const isDanger = value <= 20;

            return (
              <div
                key={stat.key}
                className="flex flex-col items-center rounded-xl border border-slate-800/90 bg-slate-950/75 px-2 py-2.5"
              >
                {/* Reigns-style impact hint dot above bar */}
                <div className="mb-1.5 flex h-3.5 items-center justify-center">
                  {hasImpact && (
                    <span
                      aria-hidden="true"
                      className={`rounded-full transition-all ${stat.dotColor} ${
                        isMajorImpact ? 'h-3 w-3 animate-pulse' : 'h-2 w-2'
                      }`}
                    />
                  )}
                </div>

                <Icon
                  className={`h-4 w-4 sm:h-5 sm:w-5 ${
                    isDanger ? 'animate-pulse text-rose-400' : stat.textColor
                  }`}
                />
                <span className="mt-1 truncate text-[10px] font-bold uppercase tracking-wider text-slate-300 sm:text-xs">
                  {stat.label}
                </span>

                {/* Progress Bar */}
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isDanger ? 'bg-rose-500' : stat.barColor
                    }`}
                    style={{ width: `${value}%` }}
                  />
                </div>
                <span
                  className={`mt-1 font-mono text-[11px] font-bold ${
                    isDanger ? 'text-rose-400' : 'text-slate-300'
                  }`}
                >
                  {value}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Last Decision Outcome Toast */}
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-2.5 text-xs text-slate-300 sm:text-sm"
      >
        <span className="min-w-0 break-words">
          {lastOutcome
            ? lastOutcome.text
            : 'Swipe the dilemma card left or right—or hover a choice below to preview affected stats.'}
        </span>
        {lastOutcome && lastOutcome.earned > 0 && (
          <span className="shrink-0 rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
            +{lastOutcome.earned}
          </span>
        )}
      </div>

      {/* Draggable Dilemma Card Deck */}
      {currentCard && (
        <section className="relative mx-auto flex w-full max-w-md flex-col items-center">
          {/* Background stacked card illusion */}
          <div className="pointer-events-none absolute top-2.5 h-[94%] w-[92%] rounded-2xl border border-slate-800 bg-slate-900/50" />

          {/* Active Interactive Card */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{
              transform: cardTransform,
              opacity: cardOpacity,
              transition: isDragging
                ? 'none'
                : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
            }}
            className="arcade-scanlines relative z-10 flex min-h-[290px] w-full cursor-grab touch-none select-none flex-col justify-between overflow-hidden rounded-2xl border-2 border-slate-700 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] active:cursor-grabbing sm:min-h-[310px] sm:p-6"
          >
            {/* Swipe Choice Preview Overlay Banner */}
            <div
              className={`pointer-events-none mb-3 flex min-h-[38px] items-center justify-center rounded-xl border px-3 py-1.5 text-center font-mono text-xs font-bold transition-opacity ${
                previewSide === 'left'
                  ? 'border-rose-400/60 bg-rose-500/20 text-rose-200 opacity-100'
                  : previewSide === 'right'
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 opacity-100'
                    : 'border-transparent bg-transparent text-transparent opacity-0'
              }`}
            >
              {previewSide === 'left'
                ? `← ${currentCard.leftChoice.label}`
                : previewSide === 'right'
                  ? `${currentCard.rightChoice.label} →`
                  : 'Swipe'}
            </div>

            {/* Character Avatar + Name + Role */}
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border font-arcade text-base font-bold ${
                  ACCENT_BADGE[currentCard.accent] || ACCENT_BADGE.emerald
                }`}
              >
                {currentCard.character.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-white sm:text-lg">
                  {currentCard.character}
                </h2>
                <p className="truncate font-mono text-xs text-slate-400">
                  {currentCard.role}
                </p>
              </div>
            </div>

            {/* Dilemma Prompt */}
            <p className="my-5 text-base font-medium leading-relaxed text-slate-100 sm:text-lg">
              {currentCard.prompt}
            </p>

            {/* Swipe Cue Footer */}
            <div className="flex items-center justify-between border-t border-slate-800/90 pt-3 font-mono text-[11px] text-slate-500">
              <span>← Drag Left</span>
              <span>Drag Right →</span>
            </div>
          </div>

          {/* Two Accessible Choice Buttons Below Card */}
          <div className="mt-4 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => commitChoice('left')}
              onMouseEnter={() => setHoverSide('left')}
              onMouseLeave={() => setHoverSide((curr) => (curr === 'left' ? null : curr))}
              onFocus={() => setHoverSide('left')}
              onBlur={() => setHoverSide((curr) => (curr === 'left' ? null : curr))}
              className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 text-center text-xs font-bold text-rose-200 transition hover:border-rose-400 hover:bg-rose-500/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-rose-400" />
              <span className="leading-snug">{currentCard.leftChoice.label}</span>
            </button>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => commitChoice('right')}
              onMouseEnter={() => setHoverSide('right')}
              onMouseLeave={() => setHoverSide((curr) => (curr === 'right' ? null : curr))}
              onFocus={() => setHoverSide('right')}
              onBlur={() => setHoverSide((curr) => (curr === 'right' ? null : curr))}
              className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-3 text-center text-xs font-bold text-emerald-200 transition hover:border-emerald-400 hover:bg-emerald-500/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <span className="leading-snug">{currentCard.rightChoice.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-emerald-400" />
            </button>
          </div>
        </section>
      )}

      {/* Game Over ResultCard -> auto-POSTs to /api/leaderboard with game="integrity_swipe" */}
      <ResultCard
        isOpen={Boolean(gameOverInfo)}
        game="integrity_swipe"
        gameTitle={gameOverInfo?.headline || 'Career Ended'}
        score={score}
        rankTitle={gameOverInfo?.headline}
        subtitle={gameOverInfo?.detail}
        stats={[
          { label: 'Days Survived', value: `${daysSurvived} Days` },
          { label: 'Final Integrity', value: `${stats.integrity} / 100` },
        ]}
        onPlayAgain={handleRestart}
      />
    </main>
  );
}
