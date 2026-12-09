'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Flame,
  HelpCircle,
  Play,
  ShieldAlert,
  Stamp,
  StickyNote,
  Store,
  Trophy,
  XCircle,
} from 'lucide-react';
import ResultCard from '@/components/ResultCard';
import {
  playClick,
  playCollect,
  playError,
  playPaper,
  playStamp,
  playWin,
} from '@/lib/sound';
import { shuffleDocuments } from './documentsData';

const SHIFT_DURATION = 60;
const BASE_POINTS = 100;
const STREAK_BONUS = 25;
const WRONG_PENALTY_SEC = 5;

function getDeskRank(score) {
  if (score >= 1600) {
    return {
      title: 'Supreme Treasury Sentinel',
      tagline: 'Lightning stamps—zero bribes slipped past your desk!',
    };
  }
  if (score >= 1000) {
    return {
      title: 'Chief Procurement Auditor',
      tagline: 'Sharp eyes and iron integrity under pressure!',
    };
  }
  if (score >= 500) {
    return {
      title: 'Certified Invoice Hawk',
      tagline: 'Solid shift! Keep that streak alive for 1,000+!',
    };
  }
  return {
    title: 'Rookie Stamp Clerk',
    tagline: 'Watch the amounts, dates, and shady sticky notes!',
  };
}

export default function ApproveRejectPage() {
  const [phase, setPhase] = useState('ready');
  const [deck, setDeck] = useState([]);
  const [docIndex, setDocIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SHIFT_DURATION);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [processedCount, setProcessedCount] = useState(0);

  const [stampOverlay, setStampOverlay] = useState(null);
  const [deskShake, setDeskShake] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [penaltyFlash, setPenaltyFlash] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const advanceTimerRef = useRef(null);
  const penaltyTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);

  const currentDoc = deck[docIndex] || null;

  const clearTimers = useCallback(() => {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    if (penaltyTimerRef.current) window.clearTimeout(penaltyTimerRef.current);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    advanceTimerRef.current = null;
    penaltyTimerRef.current = null;
    shakeTimerRef.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const startNewShift = useCallback(() => {
    clearTimers();
    playClick();
    setDeck(shuffleDocuments());
    setDocIndex(0);
    setTimeLeft(SHIFT_DURATION);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setProcessedCount(0);
    setStampOverlay(null);
    setDeskShake(false);
    setIsTransitioning(false);
    setPenaltyFlash(false);
    setFeedback(null);
    setPhase('playing');
    window.setTimeout(() => playPaper(), 80);
  }, [clearTimers]);

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft <= 0) {
      clearTimers();
      if (score >= 500) playWin();
      else playError();
      setPhase('finished');
    }
  }, [phase, timeLeft, score, clearTimers]);

  const advanceToNextDoc = useCallback(() => {
    setStampOverlay(null);
    setIsTransitioning(false);
    playPaper();
    setDocIndex((prev) => {
      if (prev + 1 < deck.length) return prev + 1;
      setDeck(shuffleDocuments());
      return 0;
    });
  }, [deck.length]);

  const handleDecision = useCallback(
    (decision) => {
      if (phase !== 'playing' || !currentDoc || isTransitioning) return;

      const choseApprove = decision === 'approve';
      const isCorrect = choseApprove ? !currentDoc.isCorrupt : currentDoc.isCorrupt;

      setIsTransitioning(true);
      setStampOverlay(choseApprove ? 'approved' : 'reported');
      setDeskShake(true);
      setProcessedCount((prev) => prev + 1);

      shakeTimerRef.current = window.setTimeout(() => setDeskShake(false), 160);

      if (isCorrect) {
        playStamp();
        const nextStreak = streak + 1;
        const streakBonus = nextStreak > 1 ? (nextStreak - 1) * STREAK_BONUS : 0;
        const earned = BASE_POINTS + streakBonus;

        if (nextStreak >= 3) {
          window.setTimeout(() => playCollect(), 90);
        }

        setScore((prev) => prev + earned);
        setStreak(nextStreak);
        setBestStreak((prev) => Math.max(prev, nextStreak));
        setCorrectCount((prev) => prev + 1);
        setFeedback({
          type: 'correct',
          headline:
            streakBonus > 0
              ? `+${earned} PTS (${nextStreak}× STREAK!)`
              : `+${earned} PTS — GOOD CALL!`,
          detail: currentDoc.reason,
        });

        advanceTimerRef.current = window.setTimeout(advanceToNextDoc, 440);
      } else {
        playError();
        setStreak(0);
        setPenaltyFlash(true);
        setTimeLeft((prev) => Math.max(0, prev - WRONG_PENALTY_SEC));

        const prefix = choseApprove ? 'MISSED A BRIBE!' : 'REJECTED A LEGIT CLAIM!';
        setFeedback({
          type: 'wrong',
          headline: `${prefix} (-${WRONG_PENALTY_SEC}s)`,
          detail: currentDoc.reason,
        });

        penaltyTimerRef.current = window.setTimeout(() => setPenaltyFlash(false), 650);
        advanceTimerRef.current = window.setTimeout(advanceToNextDoc, 820);
      }
    },
    [phase, currentDoc, isTransitioning, streak, advanceToNextDoc]
  );

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const onKeyDown = (e) => {
      if (e.repeat) return;
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleDecision('approve');
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleDecision('report');
      }
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleDecision]);

  const accuracy =
    processedCount > 0 ? Math.round((correctCount / processedCount) * 100) : 0;
  const rankInfo = getDeskRank(score);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-5 sm:px-6 sm:py-6">
      {/* Collapsible How to Play */}
      <section className="overflow-hidden rounded-xl border-2 border-black bg-[#fdfbf4] shadow-brutal-sm dark:border-amber-400/70 dark:bg-[#111827]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHowToPlay((prev) => !prev);
          }}
          aria-expanded={showHowToPlay}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left font-arcade text-xs font-bold uppercase text-zinc-950 transition hover:bg-amber-200 dark:text-amber-400 dark:hover:bg-zinc-800"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0" />
            HOW TO PLAY — APPROVE OR REJECT?
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${
              showHowToPlay ? 'rotate-180' : ''
            }`}
          />
        </button>
        {showHowToPlay && (
          <ul className="space-y-1.5 border-t-2 border-black bg-amber-50 px-4 py-3 font-mono text-xs leading-relaxed text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
            <li>
              • <strong>INSPECT:</strong> Check the Amount (RM), Vendor, Date, and any tilted
              yellow Sticky Note.
            </li>
            <li>
              • <strong>STAMP:</strong> Tap <strong>APPROVE</strong> (←) for clean claims or{' '}
              <strong>REPORT</strong> (→) for scams/kickbacks.
            </li>
            <li>
              • <strong>SCORING:</strong> +100 pts (+25× streak bonus). Wrong stamps cost{' '}
              <strong>-5 seconds</strong>!
            </li>
          </ul>
        )}
      </section>

      {/* Start Briefing Screen */}
      {phase === 'ready' && (
        <section className="desk-mat my-auto rounded-xl border-4 border-black p-5 shadow-brutal-lg sm:p-8">
          <div className="paper-grain mx-auto max-w-xl rounded-lg border-4 border-black p-6 text-center text-zinc-950 shadow-brutal">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg border-2 border-black bg-amber-400 text-zinc-950 shadow-brutal-sm">
              <Stamp className="h-7 w-7" />
            </div>

            <span className="mt-4 inline-block rounded border-2 border-black bg-rose-500 px-3 py-1 font-arcade text-[10px] font-bold uppercase text-white">
              DESK OPS • 60s AUDIT SHIFT
            </span>

            <h1 className="mt-4 font-arcade text-2xl text-zinc-950 sm:text-3xl">
              APPROVE OR REJECT?
            </h1>
            <p className="mt-3 font-typewriter text-sm leading-relaxed text-zinc-800 sm:text-base">
              You are the Student Council Procurement Officer. Process campus claims on the green
              audit mat—approve legit budgets and slam REPORT on inflated bills, fake dates, and
              &ldquo;duit kopi&rdquo; bribes!
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="rounded-lg border-2 border-black bg-emerald-300 p-2.5 font-bold">
                <p>+100 PTS</p>
                <p className="text-[10px] font-semibold">PER STAMP</p>
              </div>
              <div className="rounded-lg border-2 border-black bg-amber-300 p-2.5 font-bold">
                <p>+25× COMBO</p>
                <p className="text-[10px] font-semibold">STREAK</p>
              </div>
              <div className="rounded-lg border-2 border-black bg-rose-400 p-2.5 font-bold text-white">
                <p>-5 SEC</p>
                <p className="text-[10px] font-semibold">MISTAKE</p>
              </div>
            </div>

            <button
              type="button"
              onClick={startNewShift}
              className="mt-6 inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-amber-400 px-8 py-3 font-arcade text-sm font-bold uppercase text-zinc-950 shadow-brutal transition hover:bg-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:w-auto"
            >
              <Play className="h-5 w-5 fill-current" />
              START 60s SHIFT
            </button>
          </div>
        </section>
      )}

      {/* Active Auditor's Desk */}
      {phase !== 'ready' && (
        <>
          {/* Neo-Brutalist HUD Strip */}
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <div
              className={`min-w-0 rounded-lg border-2 border-black px-3 py-2 shadow-brutal-sm transition ${
                penaltyFlash
                  ? 'bg-rose-500 text-white'
                  : timeLeft <= 10
                    ? 'bg-rose-400 text-zinc-950'
                    : timeLeft <= 15
                      ? 'bg-amber-300 text-zinc-950'
                      : 'bg-[#fdfbf4] text-zinc-950 dark:bg-[#111827] dark:text-white'
              }`}
            >
              <p className="flex items-center justify-between font-mono text-[10px] font-extrabold uppercase opacity-80">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  TIME
                </span>
                {penaltyFlash && <span>-5s!</span>}
              </p>
              <p className="mt-0.5 font-arcade text-xl font-bold">{timeLeft}s</p>
            </div>

            <div className="min-w-0 rounded-lg border-2 border-black bg-[#fdfbf4] px-3 py-2 text-zinc-950 shadow-brutal-sm dark:bg-[#111827] dark:text-white">
              <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500 dark:text-zinc-400">
                <Trophy className="h-3 w-3 text-amber-500" />
                SCORE
              </p>
              <p className="mt-0.5 truncate font-arcade text-xl font-bold text-amber-600 dark:text-amber-400">
                {score.toLocaleString()}
              </p>
            </div>

            <div className="min-w-0 rounded-lg border-2 border-black bg-[#fdfbf4] px-3 py-2 text-zinc-950 shadow-brutal-sm dark:bg-[#111827] dark:text-white">
              <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500 dark:text-zinc-400">
                <Flame className="h-3 w-3 text-emerald-500" />
                STREAK
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 font-arcade text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {streak}×
                {streak >= 2 && (
                  <span className="rounded border border-black bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-zinc-950">
                    +{streak * STREAK_BONUS}
                  </span>
                )}
              </p>
            </div>

            <div className="min-w-0 rounded-lg border-2 border-black bg-[#fdfbf4] px-3 py-2 text-zinc-950 shadow-brutal-sm dark:bg-[#111827] dark:text-white">
              <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500 dark:text-zinc-400">
                <FileText className="h-3 w-3 text-sky-500" />
                AUDITED
              </p>
              <p className="mt-0.5 font-arcade text-xl font-bold">
                {processedCount}{' '}
                <span className="font-mono text-xs font-bold opacity-70">({accuracy}%)</span>
              </p>
            </div>
          </section>

          {/* Feedback Ticker */}
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2.5 rounded-lg border-2 border-black px-3.5 py-2.5 font-mono text-xs font-bold shadow-brutal-sm sm:text-sm ${
              feedback?.type === 'correct'
                ? 'bg-emerald-400 text-zinc-950'
                : feedback?.type === 'wrong'
                  ? 'bg-rose-500 text-white'
                  : 'bg-[#fdfbf4] text-zinc-800 dark:bg-[#111827] dark:text-zinc-300'
            }`}
          >
            {feedback?.type === 'correct' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : feedback?.type === 'wrong' ? (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            )}
            <div className="min-w-0 break-words leading-snug">
              {feedback ? (
                <>
                  <strong className="mr-1.5">{feedback.headline}</strong>
                  <span className="font-medium opacity-95">{feedback.detail}</span>
                </>
              ) : (
                'Inspect the claim on the green audit mat and slam APPROVE (←) or REPORT (→).'
              )}
            </div>
          </div>

          {/* Green Cutting-Mat Auditor's Desk with 150ms Screen Shake */}
          <motion.section
            animate={deskShake ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
            transition={{ duration: 0.15 }}
            className="desk-mat relative overflow-hidden rounded-xl border-4 border-black p-4 shadow-brutal-lg sm:p-6"
          >
            {/* Desk Mat Ruler Corner Label */}
            <div className="mb-3 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-200/70">
              <span>AMAR AUDIT MAT // CM-GRID</span>
              <span>DOC #{processedCount + 1}</span>
            </div>

            <div className="mx-auto w-full max-w-2xl">
              <AnimatePresence mode="wait">
                {currentDoc && (
                  <motion.div
                    key={`${currentDoc.id}-${processedCount}`}
                    initial={{ x: 220, opacity: 0, rotate: 3 }}
                    animate={{ x: 0, opacity: 1, rotate: 0 }}
                    exit={{ x: -220, opacity: 0, rotate: -4 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="paper-grain perforated-paper relative overflow-hidden border-2 border-black px-5 py-6 text-zinc-950 shadow-brutal-lg sm:px-7 sm:py-7"
                  >
                    {/* Official Form Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-black pb-3">
                      <div>
                        <p className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-zinc-600">
                          FORM AMAR-09 // OFFICIAL PROCUREMENT CLAIM
                        </p>
                        <h2 className="mt-1 font-typewriter text-xl font-bold leading-snug text-zinc-950 sm:text-2xl">
                          {currentDoc.title}
                        </h2>
                      </div>
                      <span className="border-2 border-black bg-zinc-950 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
                        {currentDoc.docCode}
                      </span>
                    </div>

                    {/* Typewriter Metadata Grid */}
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="border-2 border-black bg-white/80 p-2.5">
                        <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500">
                          <Store className="h-3.5 w-3.5" />
                          VENDOR / PAYEE
                        </p>
                        <p className="mt-1 break-words font-typewriter text-sm font-bold text-zinc-950">
                          {currentDoc.vendorName}
                        </p>
                      </div>

                      <div className="border-2 border-black bg-white/80 p-2.5">
                        <p className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-zinc-500">
                          <Calendar className="h-3.5 w-3.5" />
                          INVOICE DATE
                        </p>
                        <p className="mt-1 font-typewriter text-sm font-bold text-zinc-950">
                          {currentDoc.date}
                        </p>
                      </div>

                      <div className="border-2 border-black bg-amber-200 p-2.5">
                        <p className="font-mono text-[10px] font-extrabold uppercase text-amber-950">
                          CLAIM AMOUNT
                        </p>
                        <p className="mt-1 font-typewriter text-lg font-extrabold text-zinc-950">
                          {currentDoc.amount}
                        </p>
                      </div>
                    </div>

                    {/* Description */}
                    <div className="mt-3.5 border-2 border-black bg-white/85 p-3">
                      <p className="font-mono text-[10px] font-extrabold uppercase text-zinc-500">
                        ITEMIZED PARTICULARS
                      </p>
                      <p className="mt-1.5 font-typewriter text-sm leading-relaxed text-zinc-900 sm:text-base">
                        {currentDoc.description}
                      </p>
                    </div>

                    {/* Tilted Yellow Sticky Note */}
                    {currentDoc.stickyNote && (
                      <div className="mt-4 -rotate-2 border-2 border-black bg-amber-300 p-3 text-zinc-950 shadow-brutal-sm">
                        <p className="flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase text-amber-950">
                          <StickyNote className="h-3.5 w-3.5" />
                          ATTACHED STICKY NOTE
                        </p>
                        <p className="mt-1 font-typewriter text-sm font-bold italic leading-snug">
                          &ldquo;{currentDoc.stickyNote}&rdquo;
                        </p>
                      </div>
                    )}

                    {/* Slamming Ink Rubber Stamp Overlay */}
                    {stampOverlay && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10">
                        <motion.div
                          initial={{ scale: 2.5, opacity: 0, rotate: -24 }}
                          animate={{ scale: 1, opacity: 1, rotate: -12 }}
                          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                          className={`rounded-lg border-4 px-6 py-2.5 font-arcade text-2xl font-black uppercase tracking-widest shadow-brutal sm:text-3xl ${
                            stampOverlay === 'approved'
                              ? 'border-emerald-700 bg-emerald-100/95 text-emerald-800'
                              : 'border-rose-700 bg-rose-100/95 text-rose-700'
                          }`}
                        >
                          {stampOverlay === 'approved' ? 'APPROVED' : 'REPORTED'}
                        </motion.div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Big Tactile Stamp Buttons */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
                <button
                  type="button"
                  disabled={isTransitioning || phase !== 'playing'}
                  onClick={() => handleDecision('approve')}
                  className="flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-emerald-400 px-4 py-3 font-arcade text-sm font-bold uppercase text-zinc-950 shadow-brutal transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>APPROVE</span>
                  <span className="hidden items-center rounded border border-black bg-white/70 px-1.5 py-0.5 font-mono text-xs sm:inline-flex">
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isTransitioning || phase !== 'playing'}
                  onClick={() => handleDecision('report')}
                  className="flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-rose-500 px-4 py-3 font-arcade text-sm font-bold uppercase text-white shadow-brutal transition hover:bg-rose-400 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  <AlertOctagon className="h-5 w-5 shrink-0" />
                  <span>REPORT</span>
                  <span className="hidden items-center rounded border border-black bg-black/25 px-1.5 py-0.5 font-mono text-xs sm:inline-flex">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </div>
          </motion.section>
        </>
      )}

      <ResultCard
        isOpen={phase === 'finished'}
        game="approve_reject"
        gameTitle="Shift Complete • Audit Desk"
        score={score}
        rankTitle={rankInfo.title}
        subtitle={rankInfo.tagline}
        stats={[
          { label: 'Docs Processed', value: `${processedCount} (${accuracy}%)` },
          { label: 'Best Streak', value: `${bestStreak}×` },
        ]}
        onPlayAgain={startNewShift}
      />
    </main>
  );
}
