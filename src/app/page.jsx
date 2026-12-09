'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Edit3,
  Footprints,
  Layers,
  Shield,
  Sparkles,
  Stamp,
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

const MISSIONS = [
  {
    id: 'audit_run',
    href: '/play/audit-run',
    badge: 'Field Ops',
    title: 'AUDIT RUN',
    subtitle: 'Retro 2D Endless Runner',
    description:
      'Sprint through campus corridors, collect verified Truth Files, and dodge brown-envelope bribes and shady deals.',
    cta: 'Launch',
    icon: Footprints,
    cardBorder: 'border-emerald-500/30 hover:border-emerald-400',
    cardBg: 'from-slate-900 via-slate-900 to-emerald-950/40',
    hoverShadow: 'hover:shadow-[0_0_35px_rgba(16,185,129,0.2)]',
    iconStyle: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400',
    badgeStyle: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    subtitleStyle: 'text-amber-400',
    ctaStyle: 'bg-emerald-500 text-slate-950 group-hover:bg-emerald-400',
  },
  {
    id: 'approve_reject',
    href: '/play/approve-reject',
    badge: 'Desk Ops',
    title: 'APPROVE OR REJECT',
    subtitle: 'Papers Please • Fast Audit',
    description:
      'Inspect incoming club claims, procurement tenders, and invoices under pressure. Stamp legit claims—reject the scams!',
    cta: 'Open Desk',
    icon: Stamp,
    cardBorder: 'border-amber-500/30 hover:border-amber-400',
    cardBg: 'from-slate-900 via-slate-900 to-amber-950/35',
    hoverShadow: 'hover:shadow-[0_0_35px_rgba(245,158,11,0.2)]',
    iconStyle: 'border-amber-500/40 bg-amber-500/15 text-amber-400',
    badgeStyle: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    subtitleStyle: 'text-emerald-400',
    ctaStyle: 'bg-amber-400 text-slate-950 group-hover:bg-amber-300',
  },
  {
    id: 'integrity_swipe',
    href: '/play/integrity-swipe',
    badge: 'Ethics Ops',
    title: 'INTEGRITY SWIPE',
    subtitle: 'High-Speed Dilemma Cards',
    description:
      'Swipe left or right on real-world campus & workplace ethical dilemmas. Build streaks without falling for peer pressure!',
    cta: 'Start Swipe',
    icon: Layers,
    cardBorder: 'border-rose-500/30 hover:border-rose-400',
    cardBg: 'from-slate-900 via-slate-900 to-rose-950/35',
    hoverShadow: 'hover:shadow-[0_0_35px_rgba(244,63,94,0.2)]',
    iconStyle: 'border-rose-500/40 bg-rose-500/15 text-rose-400',
    badgeStyle: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    subtitleStyle: 'text-rose-400',
    ctaStyle: 'bg-rose-500 text-white group-hover:bg-rose-400',
  },
];

export default function HubPage() {
  const [nickname, setNickname] = useState('');
  const [isEditingName, setIsEditingName] = useState(true);
  const [draftName, setDraftName] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    const stored = getStoredNickname();
    setNickname(stored);
    setDraftName(stored);
    setIsEditingName(!stored);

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

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-7 sm:px-6 sm:py-10">
      {/* Hero + Nickname Prompt Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-300">
              <Shield className="h-3.5 w-3.5" />
              AMAR Anti-Corruption &amp; Integrity Club
            </div>
            <h1 className="mt-4 break-words font-arcade text-base leading-relaxed tracking-wide text-white sm:text-2xl md:text-3xl">
              AMAR INTEGRITY <span className="text-emerald-400">ARCADE</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Register your agent codename, take on 3 rapid-fire integrity missions, and climb the
              live university leaderboard.
            </p>
          </div>

          {/* Agent Codename Registration Panel */}
          <div className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 p-4 lg:w-80 lg:shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                <UserCheck className="h-4 w-4" />
                Agent Codename
              </span>
              {!isEditingName && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setDraftName(nickname);
                    setIsEditingName(true);
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-emerald-300"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}
            </div>

            {isEditingName ? (
              <form onSubmit={handleNicknameSubmit} className="mt-3 flex flex-col gap-2.5">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={16}
                  placeholder="e.g. AuditorZero"
                  aria-label="Enter your agent codename"
                  className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={!draftName.trim()}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Check className="h-4 w-4" />
                    Save Codename
                  </button>
                  {nickname && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setIsEditingName(false);
                      }}
                      className="min-h-[44px] cursor-pointer rounded-lg border border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2.5">
                <span className="truncate font-mono text-base font-bold text-emerald-300">
                  {nickname}
                </span>
                {savedFlash && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    Saved
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3 Arcade Mission Cards */}
      <section aria-label="Arcade Missions">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
            Select Arcade Mission
          </h2>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-rose-400">
            <AlertTriangle className="h-3.5 w-3.5" />3 Active Operations
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {MISSIONS.map((mission) => {
            const Icon = mission.icon;
            return (
              <Link
                key={mission.id}
                href={mission.href}
                onClick={() => playClick()}
                className={`arcade-scanlines group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br p-6 text-left shadow-xl transition-all duration-200 hover:-translate-y-1 ${mission.cardBorder} ${mission.cardBg} ${mission.hoverShadow}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-transform group-hover:scale-110 ${mission.iconStyle}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${mission.badgeStyle}`}
                    >
                      {mission.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 font-arcade text-sm font-bold leading-relaxed text-white sm:text-base">
                    {mission.title}
                  </h3>
                  <p
                    className={`mt-1.5 text-xs font-semibold uppercase tracking-wider ${mission.subtitleStyle}`}
                  >
                    {mission.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {mission.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-end border-t border-slate-800/90 pt-4">
                  <span
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition ${mission.ctaStyle}`}
                  >
                    {mission.cta}
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Live Campus Leaderboard Callout */}
      <section className="mt-auto flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-500/25 bg-slate-900/80 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-400">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Live Campus Leaderboard
            </h2>
            <p className="text-xs text-slate-400">
              Your highest score from each game combines into your Overall Total rank.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playClick();
            setShowLeaderboard(true);
          }}
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-amber-300 sm:w-auto"
        >
          <Trophy className="h-4 w-4" />
          View Rankings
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
