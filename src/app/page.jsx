'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronRight,
  Crosshair,
  Edit3,
  EyeOff,
  Footprints,
  Layers,
  Shield,
  Sparkles,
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
import { getStoredTheme, THEME_EVENT } from '@/lib/theme';

const CARTRIDGES = [
  {
    id: 'audit_run',
    cartCode: 'CART-01',
    href: '/play/audit-run',
    badge: 'FIELD OPS',
    difficulty: 'FAST REFLEX',
    title: 'Audit Run',
    subtitle: 'KL Campus 2D Endless Runner',
    description:
      'Sprint across the Kuala Lumpur campus skyline, collect Truth Files (+50), leap Bribe Envelopes, and crouch-run under Shady Deals.',
    cta: 'PLAY AUDIT RUN',
    icon: Footprints,
    coverImage: '/assets/environments/kl-campus-skyline.jpg',
    portrait: '/assets/characters/agent-amar.jpg',
    portraitAlt: 'Agent AMAR',
    accentBorder: 'border-amar-green',
    accentBg: 'bg-amar-green text-white',
    ctaClass: 'bg-amar-gold text-amar-navy hover:bg-amar-gold-light',
    tilt: -1.1,
  },
  {
    id: 'approve_reject',
    cartCode: 'CART-02',
    href: '/play/audit-doom',
    badge: 'COMBAT OPS',
    difficulty: 'ENDLESS WAVE FPS',
    title: 'Audit Doom',
    subtitle: 'First-Person Corridor Shooter',
    description:
      'Endless wave combat in Sector 09 Audit Vault—bust Drones, Contractors, the Godfather Boss (W3+), and Syndicate Mastermind (W5+)!',
    cta: 'LOCK & LOAD',
    icon: Crosshair,
    coverImage: '/assets/environments/investigation-corridor.jpg',
    portrait: '/assets/characters/the-corruptor.jpg',
    portraitAlt: 'The Corruptor',
    accentBorder: 'border-amar-red',
    accentBg: 'bg-amar-red text-white',
    ctaClass: 'bg-amar-gold text-amar-navy hover:bg-amar-gold-light',
    tilt: 1.0,
  },
  {
    id: 'integrity_swipe',
    cartCode: 'CART-03',
    href: '/play/integrity-swipe',
    badge: 'ETHICS OPS',
    difficulty: '10-DAY TERM',
    title: 'Integrity Swipe',
    subtitle: 'Campus & Career Card Swiper',
    description:
      'Survive a fast 10-case term drawn from 22 Malaysian campus & career dilemmas. Balance Integrity, Budget, Reputation, and Popularity!',
    cta: 'ENTER BRIEFING',
    icon: Layers,
    coverImage: '/assets/environments/investigation-room.jpg',
    portrait: '/assets/characters/integrity-mentor.jpg',
    portraitAlt: 'Integrity Mentor',
    accentBorder: 'border-amar-gold',
    accentBg: 'bg-amar-gold text-amar-navy',
    ctaClass: 'bg-amar-gold text-amar-navy hover:bg-amar-gold-light',
    tilt: -1.0,
  },
  {
    id: 'whistleblower',
    cartCode: 'CART-04',
    href: '/play/whistleblower',
    badge: 'STEALTH OPS',
    difficulty: '3-FLOOR STEALTH',
    title: 'Whistleblower',
    subtitle: 'Top-Down Stealth Infiltration',
    description:
      'Guide Agent Maya across 3 secured floors—evade wall-blocked CCTV & patrols, jam printers, and deliver the Secret Audit File to the MACC Drop-Box.',
    cta: 'BEGIN STEALTH OPS',
    icon: EyeOff,
    coverImage: '/assets/environments/whistleblower-executive.jpg',
    portrait: '/assets/characters/whistleblower-agent.png',
    portraitAlt: 'Agent Maya (Whistleblower)',
    accentBorder: 'border-amar-green',
    accentBg: 'bg-amar-green text-white',
    ctaClass: 'bg-amar-gold text-amar-navy hover:bg-amar-gold-light',
    tilt: 1.0,
  },
];

const CAST = [
  {
    name: 'Agent AMAR',
    role: 'Lead Investigator',
    img: '/assets/characters/agent-amar.jpg',
    accent: 'border-amar-green',
    fit: 'object-cover',
  },
  {
    name: 'Agent Maya',
    role: 'Stealth Investigator',
    img: '/assets/characters/whistleblower-agent.png',
    accent: 'border-amar-green',
    fit: 'object-cover object-top',
  },
  {
    name: 'Integrity Mentor',
    role: 'Ethics Advisor',
    img: '/assets/characters/integrity-mentor.jpg',
    accent: 'border-amar-gold',
    fit: 'object-cover',
  },
  {
    name: 'Integrity Guardian',
    role: 'Honor Emblem',
    img: '/assets/characters/integrity-guardian.jpg',
    accent: 'border-amar-gold',
    fit: 'object-cover',
  },
  {
    name: 'The Corruptor',
    role: 'Bribe Broker',
    img: '/assets/characters/the-corruptor.jpg',
    accent: 'border-amar-red',
    fit: 'object-cover',
  },
  {
    name: 'Godfather Boss',
    role: 'Vault Boss (W3+)',
    img: '/assets/sprites/shady-boss.png',
    accent: 'border-amar-red',
    fit: 'object-contain object-top p-0.5',
  },
  {
    name: 'Corrupt Contractor',
    role: 'Patrol Enforcer',
    img: '/assets/sprites/whistleblower/contractor-idle.png',
    accent: 'border-amar-red',
    fit: 'object-contain object-top p-0.5',
  },
  {
    name: 'Syndicate Kingpin',
    role: 'Executive Mafia Boss',
    img: '/assets/sprites/whistleblower/mafia-idle.png',
    accent: 'border-amar-red',
    fit: 'object-contain object-top p-0.5',
  },
];

export default function HubPage() {
  const [hydrated, setHydrated] = useState(false);
  const [nickname, setNickname] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const stored = getStoredNickname();
    setNickname(stored);
    setDraftName(stored);
    setTheme(getStoredTheme());
    setHydrated(true);

    const handleSync = (e) => {
      const next = e.detail ?? getStoredNickname();
      setNickname(next);
      setDraftName(next);
      if (next) setIsEditingName(false);
    };
    const handleThemeSync = (e) => {
      setTheme(e.detail ?? getStoredTheme());
    };
    window.addEventListener(NICKNAME_EVENT, handleSync);
    window.addEventListener(THEME_EVENT, handleThemeSync);
    return () => {
      window.removeEventListener(NICKNAME_EVENT, handleSync);
      window.removeEventListener(THEME_EVENT, handleThemeSync);
    };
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

  // First-page Agent Login Terminal (before entering the games)
  if (!hydrated || !nickname) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-7 sm:px-6 sm:py-10">
        <motion.section
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="w-full overflow-hidden rounded-xl border-4 border-amar-navy bg-white shadow-brutal-lg dark:border-amar-gold dark:bg-amar-navy"
        >
          {/* Illustrated AMAR HQ Command Room Header */}
          <div className="relative h-40 w-full overflow-hidden border-b-4 border-amar-navy dark:border-amar-gold sm:h-48">
            <img
              src="/assets/environments/amar-hq.jpg"
              alt="AMAR Headquarters Command Room"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-amar-navy via-amar-navy/55 to-transparent" />

            {/* Top Terminal Bar */}
            <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-amar-navy/90 px-4 py-2 text-amar-gold">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
                <Terminal className="h-3.5 w-3.5" />
                AMAR HQ // AGENT REGISTRATION
              </span>
              <span className="font-arcade text-[9px] text-amar-silver">MY-EDU</span>
            </div>

            {/* Agent AMAR Portrait + Official AMAR Crest */}
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
              <div className="flex items-end gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 border-amar-gold bg-amar-navy shadow-brutal-sm sm:h-20 sm:w-20">
                  <img
                    src="/assets/characters/agent-amar.jpg"
                    alt="Agent AMAR"
                    className="pixel-art h-full w-full object-cover"
                  />
                </div>
                <div className="pb-1">
                  <span className="inline-flex items-center gap-1 rounded border border-amar-gold/60 bg-amar-navy/90 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amar-gold">
                    <Shield className="h-3 w-3" />
                    AMAR ANTI-CORRUPTION CLUB
                  </span>
                  <h1 className="mt-1 font-heading text-xl font-bold tracking-tight text-white sm:text-2xl">
                    AMAR Integrity Arcade
                  </h1>
                </div>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-amar-gold bg-amber-50 p-0.5 shadow-brutal-sm dark:bg-amar-navy-deep">
                <img
                  src={theme === 'light' ? '/amar-icon-light.png' : '/amar-icon.png'}
                  alt="AMAR MIIT Logo"
                  className="pixel-art h-full w-full object-contain"
                />
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <p className="text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-base">
              Welcome to Headquarters. Register your agent codename to unlock 4 Malaysian
              integrity missions and compete on the live campus leaderboard.
            </p>

            <div className="mt-5 rounded-xl border-2 border-amar-navy bg-amar-silver/60 p-4 shadow-brutal-sm dark:border-amar-graphite dark:bg-amar-navy-deep sm:p-5">
              <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amar-navy dark:text-amar-gold">
                <UserCheck className="h-4 w-4 text-amar-green dark:text-amar-gold" />
                Agent Codename (Max 16 Chars)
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
                  className="min-h-[48px] w-full rounded-lg border-2 border-amar-navy bg-white px-3.5 py-2.5 font-mono text-sm font-semibold text-amar-navy placeholder-slate-400 outline-none focus:border-amar-green dark:border-amar-graphite dark:bg-amar-navy dark:text-white dark:focus:border-amar-gold"
                />
                <button
                  type="submit"
                  disabled={!draftName.trim()}
                  className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-amar-navy bg-amar-gold px-4 py-3 font-heading text-sm font-bold uppercase tracking-wider text-amar-navy shadow-brutal transition hover:bg-amar-gold-light active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Check className="h-4 w-4" />
                  Save Codename &amp; Enter HQ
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
      {/* Illustrated AMAR Headquarters Command Stage */}
      <section className="overflow-hidden rounded-xl border-4 border-amar-navy bg-amar-navy text-amar-silver shadow-brutal-lg dark:border-amar-gold">
        <div className="relative min-h-[220px] w-full overflow-hidden">
          <img
            src="/assets/environments/amar-hq.jpg"
            alt="AMAR Headquarters Environment"
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-amar-navy via-amar-navy/85 to-amar-navy/60" />

          {/* Top Institutional Strip */}
          <div className="relative flex flex-wrap items-center justify-between gap-2 border-b-2 border-amar-gold/40 bg-amar-navy-deep/85 px-4 py-2">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-amar-gold">
              <Terminal className="h-3.5 w-3.5" />
              AMAR HEADQUARTERS // MISSION TERMINAL
            </span>
            <span className="font-arcade text-[9px] text-amar-green-bright">
              4 CARTRIDGES ONLINE
            </span>
          </div>

          {/* Main HQ Hero Content */}
          <div className="relative flex flex-col justify-between gap-6 p-5 lg:flex-row lg:items-center lg:p-7">
            <div className="flex items-start gap-4">
              {/* Agent AMAR Standing Portrait */}
              <div className="hidden h-24 w-24 shrink-0 overflow-hidden rounded-xl border-2 border-amar-gold bg-amar-navy-deep shadow-brutal sm:block">
                <img
                  src="/assets/characters/agent-amar.jpg"
                  alt="Agent AMAR"
                  className="pixel-art h-full w-full object-cover"
                />
              </div>

              <div className="max-w-xl">
                <div className="inline-flex items-center gap-1.5 rounded border border-amar-gold/60 bg-amar-navy-deep/90 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amar-gold">
                  <Shield className="h-3.5 w-3.5" />
                  Malaysian Integrity &amp; Anti-Corruption Club
                </div>
                <h1 className="mt-2.5 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Welcome to{' '}
                  <span className="text-amar-gold">AMAR Integrity Arcade</span>
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-amar-silver/90">
                  Select a mission cartridge below to test your reflexes, corridor vigilance,
                  ethical judgment, and stealth tactics. Your best scores across all 4 games
                  combine on the campus leaderboard.
                </p>
              </div>
            </div>

            {/* Active Agent ID Card */}
            <div className="w-full rounded-xl border-2 border-amar-gold/80 bg-amar-navy-deep/95 p-4 shadow-brutal lg:w-80 lg:shrink-0">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amar-gold">
                  <UserCheck className="h-4 w-4" />
                  Active Agent ID
                </span>
                {!isEditingName && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setDraftName(nickname);
                      setIsEditingName(true);
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-amar-gold/50 bg-amar-navy px-2.5 py-1.5 font-mono text-xs font-bold text-amar-silver transition hover:bg-amar-gold hover:text-amar-navy"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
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
                    className="min-h-[44px] w-full rounded-lg border-2 border-amar-gold bg-amar-navy px-3 py-2 font-mono text-sm font-bold text-white outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={!draftName.trim()}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-black bg-amar-gold px-3 py-2 font-heading text-xs font-bold uppercase text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light disabled:opacity-40"
                    >
                      <Check className="h-4 w-4" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setIsEditingName(false);
                      }}
                      className="min-h-[44px] cursor-pointer rounded-lg border border-amar-graphite bg-amar-navy px-3 py-2 font-mono text-xs font-bold text-amar-silver hover:bg-amar-graphite"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-amar-graphite bg-amar-navy px-3 py-2.5">
                  <span className="truncate font-mono text-base font-bold text-amar-green-bright">
                    {nickname}
                  </span>
                  {savedFlash && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amar-gold">
                      <Sparkles className="h-3.5 w-3.5" />
                      Saved
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3 Illustrated Game Cartridges */}
      <section aria-label="Arcade Mission Cartridges">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className="font-heading text-sm font-bold uppercase tracking-widest text-amar-graphite dark:text-amar-gold">
            Mission Cartridges
          </h2>
          <span className="font-mono text-xs font-semibold text-amar-graphite/80 dark:text-amar-silver/70">
            Select a module to begin
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {CARTRIDGES.map((cart) => {
            const Icon = cart.icon;
            return (
              <motion.div
                key={cart.id}
                whileHover={{ y: -5, rotate: cart.tilt }}
                whileTap={{ scale: 0.985 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="h-full"
              >
                <Link
                  href={cart.href}
                  onClick={() => playClick()}
                  className="group flex h-full flex-col justify-between overflow-hidden rounded-xl border-4 border-amar-navy bg-white shadow-brutal-lg transition-colors dark:border-amar-graphite dark:bg-amar-navy"
                >
                  <div>
                    {/* Unique Illustrated Environment Artwork Banner */}
                    <div className="relative h-36 w-full overflow-hidden border-b-4 border-amar-navy dark:border-amar-graphite">
                      <img
                        src={cart.coverImage}
                        alt={`${cart.title} Environment`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-amar-navy/90 via-amar-navy/30 to-transparent" />

                      <div className="absolute left-3 top-2.5 flex items-center gap-1.5">
                        <span className="rounded border border-black bg-amar-navy/95 px-2 py-0.5 font-arcade text-[9px] text-amar-gold">
                          {cart.cartCode}
                        </span>
                        <span
                          className={`rounded border border-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${cart.accentBg}`}
                        >
                          {cart.badge}
                        </span>
                      </div>

                      {/* Featured Character Portrait Chip */}
                      <div className="absolute bottom-2.5 right-3 h-12 w-12 overflow-hidden rounded-lg border-2 border-amar-gold bg-amar-navy shadow-brutal-sm">
                        <img
                          src={cart.portrait}
                          alt={cart.portraitAlt}
                          className="pixel-art h-full w-full object-cover"
                        />
                      </div>

                      <span className="absolute bottom-2.5 left-3 font-mono text-[10px] font-bold uppercase tracking-wider text-amar-silver">
                        {cart.difficulty}
                      </span>
                    </div>

                    {/* Cartridge Body */}
                    <div className="p-5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-black shadow-brutal-sm ${cart.accentBg}`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate font-heading text-lg font-bold text-amar-navy dark:text-white">
                            {cart.title}
                          </h3>
                          <p className="truncate font-mono text-[11px] font-semibold text-amar-graphite dark:text-amar-gold">
                            {cart.subtitle}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/85">
                        {cart.description}
                      </p>
                    </div>
                  </div>

                  {/* Pressable Launch Button */}
                  <div className="border-t-2 border-dashed border-slate-300 p-4 dark:border-amar-graphite">
                    <span
                      className={`inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-lg border-2 border-black px-4 py-2.5 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition group-active:translate-x-[2px] group-active:translate-y-[2px] group-active:shadow-none ${cart.ctaClass}`}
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

      {/* AMAR Character Universe Strip */}
      <section className="rounded-xl border-2 border-amar-navy bg-white p-4 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-xs font-bold uppercase tracking-widest text-amar-graphite dark:text-amar-gold">
            AMAR Universe Cast
          </h2>
          <span className="font-mono text-[11px] text-amar-graphite/75 dark:text-amar-silver/60">
            Educational Club Characters
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CAST.map((c) => (
            <div
              key={c.name}
              className="flex items-center gap-2.5 rounded-lg border-2 border-amar-navy/20 bg-amar-silver/50 p-2 dark:border-amar-graphite dark:bg-amar-navy-deep"
            >
              <div
                className={`h-11 w-11 shrink-0 overflow-hidden rounded-lg border-2 bg-amar-navy ${c.accent}`}
              >
                <img
                  src={c.img}
                  alt={c.name}
                  className={`pixel-art h-full w-full ${c.fit || 'object-cover'}`}
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-heading text-xs font-bold text-amar-navy dark:text-white">
                  {c.name}
                </p>
                <p className="truncate font-mono text-[10px] text-amar-graphite dark:text-amar-silver/70">
                  {c.role}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Live Campus Leaderboard Bar with Integrity Guardian Emblem */}
      <section className="mt-auto flex flex-col items-start justify-between gap-4 rounded-xl border-4 border-amar-navy bg-amar-gold p-4 text-amar-navy shadow-brutal sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-amar-navy bg-amar-navy shadow-brutal-sm">
            <img
              src="/assets/characters/integrity-guardian.jpg"
              alt="Integrity Guardian Emblem"
              className="pixel-art h-full w-full object-cover"
            />
          </div>
          <div>
            <h2 className="font-heading text-base font-bold uppercase tracking-wide sm:text-lg">
              Live Campus Leaderboard
            </h2>
            <p className="text-xs font-medium text-amar-navy/85 sm:text-sm">
              Combined Top 20 rankings across Audit Run, Audit Doom, Integrity Swipe, and Whistleblower.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playClick();
            setShowLeaderboard(true);
          }}
          className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black bg-amar-navy px-5 py-2.5 font-heading text-xs font-bold uppercase tracking-wider text-amar-gold shadow-brutal-sm transition hover:bg-amar-graphite active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:w-auto"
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
