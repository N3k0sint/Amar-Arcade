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
  FileText,
  HelpCircle,
  Paperclip,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import ResultCard from '@/components/ResultCard';
import { playClick, playCollect, playError, playSwipe, playWin } from '@/lib/sound';
import {
  GAME_OVER_REASONS,
  INITIAL_STATS,
  SCENARIOS,
  shuffleScenarios,
} from './scenariosData';

const SWIPE_THRESHOLD = 90;
const TERM_LENGTH = 10;
const BASE_SURVIVE_POINTS = 50;
const HIGH_INTEGRITY_BONUS = 25;
const TERM_CLEAR_BONUS = 250;

const STAT_META = [
  {
    key: 'integrity',
    label: 'Integrity',
    icon: ShieldCheck,
    barColor: 'bg-amar-green-bright',
    textColor: 'text-amar-green dark:text-amar-green-bright',
    dotColor: 'bg-amar-green-bright border-black',
  },
  {
    key: 'budget',
    label: 'Budget',
    icon: Wallet,
    barColor: 'bg-amar-gold',
    textColor: 'text-amber-600 dark:text-amar-gold',
    dotColor: 'bg-amar-gold border-black',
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
    barColor: 'bg-amar-red-bright',
    textColor: 'text-amar-red dark:text-amar-red-bright',
    dotColor: 'bg-amar-red-bright border-black',
  },
];

const SUBJECT_STAMP_COLOR = {
  emerald: 'bg-amar-green text-white',
  amber: 'bg-amar-gold text-amar-navy',
  sky: 'bg-amar-navy text-amar-gold',
  rose: 'bg-amar-red text-white',
};

function clampStat(val) {
  return Math.max(0, Math.min(100, val));
}

function SwipeCard({
  card,
  dayNumber,
  isLocked,
  exitDirection,
  onDragSideChange,
  onSwipeCommit,
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-14, 0, 14]);
  const rejectOpacity = useTransform(x, [-120, -25, 0], [1, 0.72, 0]);
  const acceptOpacity = useTransform(x, [0, 25, 120], [0, 0.72, 1]);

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

  const dossierCode = `AMAR-CF-${String(dayNumber).padStart(2, '0')}`;

  return (
    <motion.div
      initial={{ scale: 0.94, y: 14, opacity: 0 }}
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
      className="relative z-10 w-full cursor-grab touch-none select-none pt-7"
    >
      {/* Classic Manila Folder Top Tab */}
      <div className="absolute left-4 top-0 z-20 flex items-center gap-1.5 rounded-t-lg border-x-4 border-t-4 border-amar-navy bg-[#e7d6ae] px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amar-navy">
        <FileText className="h-3.5 w-3.5 text-amar-red" />
        <span>{dossierCode}</span>
      </div>

      {/* Manila Document File Body */}
      <div className="relative flex min-h-[305px] w-full flex-col justify-between overflow-hidden rounded-xl rounded-tl-none border-4 border-amar-navy bg-[#f6f0e1] text-amar-navy shadow-brutal-lg sm:min-h-[325px]">
        {/* Subtle ruled archival paper lines */}
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 27px, rgba(16, 27, 49, 0.12) 28px)',
          }}
        />

        {/* Confidential Watermark Stamp */}
        <div className="pointer-events-none absolute right-3 top-3 -rotate-6 rounded border-2 border-amar-red/45 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-amar-red/60">
          CASE REVIEW
        </div>

        {/* Bold Drag Overlay Ink Stamps */}
        <motion.div
          style={{ opacity: rejectOpacity }}
          className="pointer-events-none absolute left-3 top-14 z-30 max-w-[82%] -rotate-6 rounded-lg border-4 border-amar-red bg-rose-100/95 px-3 py-1.5 font-heading text-xs font-extrabold uppercase text-amar-red shadow-brutal-sm sm:text-sm"
        >
          ← {card.leftChoice.label}
        </motion.div>

        <motion.div
          style={{ opacity: acceptOpacity }}
          className="pointer-events-none absolute right-3 top-14 z-30 max-w-[82%] rotate-6 rounded-lg border-4 border-amar-green bg-emerald-100/95 px-3 py-1.5 font-heading text-xs font-extrabold uppercase text-amar-green shadow-brutal-sm sm:text-sm"
        >
          {card.rightChoice.label} →
        </motion.div>

        {/* Top Dossier Header (Clipped Subject Card) */}
        <div className="relative border-b-2 border-dashed border-amar-navy/30 bg-[#ede3cb]/90 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-amar-navy bg-white shadow-brutal-sm">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded font-heading text-lg font-bold ${
                  SUBJECT_STAMP_COLOR[card.accent] || SUBJECT_STAMP_COLOR.emerald
                }`}
              >
                {card.character.slice(0, 1).toUpperCase()}
              </span>
              <Paperclip className="absolute -left-2 -top-2 h-4 w-4 -rotate-45 text-amar-graphite" />
            </div>

            <div className="min-w-0 pr-16">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-amar-graphite/80">
                SUBJECT PROFILE
              </p>
              <h2 className="truncate font-heading text-base font-bold text-amar-navy sm:text-lg">
                {card.character}
              </h2>
              <p className="truncate font-mono text-xs font-semibold text-amar-graphite">
                {card.role}
              </p>
            </div>
          </div>
        </div>

        {/* Official Statement / Dilemma Quote Box */}
        <div className="relative flex flex-1 flex-col justify-center px-4 py-5 sm:px-5">
          <span className="mb-1.5 inline-block w-fit rounded bg-amar-navy px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amar-gold">
            INCIDENT STATEMENT
          </span>
          <p className="font-sans text-base font-semibold leading-relaxed text-amar-navy sm:text-[17px]">
            {card.prompt}
          </p>
        </div>

        {/* Bottom File Routing Strip */}
        <div className="relative flex items-center justify-between border-t-2 border-amar-navy/25 bg-[#e7d6ae]/85 px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-amar-navy/80">
          <span>← Drag Left: File Action</span>
          <span>Drag Right: File Action →</span>
        </div>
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
    setDeck(shuffleScenarios().slice(0, TERM_LENGTH));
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
      const nextDays = daysSurvived + 1;

      if (nextDays >= TERM_LENGTH) {
        playWin();
        const clearBonus = TERM_CLEAR_BONUS + nextStats.integrity;
        setDaysSurvived(nextDays);
        setScore((prev) => prev + earned + clearBonus);
        setLastOutcome({ text: chosen.outcome, earned: earned + clearBonus, highBonus });
        setGameOverInfo({
          victory: true,
          headline: 'Term Complete!',
          detail: `You led the club cleanly through all ${TERM_LENGTH} dilemmas (+${clearBonus} Term Clear Bonus)!`,
        });
        setIsTransitioning(false);
        return;
      }

      if (highBonus) playCollect();

      setDaysSurvived(nextDays);
      setScore((prev) => prev + earned);
      setLastOutcome({ text: chosen.outcome, earned, highBonus });
      setCardIndex((prev) => prev + 1);

      if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
      }, 240);
    },
    [currentCard, isLocked, stats, daysSurvived]
  );

  const handleRestart = useCallback(() => {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    setDeck(shuffleScenarios().slice(0, TERM_LENGTH));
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
            How to Play — Integrity Swipe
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
              • <strong>Swipe or Tap:</strong> Drag each case file left/right, tap the action
              buttons below, or press <code className="font-mono">←</code> /{' '}
              <code className="font-mono">→</code>.
            </li>
            <li>
              • <strong>Reigns Impact Dots:</strong> Dots above the 4 meters hint which stats will
              shift. Never let any meter hit <strong>0</strong>!
            </li>
            <li>
              • <strong>Goal &amp; Scoring:</strong> Survive a fast <strong>10-day term</strong>{' '}
              (10 shuffled dilemmas per run). +50 pts per case (+25 while Integrity &gt; 70) + a{' '}
              <strong>+250 Term Clear Bonus</strong>!
            </li>
          </ul>
        )}
      </section>

      {/* Top HUD: Days, Score & 4 Spring-Animated Status Bars */}
      <section className="rounded-xl border-4 border-amar-navy bg-white p-3.5 shadow-brutal dark:border-amar-gold/80 dark:bg-amar-navy sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-amar-navy/15 pb-2.5 dark:border-amar-graphite">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded border-2 border-black bg-amar-green px-2.5 py-1 font-mono text-xs font-bold text-white">
              <CalendarDays className="h-3.5 w-3.5" />
              DAY {daysSurvived} / {TERM_LENGTH}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded border-2 border-black bg-amar-gold px-2.5 py-1 font-mono text-xs font-bold text-amar-navy">
              <Trophy className="h-3.5 w-3.5" />
              {score.toLocaleString()} PTS
            </span>
          </div>

          {stats.integrity > 70 && (
            <span className="inline-flex items-center gap-1 rounded border border-amar-green bg-amar-green/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amar-green dark:text-amar-green-bright">
              <Sparkles className="h-3 w-3" />
              +25 Integrity Bonus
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
                className={`flex flex-col items-center rounded-lg border-2 border-amar-navy/30 px-1.5 py-2 transition-colors dark:border-amar-graphite sm:px-2 sm:py-2.5 ${
                  flash === 'up'
                    ? 'bg-amar-green/25'
                    : flash === 'down'
                      ? 'bg-amar-red/30'
                      : 'bg-amar-silver/40 dark:bg-amar-navy-deep'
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
                    isDanger ? 'animate-pulse text-amar-red-bright' : stat.textColor
                  }`}
                />
                <span className="mt-1 truncate font-mono text-[9px] font-bold uppercase text-amar-navy dark:text-amar-silver sm:text-[11px]">
                  {stat.label}
                </span>

                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-sm border border-black bg-slate-300 dark:bg-amar-graphite">
                  <motion.div
                    initial={false}
                    animate={{ width: `${value}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className={`h-full ${isDanger ? 'bg-amar-red-bright' : stat.barColor}`}
                  />
                </div>

                <span
                  className={`mt-1 font-mono text-xs font-bold ${
                    isDanger
                      ? 'text-amar-red dark:text-amar-red-bright'
                      : 'text-amar-navy dark:text-white'
                  }`}
                >
                  {value}
                </span>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Outcome Banner with Integrity Mentor Portrait */}
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-between gap-3 rounded-xl border-2 border-amar-navy bg-white px-3.5 py-2.5 text-xs font-medium text-amar-navy shadow-brutal-sm dark:border-amar-gold/60 dark:bg-amar-navy dark:text-amar-silver sm:text-sm"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border-2 border-amar-gold bg-amar-navy-deep">
            <img
              src="/assets/characters/integrity-mentor.jpg"
              alt="Integrity Mentor"
              className="pixel-art h-full w-full object-cover"
            />
          </div>
          <span className="min-w-0 break-words leading-snug">
            {lastOutcome
              ? lastOutcome.text
              : 'Integrity Mentor: Review each Manila case file and swipe left or right to decide.'}
          </span>
        </div>
        {lastOutcome && lastOutcome.earned > 0 && (
          <span className="shrink-0 rounded border-2 border-black bg-amar-green px-2 py-0.5 font-mono text-xs font-bold text-white">
            +{lastOutcome.earned}
          </span>
        )}
      </div>

      {/* Illustrated Investigation Room Stage + Manila Dossier Stack */}
      {currentCard && (
        <section className="relative overflow-hidden rounded-2xl border-4 border-amar-navy bg-amar-navy-deep p-4 shadow-brutal-lg dark:border-amar-gold/80 sm:p-6">
          <img
            src="/assets/environments/investigation-room.jpg"
            alt="Integrity Investigation Room"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-amar-navy/60 via-amar-navy/40 to-amar-navy/90" />

          <div className="relative mx-auto flex w-full max-w-md flex-col items-center">
            <div className="relative w-full pb-2.5">
              {/* Stacked Manila Folders underneath — strictly behind the active dossier */}
              <div className="pointer-events-none absolute inset-x-3 bottom-0 top-10 rounded-xl border-4 border-amar-navy bg-[#d9c79e]" />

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

            {/* Two Tactile Choice Buttons */}
            <div className="mt-4 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              <button
                type="button"
                disabled={isLocked}
                onClick={() => commitChoice('left')}
                onMouseEnter={() => setHoverSide('left')}
                onMouseLeave={() => setHoverSide((curr) => (curr === 'left' ? null : curr))}
                onFocus={() => setHoverSide('left')}
                onBlur={() => setHoverSide((curr) => (curr === 'left' ? null : curr))}
                className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-amar-red px-4 py-3 text-center font-heading text-xs font-bold uppercase text-white shadow-brutal transition hover:bg-amar-red-bright active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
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
                className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-amar-green px-4 py-3 text-center font-heading text-xs font-bold uppercase text-white shadow-brutal transition hover:bg-amar-green-bright active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                <span className="leading-snug">{currentCard.rightChoice.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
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
          { label: 'Days Survived', value: `${daysSurvived} / ${TERM_LENGTH} Days` },
          { label: 'Final Integrity', value: `${stats.integrity} / 100` },
        ]}
        onPlayAgain={handleRestart}
      />
    </main>
  );
}
