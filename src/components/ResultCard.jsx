'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, EyeOff, Home, Lightbulb, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { getIntegrityFact } from '@/lib/integrityFacts';
import {
  getHideOnLeaderboard,
  getOrCreatePlayerToken,
  getStoredNickname,
} from '@/lib/player';
import { playClick } from '@/lib/sound';
import LeaderboardModal from './LeaderboardModal';

export function getIntegrityRank(score) {
  const numeric = Number(score) || 0;
  if (numeric >= 1000) {
    return {
      title: 'Untouchable Legend',
      tagline: 'Bribes bounce right off your clipboard.',
      accent: 'bg-amber-300 text-zinc-950',
    };
  }
  if (numeric >= 500) {
    return {
      title: 'Certified Whistleblower',
      tagline: 'Not a single shady invoice escapes your gaze.',
      accent: 'bg-emerald-400 text-zinc-950',
    };
  }
  if (numeric >= 200) {
    return {
      title: 'Sharp Inspector',
      tagline: 'Solid fieldwork. Keep that red-flag radar sharp!',
      accent: 'bg-sky-300 text-zinc-950',
    };
  }
  return {
    title: 'Intern Auditor',
    tagline: 'Everyone starts somewhere—watch out for corruption traps!',
    accent: 'bg-rose-400 text-zinc-950',
  };
}

export default function ResultCard({
  isOpen,
  game,
  gameKey = 'audit_run',
  gameTitle = 'Mission Complete',
  nickname: propNickname,
  score = 0,
  rankTitle,
  subtitle,
  stats = [],
  onPlayAgain,
  onBackToHub,
}) {
  const resolvedGameKey = game || gameKey;
  const router = useRouter();
  const submittedRef = useRef(false);

  const [resolvedNickname, setResolvedNickname] = useState(propNickname || '');
  const [syncStatus, setSyncStatus] = useState('idle');
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [intelFact, setIntelFact] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      submittedRef.current = false;
      setSyncStatus('idle');
      setIsNewRecord(false);
      setIntelFact(null);
      return;
    }

    setIntelFact(getIntegrityFact(resolvedGameKey));

    const activeName = (propNickname || getStoredNickname() || 'Guest Agent').slice(0, 16);
    setResolvedNickname(activeName);

    if (submittedRef.current) return;
    submittedRef.current = true;

    if (getHideOnLeaderboard()) {
      setSyncStatus('private');
      return;
    }

    const postScore = async () => {
      setSyncStatus('saving');
      try {
        const res = await fetch('/api/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nickname: activeName,
            game: resolvedGameKey,
            score: Math.max(0, Math.floor(Number(score) || 0)),
            ownerToken: getOrCreatePlayerToken(),
          }),
        });
        if (!res.ok) throw new Error('Failed to post score');
        const json = await res.json();
        const beatBest = Boolean(json.isNewRecord);
        setIsNewRecord(beatBest);
        setSyncStatus('saved');

        // Celebrate new personal best with retro arcade confetti!
        if (beatBest && Number(score) > 0) {
          confetti({
            particleCount: 75,
            spread: 72,
            origin: { y: 0.58 },
            colors: ['#10b981', '#fbbf24', '#f43f5e', '#38bdf8'],
          });
        }
      } catch {
        setSyncStatus('error');
      }
    };

    postScore();
  }, [isOpen, propNickname, resolvedGameKey, score]);

  if (!isOpen) return null;

  const computedRank = getIntegrityRank(score);
  const displayRank = rankTitle || computedRank.title;

  const handleBack = () => {
    playClick();
    if (onBackToHub) {
      onBackToHub();
    } else {
      router.push('/');
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-card-title"
      >
        <motion.div
          initial={{ scale: 0.9, y: 16, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="arcade-scanlines relative my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-xl border-4 border-black bg-[#fdfbf4] text-zinc-950 shadow-brutal-lg dark:border-emerald-400 dark:bg-[#111827] dark:text-zinc-100"
        >
          {/* Top chunky stripe */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b-4 border-black bg-zinc-950 px-3.5 py-2 text-white dark:border-emerald-400/50 sm:px-4 sm:py-2.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-arcade text-[10px] uppercase tracking-wider text-emerald-400 sm:text-[11px]">
              <Award className="h-4 w-4 shrink-0" />
              <span className="truncate">{gameTitle}</span>
            </span>

            {isNewRecord && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded border-2 border-black bg-amber-400 px-2 py-0.5 font-arcade text-[9px] font-bold text-zinc-950 sm:text-[10px]">
                <Sparkles className="h-3 w-3" />
                NEW BEST!
              </span>
            )}
          </div>

          <div className="p-4 sm:p-6">
            <div className="text-center">
              <div className="mx-auto mb-2 h-12 w-12 overflow-hidden rounded-xl border-2 border-amar-gold bg-amar-navy shadow-brutal-sm sm:mb-3 sm:h-16 sm:w-16">
                <img
                  src="/assets/characters/integrity-guardian.jpg"
                  alt="Integrity Guardian Trophy"
                  className="pixel-art h-full w-full object-cover"
                />
              </div>

              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 sm:text-xs">
                AGENT:{' '}
                <span className="text-zinc-950 dark:text-white">
                  {resolvedNickname || 'Guest Agent'}
                </span>
              </p>

              <div className="mt-2 flex items-center justify-center gap-2 text-amber-500 dark:text-amber-400 sm:mt-3">
                <Trophy className="h-6 w-6 sm:h-7 sm:w-7" />
                <span
                  id="result-card-title"
                  className="font-arcade text-3xl font-bold tracking-tight sm:text-4xl"
                >
                  {Number(score).toLocaleString()}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 sm:mt-1 sm:text-[11px]">
                INTEGRITY SCORE
              </p>

              <div
                className={`mt-3 rounded-xl border-2 border-black px-3.5 py-2.5 shadow-brutal-sm sm:mt-4 sm:px-4 sm:py-3 ${computedRank.accent}`}
              >
                <p className="font-mono text-[9px] font-bold uppercase tracking-widest opacity-80 sm:text-[10px]">
                  ASSIGNED RANK
                </p>
                <p className="mt-0.5 font-arcade text-sm font-bold sm:text-lg">
                  {displayRank}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold leading-snug opacity-90 sm:mt-1 sm:text-xs">
                  {subtitle || computedRank.tagline}
                </p>
              </div>

              <div className="mt-2.5 font-mono text-[11px] font-bold sm:mt-3">
                {syncStatus === 'saving' && (
                  <span className="text-zinc-500 dark:text-zinc-400">
                    Syncing score to AMAR Leaderboard...
                  </span>
                )}
                {syncStatus === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Score synced to Leaderboard
                  </span>
                )}
                {syncStatus === 'private' && (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <EyeOff className="h-3.5 w-3.5" />
                    Private Mode — Name hidden from public leaderboard
                  </span>
                )}
                {syncStatus === 'error' && (
                  <span className="text-rose-600 dark:text-rose-400">
                    Offline mode — score not synced
                  </span>
                )}
              </div>
            </div>

            {stats.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4 sm:gap-2.5">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border-2 border-black bg-white px-2.5 py-1.5 text-center shadow-brutal-sm dark:bg-zinc-900 sm:px-3 sm:py-2"
                  >
                    <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:text-[10px]">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-extrabold text-zinc-950 dark:text-white sm:text-sm">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {intelFact && (
              <div className="mt-3 rounded-lg border-2 border-amar-gold/70 bg-amber-50/90 p-2.5 text-left dark:border-amar-gold/50 dark:bg-amar-navy-deep/90 sm:mt-4 sm:p-3">
                <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-amber-800 dark:text-amar-gold sm:text-[10px]">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amar-gold" />
                  <span>INTEGRITY INTEL</span>
                  <span className="ml-auto rounded border border-amar-gold/50 bg-white/80 px-1.5 py-0.5 text-[8px] text-amar-navy dark:bg-amar-navy dark:text-amar-silver sm:text-[9px]">
                    {intelFact.tag}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-medium leading-snug text-zinc-800 dark:text-amar-silver/90 sm:text-xs">
                  {intelFact.text}
                </p>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:gap-2.5">
              <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    onPlayAgain?.();
                  }}
                  className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-black bg-emerald-400 px-3 py-2 font-arcade text-[10px] font-bold text-zinc-950 shadow-brutal-sm transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:min-h-[48px] sm:gap-2 sm:px-4 sm:text-xs"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>PLAY AGAIN</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setShowLeaderboard(true);
                  }}
                  className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-black bg-amber-400 px-3 py-2 font-arcade text-[10px] font-bold text-zinc-950 shadow-brutal-sm transition hover:bg-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:min-h-[48px] sm:gap-2 sm:px-4 sm:text-xs"
                >
                  <Trophy className="h-4 w-4 shrink-0" />
                  <span>RANKS</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleBack}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase text-zinc-950 shadow-brutal-sm transition hover:bg-zinc-200 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 sm:min-h-[46px]"
              >
                <Home className="h-4 w-4" />
                Back to HQ
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        initialTab={resolvedGameKey}
        currentNickname={resolvedNickname}
      />
    </>
  );
}
