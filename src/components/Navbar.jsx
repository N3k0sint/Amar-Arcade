'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Edit3,
  ShieldCheck,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getStoredNickname,
  NICKNAME_EVENT,
  saveStoredNickname,
} from '@/lib/player';
import { isMuted, playClick, playCollect, toggleMute } from '@/lib/sound';
import LeaderboardModal from './LeaderboardModal';

export default function Navbar() {
  const pathname = usePathname();
  const inGame = pathname?.startsWith('/play/');

  const [nickname, setNickname] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [muted, setMuted] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    setNickname(getStoredNickname());
    setMuted(isMuted());

    const handleNicknameSync = (e) => {
      setNickname(e.detail ?? getStoredNickname());
    };
    window.addEventListener(NICKNAME_EVENT, handleNicknameSync);
    return () => window.removeEventListener(NICKNAME_EVENT, handleNicknameSync);
  }, []);

  const handleSaveInline = (e) => {
    e.preventDefault();
    const saved = saveStoredNickname(draft);
    if (saved) {
      playCollect();
      setNickname(saved);
      setEditing(false);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = toggleMute();
    setMuted(nextMuted);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          {/* Left: Brand Logo + Back to HQ when inside a game */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              onClick={() => playClick()}
              className="group flex min-h-[44px] items-center gap-2 text-left sm:gap-2.5"
              aria-label="AMAR HQ"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)] transition-transform group-hover:scale-105">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className={inGame ? 'hidden min-w-0 sm:block' : 'min-w-0'}>
                <div className="truncate font-arcade text-[11px] font-bold tracking-wider text-emerald-400 sm:text-sm">
                  AMAR HQ
                </div>
                <p className="hidden text-[11px] font-medium tracking-wide text-slate-400 sm:block">
                  INTEGRITY ARCADE
                </p>
              </div>
            </Link>

            {inGame && (
              <Link
                href="/"
                onClick={() => playClick()}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/50 hover:bg-slate-800 hover:text-emerald-300 sm:ml-1 sm:px-3 sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Back to HQ</span>
                <span className="sm:hidden">HQ</span>
              </Link>
            )}
          </div>

          {/* Right: Editable Nickname + Leaderboard + Sound Mute */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {editing ? (
              <form onSubmit={handleSaveInline} className="flex items-center gap-1">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={16}
                  placeholder="Codename"
                  aria-label="Edit player nickname"
                  autoFocus
                  className="h-11 w-24 rounded-lg border border-emerald-400/60 bg-slate-900 px-2 font-mono text-xs text-white outline-none sm:w-36 sm:px-2.5 sm:text-sm"
                />
                <button
                  type="submit"
                  aria-label="Save nickname"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg bg-emerald-500 text-slate-950 transition hover:bg-emerald-400"
                >
                  <Check className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setDraft(nickname);
                  setEditing(true);
                }}
                title="Click to edit your agent codename"
                className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs transition hover:border-amber-400/50 sm:gap-2 sm:px-3 sm:text-sm"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-amber-400 sm:h-4 sm:w-4" />
                <span className="max-w-[74px] truncate font-mono font-semibold text-slate-100 sm:max-w-[140px]">
                  {nickname || 'Set Name'}
                </span>
                <Edit3 className="hidden h-3 w-3 text-slate-400 sm:inline" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playClick();
                setShowLeaderboard(true);
              }}
              aria-label="Open Leaderboard"
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 sm:px-3.5 sm:text-sm"
            >
              <Trophy className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Leaderboard</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute arcade sound effects' : 'Mute arcade sound effects'}
              title={muted ? 'Sound Off — Click to Unmute' : 'Sound On — Click to Mute'}
              className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition ${
                muted
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        currentNickname={nickname}
      />
    </>
  );
}
