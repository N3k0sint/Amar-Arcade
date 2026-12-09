'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Edit3,
  Moon,
  Sun,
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
import { getStoredTheme, THEME_EVENT, toggleTheme } from '@/lib/theme';
import LeaderboardModal from './LeaderboardModal';

export default function Navbar() {
  const pathname = usePathname();
  const inGame = pathname?.startsWith('/play/');

  const [nickname, setNickname] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [muted, setMuted] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    setNickname(getStoredNickname());
    setMuted(isMuted());
    setTheme(getStoredTheme());

    const handleNicknameSync = (e) => {
      setNickname(e.detail ?? getStoredNickname());
    };
    const handleThemeSync = (e) => {
      setTheme(e.detail ?? getStoredTheme());
    };
    window.addEventListener(NICKNAME_EVENT, handleNicknameSync);
    window.addEventListener(THEME_EVENT, handleThemeSync);
    return () => {
      window.removeEventListener(NICKNAME_EVENT, handleNicknameSync);
      window.removeEventListener(THEME_EVENT, handleThemeSync);
    };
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

  const handleToggleTheme = () => {
    playClick();
    const nextTheme = toggleTheme();
    setTheme(nextTheme);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b-4 border-black bg-amber-50 dark:border-emerald-500/80 dark:bg-[#111827]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          {/* Left: AMAR Crest + Back to HQ */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              onClick={() => playClick()}
              className="group flex min-h-[44px] items-center gap-2 text-left sm:gap-2.5"
              aria-label="AMAR HQ"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-black bg-white p-0.5 shadow-brutal-sm transition-transform group-hover:-rotate-3">
                <img
                  src="/amar-icon.png"
                  alt="AMAR MIIT Logo"
                  className="h-full w-full rounded object-contain"
                />
              </div>
              <div className={inGame ? 'hidden min-w-0 sm:block' : 'hidden min-w-0 sm:block'}>
                <div className="truncate font-arcade text-sm font-bold tracking-wider text-zinc-950 dark:text-emerald-400 sm:text-base">
                  AMAR HQ
                </div>
                <p className="hidden font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-600 dark:text-zinc-400 sm:block">
                  TERMINAL v2.0
                </p>
              </div>
            </Link>

            {inGame && (
              <Link
                href="/"
                onClick={() => playClick()}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-2 font-mono text-xs font-bold uppercase text-zinc-950 shadow-brutal-sm transition hover:bg-amber-200 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 sm:px-3"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Back to HQ</span>
                <span className="sm:hidden">HQ</span>
              </Link>
            )}
          </div>

          {/* Right: Codename + Leaderboard + Theme + Mute */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
                  className="h-11 w-24 rounded-lg border-2 border-black bg-white px-2 font-mono text-xs font-bold text-zinc-950 outline-none focus:bg-amber-50 dark:bg-zinc-900 dark:text-white sm:w-36 sm:px-2.5 sm:text-sm"
                />
                <button
                  type="submit"
                  aria-label="Save nickname"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-emerald-400 text-zinc-950 shadow-brutal-sm transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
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
                className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border-2 border-black bg-white px-2 py-1.5 text-xs font-bold text-zinc-950 shadow-brutal-sm transition hover:bg-amber-100 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 sm:gap-2 sm:px-3 sm:text-sm"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400 sm:h-4 sm:w-4" />
                <span className={`${inGame ? 'max-w-[52px]' : 'max-w-[68px]'} truncate font-mono font-bold sm:max-w-[130px]`}>
                  {nickname || 'Set Name'}
                </span>
                <Edit3 className="hidden h-3 w-3 text-zinc-500 sm:inline" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playClick();
                setShowLeaderboard(true);
              }}
              aria-label="Open Leaderboard"
              className="inline-flex h-11 min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-black bg-amber-400 px-2.5 py-2 font-arcade text-xs font-bold text-zinc-950 shadow-brutal-sm transition hover:bg-amber-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:px-3.5"
            >
              <Trophy className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">RANKS</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-white text-zinc-900 shadow-brutal-sm transition hover:bg-amber-100 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none dark:bg-zinc-900 dark:text-amber-300 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute arcade sound effects' : 'Mute arcade sound effects'}
              title={muted ? 'Sound Off — Click to Unmute' : 'Sound On — Click to Mute'}
              className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-black shadow-brutal-sm transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                muted
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300'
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
