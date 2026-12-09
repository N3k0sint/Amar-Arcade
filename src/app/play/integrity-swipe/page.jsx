'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'framer-motion';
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

const SWIPE_THRESHOLD = 90;
const BASE_SURVIVE_POINTS = 50;
const HIGH_INTEGRITY_BONUS = 25;

const STAT_META = [
  {
    key: 'integrity',
    label: 'Integrity',
    icon: ShieldCheck,
    barColor: 'bg-emerald-400',
    textColor: 'text-emerald-600 dark:text-emerald-400',
    dotColor: 'bg-emerald-400 border-black',
  },
  {
    key: 'budget',
    label: 'Budget',
    icon: Wallet,
    barColor: 'bg-amber-400',
    textColor: 'text-amber-600 dark:text-amber-400',
    dotColor: 'bg-amber-400 border-black',
  },
  {
    key: 'reputation',
    label: 'Reputation',
    icon: Award,
    barColor: 'bg-sky-400',
    textColor: 'text-sky-600 dark:text-sky-400',
    dotColor: 'bg-sky-400 border-black',
  },
  {
    key: 'popularity',
    label: 'Popularity',
    icon: Users,
    barColor: 'bg-rose-400',
    textColor: 'text-rose-600 dark:text-rose-400',
    dotColor: 'bg-rose-400 border-black',
  },
];

const ACCENT_HEADER = {
  emerald: 'bg-emerald-400 text-zinc-950',
  amber: 'bg-amber-400 text-zinc-950',
  sky: 'bg-sky-400 text-zinc-950',
  rose: 'bg-rose-500 text-white',
};

function clampStat(val) {
  return Math.max(0, Math.min(100, val));
}

function SwipeCard({ card, dayNumber, isLocked, exitDirection, onDragSideChange, onSwipeCommit }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-15, 0, 15]);
  const rejectOpacity = useTransform(x, [-120, -25, 0], [1, 0.7, 0]);
  const acceptOpacity = useTransform(x, [0, 25, 120], [0, 0.7, 1]);

  useEffect(() => {
    const unsubscribe = x.on('change', (latest) => {
      if (latest <= -24) onDragSideChange('left');
      else if (latest >= 24) onDragSideChange('right');
      else onDragSideChange(null);
    });
    return () => {
      unsubscribe();
      onDragSideChange(null);
    };
  }, [x, onDragSideChange]);

  const handleDragEnd = (_, info) => {
    if (isLocked) return;
    if (info.offset.x <= -SWIPE_THRESHOLD || info.velocity.x <= -500) {
      onSwipeCommit('left');
    } else if (info.offset.x >= SWIPE_THRESHOLD || info.velocity.x >= 500) {
      onSwipeCommit('right');
    } else {
      animate(x, 0, { type: 'spring', stiffness: 450, damping: 28 });
      onDragSideChange(null);
    }
  };

  return (
    <motion.div
      initial={{ scale: 0.94, y: 12, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{
        x: exitDirection === 'left' ? -420 : 420,
        rotate: exitDirection === 'left' ? -18 : 18,
        opacity: 0,
        transition: { duration: 0.22, ease: 'easeIn' },
      }}
      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
      drag={isLocked ? false : 'x'}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      style={{ x, rotate }}
      whileTap={{ cursor: 'grabbing' }}
      className="arcade-scanlines relative z-10 flex min-h-[300px] w-full cursor-grab touch-none select-none flex-col justify-between overflow-hidden rounded-xl border-4 border-black bg-[#fdfbf4] text-zinc-950 shadow-brutal-lg dark:border-zinc-950 dark:bg-[#181f2e] dark:text-zinc-100 sm:min-h-[320px]"
    >
      {/* Card Header */}
      <div
        className={`flex items-center justify-between gap-2 border-b-4 border-black px-4 py-3 ${
          ACCENT_HEADER[card.accent] || ACCENT_HEADER.emerald
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-black bg-white font-arcade text-base font-bold text-zinc-950 shadow-brutal-sm">
            {card.character.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-arcade text-sm font-bold sm:text-base">
              {card.character}
            </h2>
            <p className="truncate font-mono text-[11px] font-bold opacity-85">
              {card.role}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded border-2 border-black bg-white px-2 py-0.5 font-mono text-[10px] font-extrabold text-zinc-950">
          #{dayNumber}
        </span>
      </div>

      {/* Bold Drag Overlay Stamps */}
      <motion.div
        style={{ opacity: rejectOpacity }}
        className="pointer-events-none absolute left-3 top-16 z-20 max-w-[82%] -rotate-6 rounded-lg border-4 border-rose-600 bg-rose-100/95 px-3 py-1.5 font-arcade text-xs font-black uppercase text-rose-700 shadow-brutal-sm sm:text-sm"
      >
        ← {card.leftChoice.label}
      </motion.div>

      <motion.div
        style={{ opacity: acceptOpacity }}
        className="pointer-events-none absolute right-3 top-16 z-20 max-w-[82%] rotate-6 rounded-lg border-4 border-emerald-700 bg-emerald-100/95 px-3 py-1.5 font-arcade text-xs font-black uppercase text-emerald-800 shadow-brutal-sm sm:text-sm"
      >
        {card.rightChoice.label} →
      </motion.div>

      {/* Dilemma Prompt Body */}
      <div className="flex flex-1 items-center p-5 sm:p-6">
        <p className="text-base font-bold leading-relaxed sm:text-lg">
          {card.prompt}
        </p>
      </div>

      {/* Card Footer */}
      <div className="flex items-center justify-between border-t-2 border-dashed border-zinc-400 px-4 py-2.5 font-mono text-[11px] font-bold text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        <span>← DRAG LEFT</span>
        <span>DRAG RIGHT →</span>
      </div>
    </motion.div>
  );
}

export default function IntegritySwipePage() {
  const [deck, setDeck] = useState(SCENARIOS);
  const [cardIndex, setCardIndex] = useState(0);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [statFlashes, setStatFlashes] = useState({});
  const [daysSurvived, setDaysSurvived] = useState(0);
  const [score, setScore] = useState(0);
  const [lastOutcome, setLastOutcome] = useState(null);
  const [gameOverInfo, setGameOverInfo] = useState(null);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const [dragSide, setDragSide] = useState(null);
  const [hoverSide, setHoverSide] = useState(null);
  const [exitDirection, setExitDirection] = useState('right');
  const [isTransitioning, setIsTransitioning] = useState(false);

  const flashTimerRef = useRef(null);
  const unlockTimerRef = useRef(null);

  const currentCard = deck[cardIndex] || null;
  const isLocked = Boolean(isTransitioning || gameOverInfo);

  useEffect(() => {
    setDeck(shuffleScenarios());
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    };
  }, []);

  const previewSide = dragSide || hoverSide;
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
      setExitDirection(side);
      setIsTransitioning(true);
      setHoverSide(null);
      setDragSide(null);

      const nextStats = {
        integrity: clampStat(stats.integrity + (chosen.effects.integrity || 0)),
        budget: clampStat(stats.budget + (chosen.effects.budget || 0)),
        reputation: clampStat(stats.reputation + (chosen.effects.reputation || 0)),
        popularity: clampStat(stats.popularity + (chosen.effects.popularity || 0)),
      };

      const flashes = {};
      for (const k of ['integrity', 'budget', 'reputation', 'popularity']) {
        if (nextStats[k] > stats[k]) flashes[k] = 'up';
        else if (nextStats[k] < stats[k]) flashes[k] = 'down';
      }
      setStatFlashes(flashes);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setStatFlashes({}), 520);

      setStats(nextStats);

      const zeroKey = ['integrity', 'budget', 'reputation', 'popularity'].find(
        (k) => nextStats[k] <= 0
      );

      if (zeroKey) {
        playError();
        setLastOutcome({ text: chosen.outcome, earned: 0, highBonus: false });
        setGameOverInfo({
          statKey: zeroKey,
          ...GAME_OVER_REASONS[zeroKey],
        });
        setIsTransitioning(false);
        return;
      }

      const highBonus = nextStats.integrity > 70;
      const earned = BASE_SURVIVE_POINTS + (highBonus ? HIGH_INTEGRITY_BONUS : 0);
      if (highBonus) playCollect();

      setDaysSurvived((prev) => prev + 1);
      setScore((prev) => prev + earned);
      setLastOutcome({ text: chosen.outcome, earned, highBonus });

      setCardIndex((prev) => {
        if (prev + 1 < deck.length) return prev + 1;
        setDeck(shuffleScenarios());
        return 0;
      });

      if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
      }, 240);
    },
    [currentCard, isLocked, stats, deck.length]
  );

  const handleRestart = useCallback(() => {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    setDeck(shuffleScenarios());
    setCardIndex(0);
    setStats(INITIAL_STATS);
    setStatFlashes({});
    setDaysSurvived(0);
    setScore(0);
    setLastOutcome(null);
    setGameOverInfo(null);
    setDragSide(null);
    setHoverSide(null);
    setIsTransitioning(false);
  }, []);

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

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-5 sm:px-6 sm:py-6">
      {/* Collapsible How to Play */}
      <section className="overflow-hidden rounded-xl border-2 border-black bg-[#fdfbf4] shadow-brutal-sm dark:border-rose-500/70 dark:bg-[#111827]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHowToPlay((prev) => !prev);
          }}
          aria-expanded={showHowToPlay}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left font-arcade text-xs font-bold uppercase text-zinc-950 transition hover:bg-rose-200 dark:text-rose-400 dark:hover:bg-zinc-800"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0" />
            HOW TO PLAY — INTEGRITY SWIPE
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${
              showHowToPlay ? 'rotate-180' : ''
            }`}
          />
        </button>
        {showHowToPlay && (
          <ul className="space-y-1.5 border-t-2 border-black bg-rose-50 px-4 py-3 font-mono text-xs leading-relaxed text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
            <li>
              • <strong>SWIPE OR TAP:</strong> Drag the card left/right, tap the choice buttons, or
              press ← / → keys.
            </li>
            <li>
              • <strong>REIGNS DOTS:</strong> Glowing dots above the 4 bars hint which stats will
              shift. Never let any bar hit <strong>0</strong>!
            </li>
            <li>
              • <strong>SCORING:</strong> +50 pts per day survived (+25 bonus while Integrity &gt;
              70).
            </li>
          </ul>
        )}
      </section>

      {/* Top HUD: Days, Score & 4 Spring-Animated Status Bars */}
      <section className="rounded-xl border-4 border-black bg-[#fdfbf4] p-3.5 shadow-brutal dark:border-zinc-700 dark:bg-[#111827] sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2.5 dark:border-zinc-700">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded border-2 border-black bg-emerald-400 px-2.5 py-1 font-arcade text-xs font-bold text-zinc-950">
              <CalendarDays className="h-3.5 w-3.5" />
              DAY {daysSurvived}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded border-2 border-black bg-amber-400 px-2.5 py-1 font-arcade text-xs font-bold text-zinc-950">
              <Trophy className="h-3.5 w-3.5" />
              {score.toLocaleString()} PTS
            </span>
          </div>

          {stats.integrity > 70 && (
            <span className="inline-flex items-center gap-1 rounded border-2 border-black bg-emerald-300 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase text-zinc-950">
              <Sparkles className="h-3 w-3" />
              +25 INTEGRITY BONUS
            </span>
          )}
        </div>

        {/* 4 Status Bars with Spring Physics & Green/Red Flash */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {STAT_META.map((stat) => {
            const Icon = stat.icon;
            const value = stats[stat.key];
            const flash = statFlashes[stat.key];
            const delta = previewEffects ? previewEffects[stat.key] || 0 : 0;
            const hasImpact = delta !== 0;
            const isMajorImpact = Math.abs(delta) >= 15;
            const isDanger = value <= 20;

            return (
              <motion.div
                key={stat.key}
                animate={
                  flash === 'up'
                    ? { scale: [1, 1.07, 1] }
                    : flash === 'down'
                      ? { x: [0, -4, 4, 0] }
                      : { scale: 1, x: 0 }
                }
                transition={{ duration: 0.25 }}
                className={`flex flex-col items-center rounded-lg border-2 border-black px-1.5 py-2 transition-colors sm:px-2 sm:py-2.5 ${
                  flash === 'up'
                    ? 'bg-emerald-300 dark:bg-emerald-500/35'
                    : flash === 'down'
                      ? 'bg-rose-400 text-white dark:bg-rose-500/40'
                      : 'bg-white dark:bg-zinc-950'
                }`}
              >
                <div className="mb-1 flex h-3.5 items-center justify-center">
                  {hasImpact && (
                    <span
                      aria-hidden="true"
                      className={`rounded-full border ${stat.dotColor} ${
                        isMajorImpact ? 'h-3 w-3 animate-pulse' : 'h-2 w-2'
                      }`}
                    />
                  )}
                </div>

                <Icon
                  className={`h-4 w-4 sm:h-5 sm:w-5 ${
                    isDanger ? 'animate-pulse text-rose-500' : stat.textColor
                  }`}
                />
                <span className="mt-1 truncate font-mono text-[9px] font-extrabold uppercase text-zinc-800 dark:text-zinc-200 sm:text-[11px]">
                  {stat.label}
                </span>

                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-sm border border-black bg-zinc-200 dark:bg-zinc-800">
                  <motion.div
                    initial={false}
                    animate={{ width: `${value}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className={`h-full ${isDanger ? 'bg-rose-500' : stat.barColor}`}
                  />
                </div>

                <span
                  className={`mt-1 font-arcade text-xs font-bold ${
                    isDanger
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {value}
                </span>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Outcome Banner */}
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-between gap-2 rounded-lg border-2 border-black bg-[#fdfbf4] px-3.5 py-2.5 font-mono text-xs font-bold text-zinc-800 shadow-brutal-sm dark:bg-[#111827] dark:text-zinc-200 sm:text-sm"
      >
        <span className="min-w-0 break-words">
          {lastOutcome
            ? lastOutcome.text
            : 'Drag the card left or right—or hover a button below to preview affected stat dots.'}
        </span>
        {lastOutcome && lastOutcome.earned > 0 && (
          <span className="shrink-0 rounded border-2 border-black bg-emerald-400 px-2 py-0.5 font-arcade text-xs font-bold text-zinc-950">
            +{lastOutcome.earned}
          </span>
        )}
      </div>

      {/* Card Stack Container (Isolated from choice buttons so stacked backdrop NEVER overlaps buttons!) */}
      {currentCard && (
        <section className="mx-auto flex w-full max-w-md flex-col items-center">
          <div className="relative w-full pb-2">
            {/* Stacked bottom deck illusion — strictly behind the card only */}
            <div className="pointer-events-none absolute inset-x-3 bottom-0 top-3 rounded-xl border-4 border-black bg-zinc-300 dark:bg-zinc-800" />

            <AnimatePresence mode="wait">
              <SwipeCard
                key={`${currentCard.id}-${daysSurvived}`}
                card={currentCard}
                dayNumber={daysSurvived + 1}
                isLocked={isLocked}
                exitDirection={exitDirection}
                onDragSideChange={setDragSide}
                onSwipeCommit={commitChoice}
              />
            </AnimatePresence>
          </div>

          {/* Two Tactile Choice Buttons (Clearly separated below card stack) */}
          <div className="mt-4 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => commitChoice('left')}
              onMouseEnter={() => setHoverSide('left')}
              onMouseLeave={() => setHoverSide((curr) => (curr === 'left' ? null : curr))}
              onFocus={() => setHoverSide('left')}
              onBlur={() => setHoverSide((curr) => (curr === 'left' ? null : curr))}
              className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-rose-500 px-4 py-3 text-center font-mono text-xs font-extrabold uppercase text-white shadow-brutal transition hover:bg-rose-400 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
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
              className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-emerald-400 px-4 py-3 text-center font-mono text-xs font-extrabold uppercase text-zinc-950 shadow-brutal transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <span className="leading-snug">{currentCard.rightChoice.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </section>
      )}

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
