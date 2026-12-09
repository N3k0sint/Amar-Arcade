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
      <header className="sticky top-0 z-40 border-b-2 border-amar-navy/20 bg-white shadow-sm dark:border-amar-gold/50 dark:bg-amar-navy">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          {/* Left: AMAR Crest + Back to HQ */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              onClick={() => playClick()}
              className="group flex min-h-[44px] items-center gap-2 text-left sm:gap-2.5"
              aria-label="AMAR HQ"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-amar-gold bg-amber-50 p-0.5 shadow-brutal-sm transition-transform group-hover:-rotate-3 dark:bg-amar-navy-deep">
                <img
                  src={theme === 'light' ? '/amar-icon-light.png' : '/amar-icon.png'}
                  alt="AMAR MIIT Logo"
                  className="pixel-art h-full w-full object-contain"
                />
              </div>
              <div className="hidden min-w-0 sm:block">
                <div className="truncate font-heading text-sm font-bold tracking-wider text-amar-navy dark:text-amar-gold sm:text-base">
                  AMAR HQ
                </div>
                <p className="hidden font-mono text-[10px] font-semibold uppercase tracking-widest text-amar-graphite dark:text-amar-silver/70 sm:block">
                  INTEGRITY ARCADE
                </p>
              </div>
            </Link>

            {inGame && (
              <Link
                href="/"
                onClick={() => playClick()}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border-2 border-amar-navy/30 bg-amar-silver/60 px-2.5 py-2 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:border-amar-gold hover:bg-amar-gold/20 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver dark:hover:border-amar-gold dark:hover:text-amar-gold sm:px-3"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Back to HQ</span>
                <span className="sm:hidden">HQ</span>
              </Link>
            )}
          </div>

          {/* Right: Institutional Navy & Gold Controls */}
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
                  className="h-11 w-24 rounded-lg border-2 border-amar-gold bg-white px-2 font-mono text-xs font-bold text-amar-navy outline-none dark:bg-amar-navy-deep dark:text-white sm:w-36 sm:px-2.5 sm:text-sm"
                />
                <button
                  type="submit"
                  aria-label="Save nickname"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-amar-gold text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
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
                className="flex min-h-[44px] min-w-0 cursor-pointer items-center gap-1 rounded-lg border-2 border-amar-navy/30 bg-amar-silver/60 px-2 py-1.5 text-xs font-semibold text-amar-navy shadow-brutal-sm transition hover:border-amar-gold active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver dark:hover:border-amar-gold sm:gap-2 sm:px-3 sm:text-sm"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-amar-gold sm:h-4 sm:w-4" />
                <span className={`${inGame ? 'max-w-[42px]' : 'max-w-[72px]'} truncate font-mono font-bold sm:max-w-[130px]`}>
                  {nickname || 'Set Name'}
                </span>
                <Edit3 className="hidden h-3 w-3 opacity-60 sm:inline" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playClick();
                setShowLeaderboard(true);
              }}
              aria-label="Open Leaderboard"
              className="inline-flex h-11 min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-black bg-amar-gold px-2.5 py-2 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:px-3.5"
            >
              <Trophy className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Leaderboard</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-amar-navy/30 bg-amar-silver/60 text-amar-navy shadow-brutal-sm transition hover:border-amar-gold active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-gold dark:hover:border-amar-gold"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute arcade sound effects' : 'Mute arcade sound effects'}
              title={muted ? 'Sound Off — Click to Unmute' : 'Sound On — Click to Mute'}
              className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-black shadow-brutal-sm transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-none ${
                muted
                  ? 'bg-amar-red text-white hover:bg-amar-red-bright'
                  : 'bg-amar-green text-white hover:bg-amar-green-bright'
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
