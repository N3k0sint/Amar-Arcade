'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronRight,
  Edit3,
  Footprints,
  Layers,
  Shield,
  Sparkles,
  Stamp,
  Terminal,
  Trophy,
  UserCheck,
} from 'lucide-react';
import LeaderboardModal from '@/components/LeaderboardModal';
import {
  getStoredNickname,
  NICKNAME_EVENT,
  saveStoredNickname,
} from '@/lib/player';
import { playClick, playCollect } from '@/lib/sound';

const CARTRIDGES = [
  {
    id: 'audit_run',
    cartCode: 'CART-01',
    href: '/play/audit-run',
    badge: 'FIELD OPS',
    title: 'AUDIT RUN',
    subtitle: '2D ENDLESS RUNNER',
    description:
      'Sprint the campus skyline, grab Truth Files (+50), leap Bribe Envelopes, and duck under Shady Deals.',
    cta: 'INSERT COIN',
    icon: Footprints,
    headerBg: 'bg-emerald-400 text-zinc-950',
    shadowHover: 'hover:shadow-brutal-emerald',
    ctaBg: 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300',
    tilt: -1.5,
  },
  {
    id: 'approve_reject',
    cartCode: 'CASE-02',
    href: '/play/approve-reject',
    badge: 'DESK OPS',
    title: 'APPROVE OR REJECT',
    subtitle: '60s AUDIT DESK',
    description:
      'Inspect campus claims, fake dates, and "duit kopi" sticky notes on the green audit mat. Stamp fast!',
    cta: 'OPEN DOSSIER',
    icon: Stamp,
    headerBg: 'bg-amber-400 text-zinc-950',
    shadowHover: 'hover:shadow-brutal-amber',
    ctaBg: 'bg-amber-400 text-zinc-950 hover:bg-amber-300',
    tilt: 1.2,
  },
  {
    id: 'integrity_swipe',
    cartCode: 'DECK-03',
    href: '/play/integrity-swipe',
    badge: 'ETHICS OPS',
    title: 'INTEGRITY SWIPE',
    subtitle: 'DILEMMA CARD SWIPER',
    description:
      'Swipe left or right on 22 campus & career dilemmas. Keep Integrity, Budget, Reputation, and Popularity alive!',
    cta: 'DRAW CARDS',
    icon: Layers,
    headerBg: 'bg-rose-500 text-white',
    shadowHover: 'hover:shadow-brutal-rose',
    ctaBg: 'bg-rose-500 text-white hover:bg-rose-400',
    tilt: -1.2,
  },
];

export default function HubPage() {
  const [hydrated, setHydrated] = useState(false);
  const [nickname, setNickname] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    const stored = getStoredNickname();
    setNickname(stored);
    setDraftName(stored);
    setHydrated(true);

    const handleSync = (e) => {
      const next = e.detail ?? getStoredNickname();
      setNickname(next);
      setDraftName(next);
      if (next) setIsEditingName(false);
    };
    window.addEventListener(NICKNAME_EVENT, handleSync);
    return () => window.removeEventListener(NICKNAME_EVENT, handleSync);
  }, []);

  const handleNicknameSubmit = (e) => {
    e.preventDefault();
    const saved = saveStoredNickname(draftName);
    if (!saved) return;
    playCollect();
    setNickname(saved);
    setIsEditingName(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1800);
  };

  // First-page Agency Terminal Codename Gate (before entering games)
  if (!hydrated || !nickname) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <motion.section
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="arcade-scanlines w-full overflow-hidden rounded-xl border-4 border-black bg-[#fdfbf4] shadow-brutal-lg dark:border-emerald-400 dark:bg-[#111827]"
        >
          {/* Terminal Window Top Bar */}
          <div className="flex items-center justify-between border-b-4 border-black bg-zinc-950 px-4 py-2.5 text-emerald-400 dark:border-emerald-400/60">
            <span className="inline-flex items-center gap-2 font-arcade text-xs">
              <Terminal className="h-4 w-4" />
              AMAR_HQ // AGENT_LOGIN
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 border-black bg-white p-1 shadow-brutal-sm">
                <img
                  src="/amar-icon.png"
                  alt="AMAR MIIT Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border-2 border-black bg-emerald-400 px-3 py-1.5 font-mono text-[11px] font-extrabold uppercase text-zinc-950 shadow-brutal-sm">
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span className="leading-snug">AMAR ANTI-CORRUPTION CLUB</span>
              </div>
            </div>

            <h1 className="mt-5 font-arcade text-2xl leading-tight tracking-wide text-zinc-950 dark:text-white sm:text-3xl">
              AMAR INTEGRITY{' '}
              <span className="inline-block bg-emerald-400 px-2 py-0.5 text-zinc-950">
                ARCADE
              </span>
            </h1>

            <p className="mt-3 text-sm font-medium leading-relaxed text-zinc-700 dark:text-zinc-300 sm:text-base">
              Register your agent codename to unlock 3 rapid-fire integrity cartridges and compete
              on the live university leaderboard.
            </p>

            {/* Codename Input Box */}
            <div className="mt-6 rounded-xl border-2 border-black bg-amber-50 p-4 shadow-brutal-sm dark:bg-zinc-950 sm:p-5">
              <span className="flex items-center gap-1.5 font-arcade text-xs font-bold uppercase text-amber-700 dark:text-amber-400">
                <UserCheck className="h-4 w-4" />
                AGENT CODENAME
              </span>

              <form onSubmit={handleNicknameSubmit} className="mt-3 flex flex-col gap-3">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={16}
                  placeholder="e.g. AuditorZero"
                  aria-label="Enter your agent codename"
                  autoFocus
                  className="min-h-[48px] w-full rounded-lg border-2 border-black bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-zinc-950 placeholder-zinc-400 outline-none focus:bg-emerald-50 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-500"
                />
                <button
                  type="submit"
                  disabled={!draftName.trim()}
                  className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-emerald-400 px-4 py-3 font-arcade text-xs font-bold uppercase text-zinc-950 shadow-brutal transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  <Check className="h-4 w-4" />
                  SAVE CODENAME &amp; ENTER
                </button>
              </form>
            </div>
          </div>
        </motion.section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 sm:px-6 sm:py-8">
      {/* Arcade Cabinet / Agency Terminal Banner */}
      <section className="arcade-scanlines overflow-hidden rounded-xl border-4 border-black bg-[#fdfbf4] shadow-brutal-lg dark:border-emerald-400 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-4 border-black bg-zinc-950 px-4 py-2 text-emerald-400 dark:border-emerald-400/60">
          <span className="inline-flex items-center gap-2 font-arcade text-xs">
            <Terminal className="h-4 w-4" />
            AMAR_ARCADE_CABINET // ONLINE
          </span>
          <span className="font-mono text-[11px] font-bold uppercase text-amber-400">
            3 CARTRIDGES LOADED
          </span>
        </div>

        <div className="flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center lg:p-7">
          <div className="flex items-start gap-4">
            <div className="hidden h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-black bg-white p-1 shadow-brutal-sm sm:block">
              <img
                src="/amar-icon.png"
                alt="AMAR MIIT Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded border-2 border-black bg-amber-300 px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase text-zinc-950">
                <Shield className="h-3.5 w-3.5" />
                AMAR ANTI-CORRUPTION &amp; INTEGRITY CLUB
              </span>
              <h1 className="mt-3 font-arcade text-2xl leading-tight text-zinc-950 dark:text-white sm:text-3xl">
                SELECT YOUR{' '}
                <span className="inline-block bg-emerald-400 px-2 py-0.5 text-zinc-950">
                  MISSION
                </span>
              </h1>
              <p className="mt-2 max-w-xl text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Pick a game cartridge below. Your best score in each mission combines into your
                campus Overall Total!
              </p>
            </div>
          </div>

          {/* Active Agent Terminal ID Card */}
          <div className="w-full rounded-xl border-2 border-black bg-amber-50 p-4 shadow-brutal-sm dark:bg-zinc-950 lg:w-80 lg:shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-arcade text-xs font-bold text-amber-700 dark:text-amber-400">
                <UserCheck className="h-4 w-4" />
                AGENT ID
              </span>
              {!isEditingName && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setDraftName(nickname);
                    setIsEditingName(true);
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-zinc-950 shadow-brutal-sm transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  EDIT
                </button>
              )}
            </div>

            {isEditingName ? (
              <form onSubmit={handleNicknameSubmit} className="mt-3 flex flex-col gap-2">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={16}
                  placeholder="e.g. AuditorZero"
                  aria-label="Edit your agent codename"
                  className="min-h-[44px] w-full rounded-lg border-2 border-black bg-white px-3 py-2 font-mono text-sm font-bold text-zinc-950 outline-none dark:bg-zinc-900 dark:text-white"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={!draftName.trim()}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-black bg-emerald-400 px-3 py-2 font-arcade text-xs font-bold text-zinc-950 shadow-brutal-sm transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40"
                  >
                    <Check className="h-4 w-4" />
                    SAVE
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setIsEditingName(false);
                    }}
                    className="min-h-[44px] cursor-pointer rounded-lg border-2 border-black bg-white px-3 py-2 font-mono text-xs font-bold text-zinc-950 shadow-brutal-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    CANCEL
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border-2 border-black bg-white px-3 py-2.5 dark:bg-zinc-900">
                <span className="truncate font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                  {nickname}
                </span>
                {savedFlash && (
                  <span className="inline-flex items-center gap-1 font-arcade text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    SAVED
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3 Game Cartridges / Case Files */}
      <section aria-label="Arcade Missions">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {CARTRIDGES.map((cart) => {
            const Icon = cart.icon;
            return (
              <motion.div
                key={cart.id}
                whileHover={{ y: -6, rotate: cart.tilt }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                className="h-full"
              >
                <Link
                  href={cart.href}
                  onClick={() => playClick()}
                  className={`arcade-scanlines group flex h-full flex-col justify-between overflow-hidden rounded-xl border-4 border-black bg-[#fdfbf4] shadow-brutal-lg transition-shadow dark:border-zinc-950 dark:bg-[#111827] ${cart.shadowHover}`}
                >
                  {/* Cartridge Label Top Strip */}
                  <div>
                    <div
                      className={`flex items-center justify-between border-b-4 border-black px-4 py-2.5 ${cart.headerBg}`}
                    >
                      <span className="font-arcade text-xs font-bold">
                        {cart.cartCode}
                      </span>
                      <span className="rounded border-2 border-black bg-white px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase text-zinc-950">
                        {cart.badge}
                      </span>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-black shadow-brutal-sm ${cart.headerBg}`}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <div>
                          <h2 className="font-arcade text-base font-bold leading-snug text-zinc-950 dark:text-white">
                            {cart.title}
                          </h2>
                          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            {cart.subtitle}
                          </p>
                        </div>
                      </div>

                      <p className="mt-4 text-sm font-medium leading-relaxed text-zinc-700 dark:text-zinc-300">
                        {cart.description}
                      </p>
                    </div>
                  </div>

                  {/* Cartridge Bottom Pressable CTA */}
                  <div className="border-t-2 border-dashed border-zinc-300 p-4 dark:border-zinc-700">
                    <span
                      className={`inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-lg border-2 border-black px-4 py-2.5 font-arcade text-xs font-bold uppercase shadow-brutal-sm transition group-active:translate-x-[2px] group-active:translate-y-[2px] group-active:shadow-none ${cart.ctaBg}`}
                    >
                      {cart.cta}
                      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Bottom Leaderboard Bar */}
      <section className="mt-auto flex flex-col items-start justify-between gap-4 rounded-xl border-4 border-black bg-amber-300 p-5 text-zinc-950 shadow-brutal sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-black bg-white shadow-brutal-sm">
            <Trophy className="h-6 w-6 text-amber-600" />
          </div>
          <div>
            <h2 className="font-arcade text-sm font-bold uppercase sm:text-base">
              LIVE CAMPUS LEADERBOARD
            </h2>
            <p className="font-mono text-xs font-bold text-zinc-800">
              Combined Top 20 across Audit Run, Approve or Reject, and Integrity Swipe.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playClick();
            setShowLeaderboard(true);
          }}
          className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-zinc-950 px-5 py-2.5 font-arcade text-xs font-bold uppercase text-amber-300 shadow-brutal-sm transition hover:bg-zinc-800 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:w-auto"
        >
          <Trophy className="h-4 w-4" />
          VIEW RANKINGS
        </button>
      </section>

      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        currentNickname={nickname}
      />
    </main>
  );
}
