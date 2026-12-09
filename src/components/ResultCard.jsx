'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, CheckCircle2, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { getStoredNickname } from '@/lib/player';
import { playClick } from '@/lib/sound';
import LeaderboardModal from './LeaderboardModal';

export function getIntegrityRank(score) {
  const numeric = Number(score) || 0;
  if (numeric >= 1000) {
    return {
      title: 'Untouchable Legend',
      tagline: 'Bribes bounce right off your clipboard.',
      accent: 'text-amber-300 border-amber-400/40 bg-amber-500/15',
    };
  }
  if (numeric >= 500) {
    return {
      title: 'Certified Whistleblower',
      tagline: 'Not a single shady invoice escapes your gaze.',
      accent: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15',
    };
  }
  if (numeric >= 200) {
    return {
      title: 'Sharp Inspector',
      tagline: 'Solid fieldwork. Keep that red-flag radar sharp!',
      accent: 'text-sky-300 border-sky-400/40 bg-sky-500/15',
    };
  }
  return {
    title: 'Intern Auditor',
    tagline: 'Everyone starts somewhere—watch out for corruption traps!',
    accent: 'text-rose-300 border-rose-400/40 bg-rose-500/15',
  };
}

export default function ResultCard({
  isOpen,
  game,
  gameKey = 'audit_run', // 'audit_run' | 'approve_reject' | 'integrity_swipe'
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
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      submittedRef.current = false;
      setSyncStatus('idle');
      setIsNewRecord(false);
      return;
    }

    const activeName = (propNickname || getStoredNickname() || 'Guest Agent').slice(0, 16);
    setResolvedNickname(activeName);

    if (submittedRef.current) return;
    submittedRef.current = true;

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
          }),
        });
        if (!res.ok) throw new Error('Failed to post score');
        const json = await res.json();
        setIsNewRecord(Boolean(json.isNewRecord));
        setSyncStatus('saved');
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
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-card-title"
      >
        <div className="arcade-scanlines relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900 shadow-[0_0_50px_rgba(16,185,129,0.18)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" />

          <div className="p-6 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Award className="h-3.5 w-3.5" />
                {gameTitle}
              </span>

              {isNewRecord && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  NEW BEST
                </span>
              )}
            </div>

            <div className="mt-5 text-center">
              <p className="font-mono text-xs uppercase tracking-widest text-slate-400">
                Agent: <span className="text-slate-100">{resolvedNickname || 'Guest Agent'}</span>
              </p>

              <div className="mt-3 flex items-center justify-center gap-2 text-amber-400">
                <Trophy className="h-7 w-7" />
                <span
                  id="result-card-title"
                  className="font-arcade text-3xl font-bold tracking-tight sm:text-4xl"
                >
                  {Number(score).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-xs uppercase tracking-widest text-slate-400">
                Integrity Score
              </p>

              <div className={`mt-5 rounded-xl border px-4 py-3 ${computedRank.accent}`}>
                <p className="text-[11px] font-semibold uppercase tracking-widest opacity-80">
                  Integrity Rank
                </p>
                <p className="mt-0.5 text-base font-bold sm:text-lg">{displayRank}</p>
                <p className="mt-1 text-xs opacity-85">
                  {subtitle || computedRank.tagline}
                </p>
              </div>

              <div className="mt-3 font-mono text-[11px]">
                {syncStatus === 'saving' && (
                  <span className="text-slate-400">Syncing score to AMAR Leaderboard...</span>
                )}
                {syncStatus === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Score synced to Leaderboard
                  </span>
                )}
                {syncStatus === 'error' && (
                  <span className="text-rose-400">Offline mode — score not synced</span>
                )}
              </div>
            </div>

            {stats.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-center"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-slate-100">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    onPlayAgain?.();
                  }}
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition hover:bg-emerald-400"
                >
                  <RotateCcw className="h-4 w-4" />
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setShowLeaderboard(true);
                  }}
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-sm font-bold text-amber-300 transition hover:bg-amber-500/25"
                >
                  <Trophy className="h-4 w-4" />
                  View Leaderboard
                </button>
              </div>

              <button
                type="button"
                onClick={handleBack}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
              >
                <Home className="h-4 w-4" />
                Back to HQ
              </button>
            </div>
          </div>
        </div>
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
