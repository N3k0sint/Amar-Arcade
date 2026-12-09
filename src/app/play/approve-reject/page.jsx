'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { playClick, playCollect, playError, playStamp, playWin } from '@/lib/sound';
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
  const [phase, setPhase] = useState('ready'); // 'ready' | 'playing' | 'finished'
  const [deck, setDeck] = useState([]);
  const [docIndex, setDocIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SHIFT_DURATION);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [processedCount, setProcessedCount] = useState(0);

  const [stampOverlay, setStampOverlay] = useState(null); // 'approved' | 'reported' | null
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [penaltyFlash, setPenaltyFlash] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'correct' | 'wrong', headline: string, detail: string }
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const advanceTimerRef = useRef(null);
  const penaltyTimerRef = useRef(null);

  const currentDoc = deck[docIndex] || null;

  const clearTimers = useCallback(() => {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (penaltyTimerRef.current) {
      window.clearTimeout(penaltyTimerRef.current);
      penaltyTimerRef.current = null;
    }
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
    setIsTransitioning(false);
    setPenaltyFlash(false);
    setFeedback(null);
    setPhase('playing');
  }, [clearTimers]);

  // Countdown timer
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

  // Trigger end of shift when timer hits 0
  useEffect(() => {
    if (phase === 'playing' && timeLeft <= 0) {
      clearTimers();
      if (score >= 500) {
        playWin();
      } else {
        playError();
      }
      setPhase('finished');
    }
  }, [phase, timeLeft, score, clearTimers]);

  const advanceToNextDoc = useCallback(() => {
    setStampOverlay(null);
    setIsTransitioning(false);
    setDocIndex((prev) => {
      if (prev + 1 < deck.length) {
        return prev + 1;
      }
      // Player cleared the whole deck — reshuffle seamlessly for endless 60s scoring!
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
      setProcessedCount((prev) => prev + 1);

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
              ? `+${earned} pts (${nextStreak}× Streak! +${streakBonus} bonus)`
              : `+${earned} pts — Good call!`,
          detail: currentDoc.reason,
        });

        advanceTimerRef.current = window.setTimeout(advanceToNextDoc, 430);
      } else {
        playError();
        setStreak(0);
        setPenaltyFlash(true);
        setTimeLeft((prev) => Math.max(0, prev - WRONG_PENALTY_SEC));

        const prefix = choseApprove ? 'Missed a bribe!' : 'Rejected a legit claim!';
        setFeedback({
          type: 'wrong',
          headline: `${prefix} (-${WRONG_PENALTY_SEC}s)`,
          detail: currentDoc.reason,
        });

        penaltyTimerRef.current = window.setTimeout(() => {
          setPenaltyFlash(false);
        }, 650);

        advanceTimerRef.current = window.setTimeout(advanceToNextDoc, 820);
      }
    },
    [phase, currentDoc, isTransitioning, streak, advanceToNextDoc]
  );

  // Desktop Left / Right arrow key controls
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
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 overflow-x-hidden px-3 py-5 sm:px-6 sm:py-7">
      {/* Collapsible How to Play */}
      <section className="rounded-xl border border-amber-500/25 bg-slate-900/80">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowHowToPlay((prev) => !prev);
          }}
          aria-expanded={showHowToPlay}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-amber-300 transition hover:bg-slate-800/60 sm:text-sm"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0" />
            How to Play — Approve or Reject?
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
              • <strong>Inspect Fast:</strong> Check the <strong>Amount (RM)</strong>,{' '}
              <strong>Vendor</strong>, <strong>Date</strong>, and any attached{' '}
              <strong>Sticky Note</strong> before stamping.
            </li>
            <li>
              • <strong>Stamp Controls:</strong> Tap <strong>APPROVE</strong> (or press{' '}
              <code className="text-emerald-300">←</code>) for legit claims, and{' '}
              <strong>REPORT</strong> (or press <code className="text-rose-300">→</code>) for
              corrupt/inflated ones.
            </li>
            <li>
              • <strong>Scoring:</strong> +100 pts per correct stamp (+25 stacked streak bonus!).
              Wrong calls reset your streak and deduct <strong>5 seconds</strong>.
            </li>
          </ul>
        )}
      </section>

      {/* Start Briefing Screen */}
      {phase === 'ready' && (
        <section className="arcade-scanlines my-auto rounded-2xl border border-amber-500/35 bg-slate-900/90 p-6 text-center shadow-2xl sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-400">
            <Stamp className="h-8 w-8" />
          </div>

          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
            Desk Ops • 60-Second Audit Shift
          </span>

          <h1 className="mt-4 font-arcade text-lg text-white sm:text-2xl">
            APPROVE OR REJECT?
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
            You&apos;re the Student Council Procurement Officer. Process as many campus claims and
            invoices as you can in <strong>60 seconds</strong>—approve legitimate student budgets
            and report inflated bills, fake dates, and &ldquo;duit kopi&rdquo; kickbacks!
          </p>

          <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-2.5 text-center font-mono text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <p className="text-emerald-400 font-bold">+100 pts</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Per Correct</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <p className="text-amber-400 font-bold">+25× Streak</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Combo Bonus</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <p className="text-rose-400 font-bold">-5 sec</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Wrong Stamp</p>
            </div>
          </div>

          <div className="mt-8">
            <button
              type="button"
              onClick={startNewShift}
              className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-8 py-3.5 text-sm font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_25px_rgba(245,158,11,0.3)] transition hover:bg-amber-300 sm:w-auto"
            >
              <Play className="h-5 w-5 fill-current" />
              Start 60s Shift
            </button>
          </div>
        </section>
      )}

      {/* Active Shift Desk */}
      {phase !== 'ready' && (
        <>
          {/* Live HUD */}
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <div
              className={`min-w-0 rounded-xl border px-3.5 py-2.5 transition ${
                penaltyFlash
                  ? 'border-rose-500 bg-rose-500/20'
                  : timeLeft <= 10
                    ? 'border-rose-500/60 bg-rose-950/40'
                    : timeLeft <= 15
                      ? 'border-amber-500/50 bg-slate-900/90'
                      : 'border-slate-800 bg-slate-900/90'
              }`}
            >
              <p className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-amber-400" />
                  Time Left
                </span>
                {penaltyFlash && (
                  <span className="font-mono font-bold text-rose-400">-5s!</span>
                )}
              </p>
              <p
                className={`mt-1 font-mono text-lg font-bold ${
                  timeLeft <= 10
                    ? 'text-rose-400'
                    : timeLeft <= 15
                      ? 'text-amber-400'
                      : 'text-slate-100'
                }`}
              >
                {timeLeft}s
              </p>
            </div>

            <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Trophy className="h-3 w-3 text-amber-400" />
                Score
              </p>
              <p className="mt-1 truncate font-arcade text-base font-bold text-amber-400 sm:text-lg">
                {score.toLocaleString()}
              </p>
            </div>

            <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Flame className="h-3 w-3 text-emerald-400" />
                Streak
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-lg font-bold text-emerald-400">
                {streak}×
                {streak >= 2 && (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                    +{streak * STREAK_BONUS}
                  </span>
                )}
              </p>
            </div>

            <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <FileText className="h-3 w-3 text-sky-400" />
                Processed
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-slate-100">
                {processedCount}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({accuracy}%)
                </span>
              </p>
            </div>
          </section>

          {/* Live Feedback Strip */}
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${
              feedback?.type === 'correct'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : feedback?.type === 'wrong'
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                  : 'border-slate-800 bg-slate-900/75 text-slate-400'
            }`}
          >
            {feedback?.type === 'correct' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : feedback?.type === 'wrong' ? (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            )}
            <div className="min-w-0 break-words leading-snug">
              {feedback ? (
                <>
                  <strong className="mr-1.5">{feedback.headline}</strong>
                  <span className="opacity-90">{feedback.detail}</span>
                </>
              ) : (
                'Review the document on your desk and stamp APPROVE (←) or REPORT (→).'
              )}
            </div>
          </div>

          {/* Paper Document Desk */}
          {currentDoc && (
            <section className="relative mx-auto w-full max-w-2xl">
              <div
                key={currentDoc.id + '-' + processedCount}
                className={`relative overflow-hidden rounded-2xl border-2 border-stone-300 bg-[#faf6ec] p-5 text-slate-900 shadow-[0_18px_45px_rgba(0,0,0,0.45)] transition-all duration-200 sm:p-7 ${
                  stampOverlay ? 'scale-[0.985]' : 'scale-100'
                }`}
              >
                {/* Top Official Header Band */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-stone-300 pb-3">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-stone-500">
                      Campus Finance &amp; Procurement Claim
                    </p>
                    <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                      {currentDoc.title}
                    </h2>
                  </div>
                  <span className="rounded-md border border-stone-300 bg-stone-200/80 px-2.5 py-1 font-mono text-xs font-bold text-stone-700">
                    {currentDoc.docCode}
                  </span>
                </div>

                {/* Metadata Grid */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-stone-200 bg-white/80 p-3">
                    <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      <Store className="h-3.5 w-3.5 text-stone-400" />
                      Vendor / Payee
                    </p>
                    <p className="mt-1 break-words text-sm font-bold text-slate-900">
                      {currentDoc.vendorName}
                    </p>
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-white/80 p-3">
                    <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      <Calendar className="h-3.5 w-3.5 text-stone-400" />
                      Invoice Date
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                      {currentDoc.date}
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800">
                      Claim Amount
                    </p>
                    <p className="mt-1 font-mono text-base font-extrabold text-amber-950 sm:text-lg">
                      {currentDoc.amount}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <div className="mt-4 rounded-xl border border-stone-200 bg-white/90 p-3.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Itemized Description
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                    {currentDoc.description}
                  </p>
                </div>

                {/* Optional Attached Sticky Note */}
                {currentDoc.stickyNote && (
                  <div className="mt-4 -rotate-1 rounded-xl border border-amber-300 bg-amber-200/95 p-3.5 text-amber-950 shadow-md">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-900">
                      <StickyNote className="h-3.5 w-3.5" />
                      Attached Sticky Note
                    </p>
                    <p className="mt-1 text-sm font-semibold italic leading-snug">
                      &ldquo;{currentDoc.stickyNote}&rdquo;
                    </p>
                  </div>
                )}

                {/* Visual Rubber Stamp Overlay */}
                {stampOverlay && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/15 backdrop-blur-[1px]">
                    <div
                      className={`-rotate-12 rounded-xl border-4 px-6 py-2.5 font-arcade text-xl font-black uppercase tracking-widest shadow-2xl sm:text-2xl ${
                        stampOverlay === 'approved'
                          ? 'border-emerald-600 bg-emerald-50/90 text-emerald-700'
                          : 'border-rose-600 bg-rose-50/90 text-rose-700'
                      }`}
                    >
                      {stampOverlay === 'approved' ? 'APPROVED' : 'REPORTED'}
                    </div>
                  </div>
                )}
              </div>

              {/* Big Stamp Action Buttons */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
                <button
                  type="button"
                  disabled={isTransitioning || phase !== 'playing'}
                  onClick={() => handleDecision('approve')}
                  className="group flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400/70 bg-emerald-500 px-4 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.28)] transition hover:bg-emerald-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>APPROVE</span>
                  <span className="hidden items-center rounded bg-slate-950/15 px-1.5 py-0.5 font-mono text-xs sm:inline-flex">
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isTransitioning || phase !== 'playing'}
                  onClick={() => handleDecision('report')}
                  className="group flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-rose-400/70 bg-rose-500 px-4 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-[0_0_25px_rgba(244,63,94,0.28)] transition hover:bg-rose-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  <AlertOctagon className="h-5 w-5 shrink-0" />
                  <span>REPORT</span>
                  <span className="hidden items-center rounded bg-slate-950/20 px-1.5 py-0.5 font-mono text-xs sm:inline-flex">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {/* Time Up -> ResultCard auto-submits to /api/leaderboard with game="approve_reject" */}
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
