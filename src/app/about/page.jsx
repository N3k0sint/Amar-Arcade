'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Code2,
  Crosshair,
  EyeOff,
  Footprints,
  Info,
  Layers,
  Scale,
  Shield,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { playClick } from '@/lib/sound';
import { getStoredTheme, THEME_EVENT } from '@/lib/theme';

const GAMES = [
  {
    code: 'CART-01',
    title: 'Audit Run',
    href: '/play/audit-run',
    icon: Footprints,
    summary:
      'Retro 2D endless runner set across a Kuala Lumpur campus skyline. Leap over Bribe Packets and Rigged Tender lockboxes, slide under hovering Bribe Drones, and grab Truth Files (+50 pts).',
  },
  {
    code: 'CART-02',
    title: 'Audit Doom',
    href: '/play/audit-doom',
    icon: Crosshair,
    summary:
      'Endless wave combat first-person gallery shooter in Sector 09 Audit Vault. Track targets with an aim-following AMAR tactical pistol, bust Bribe Drones, Phantom Contractors, the Godfather Boss (W3+), and the 3-hit Syndicate Mastermind (W5+) while protecting Whistleblowers.',
  },
  {
    code: 'CART-03',
    title: 'Integrity Swipe',
    href: '/play/integrity-swipe',
    icon: Layers,
    summary:
      'Interactive ethics card swiper styled as Manila Case File Dossiers. Navigate 22 Malaysian university & early-career dilemmas while balancing Integrity, Budget, Reputation, and Popularity.',
  },
  {
    code: 'CART-04',
    title: 'Whistleblower',
    href: '/play/whistleblower',
    icon: EyeOff,
    summary:
      'Top-down stealth infiltration across 3 escalating 45-second floors as Agent Maya. Navigate office cubicles, dodge wall-blocked CCTV and patrolling security, use your File Stack disguise and Printer distraction, and deliver the Secret Audit File to the golden MACC Drop-Box.',
  },
];

const CAST = [
  {
    name: 'Agent AMAR',
    role: 'Lead Investigator',
    img: '/assets/characters/agent-amar.jpg',
    fit: 'object-cover',
    bio: 'Young Malaysian campus auditor armed with a green audit tablet, leading field runs and vault sweeps.',
  },
  {
    name: 'Agent Maya',
    role: 'Stealth Investigator',
    img: '/assets/characters/whistleblower-agent.png',
    fit: 'object-cover object-top',
    bio: 'Undercover AMAR operative in Whistleblower, sneaking past CCTV and patrols to deliver secret audit files to MACC.',
  },
  {
    name: 'Integrity Mentor',
    role: 'Ethics Advisor',
    img: '/assets/characters/integrity-mentor.jpg',
    fit: 'object-cover',
    bio: 'Guides players through tricky procurement and leadership dilemmas inside the Investigation Room.',
  },
  {
    name: 'Integrity Guardian',
    role: 'Honor Emblem',
    img: '/assets/characters/integrity-guardian.jpg',
    fit: 'object-cover',
    bio: 'Represents transparency, accountability, and top honors on the live 4-game campus leaderboard.',
  },
  {
    name: 'The Corruptor',
    role: 'Bribe Broker',
    img: '/assets/characters/the-corruptor.jpg',
    fit: 'object-cover',
    bio: 'Fictional antagonist behind inflated club receipts, rigged tenders, and backroom kickbacks.',
  },
  {
    name: 'Godfather Boss',
    role: 'Audit Doom Boss (Wave 3+)',
    img: '/assets/sprites/shady-boss.png',
    fit: 'object-contain object-top p-0.5',
    bio: 'Heavy 2-hit syndicate boss appearing in Audit Doom Wave 3+, shielding phantom contractors.',
  },
  {
    name: 'Corrupt Contractor',
    role: 'Patrol Enforcer',
    img: '/assets/sprites/whistleblower/contractor-idle.png',
    fit: 'object-contain object-top p-0.5',
    bio: 'Flashlight-wielding security enforcer patrolling Treasury and Archive corridors in Whistleblower.',
  },
  {
    name: 'Syndicate Kingpin',
    role: 'Executive Mafia Boss',
    img: '/assets/sprites/whistleblower/mafia-idle.png',
    fit: 'object-contain object-top p-0.5',
    bio: 'Crimson-coated kingpin clutching a golden briefcase—guards the Executive Office and leads Audit Doom Wave 5+.',
  },
];

export default function AboutPage() {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    setTheme(getStoredTheme());
    const handleThemeSync = (e) => setTheme(e.detail ?? getStoredTheme());
    window.addEventListener(THEME_EVENT, handleThemeSync);
    return () => window.removeEventListener(THEME_EVENT, handleThemeSync);
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Banner */}
      <section className="overflow-hidden rounded-xl border-4 border-amar-navy bg-amar-navy text-amar-silver shadow-brutal-lg dark:border-amar-gold">
        <div className="relative p-6 sm:p-8">
          <img
            src="/assets/environments/amar-hq.jpg"
            alt="AMAR Headquarters"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-amar-navy via-amar-navy/90 to-amar-navy/70" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-amar-gold bg-amber-50 p-1 shadow-brutal-sm dark:bg-amar-navy-deep sm:h-20 sm:w-20">
                <img
                  src={theme === 'light' ? '/amar-icon-light.png' : '/amar-icon.png'}
                  alt="AMAR MIIT Logo"
                  className="pixel-art h-full w-full object-contain"
                />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded border border-amar-gold/60 bg-amar-navy-deep/90 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amar-gold">
                  <Info className="h-3.5 w-3.5" />
                  ABOUT THE PROJECT
                </span>
                <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  AMAR Integrity Arcade
                </h1>
                <p className="mt-1 font-mono text-xs text-amar-silver/80">
                  Malaysian University Anti-Corruption &amp; Integrity Gaming Initiative
                </p>
              </div>
            </div>

            <Link
              href="/"
              onClick={() => playClick()}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg border-2 border-black bg-amar-gold px-4 py-2.5 font-heading text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-amar-gold-light active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to HQ
            </Link>
          </div>
        </div>
      </section>

      {/* Mission & Educational Disclaimer */}
      <section className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-amar-navy dark:text-amar-gold">
          <Shield className="h-5 w-5 text-amar-green dark:text-amar-gold" />
          Mission &amp; Educational Purpose
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-base">
          <strong>AMAR Integrity Arcade</strong> is an interactive retro-arcade web experience
          created for university anti-corruption and integrity awareness campaigns. Rather than
          passive slides or static quizzes, players step into fast-paced arcade cartridges that
          highlight everyday campus and workplace integrity challenges—such as inflated claims,
          rigged tenders, conflicts of interest, and protecting whistleblowers.
        </p>
        <div className="mt-4 rounded-lg border-2 border-amar-gold/50 bg-amber-50/70 p-3.5 font-mono text-xs leading-relaxed text-amar-navy dark:bg-amar-navy-deep dark:text-amar-silver/85">
          <strong className="text-amar-navy dark:text-amar-gold">Educational Notice:</strong> This
          application is an independent student club educational initiative inspired by Malaysian
          integrity values. All characters, organizations, and scenarios depicted in the games are
          fictional and do not represent real SPRM officers or official government agencies.
        </div>
      </section>

      {/* The 3 Arcade Cartridges */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-amar-navy dark:text-amar-gold">
          <Sparkles className="h-5 w-5 text-amar-green dark:text-amar-gold" />
          The 4 Mission Cartridges
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {GAMES.map((game) => {
            const Icon = game.icon;
            return (
              <Link
                key={game.code}
                href={game.href}
                onClick={() => playClick()}
                className="group flex flex-col justify-between rounded-xl border-2 border-amar-navy bg-white p-4 shadow-brutal transition hover:-translate-y-0.5 hover:border-amar-gold dark:border-amar-graphite dark:bg-amar-navy dark:hover:border-amar-gold"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-amar-gold/60 bg-amar-navy px-2 py-0.5 font-mono text-[10px] font-bold text-amar-gold">
                      {game.code}
                    </span>
                    <Icon className="h-4 w-4 text-amar-green dark:text-amar-gold" />
                  </div>
                  <h3 className="mt-2.5 font-heading text-base font-bold text-amar-navy group-hover:text-amar-green dark:text-white dark:group-hover:text-amar-gold">
                    {game.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-amar-graphite dark:text-amar-silver/80">
                    {game.summary}
                  </p>
                </div>
                <span className="mt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-amar-green dark:text-amar-gold">
                  Launch Mission →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Character Universe */}
      <section className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy sm:p-6">
        <h2 className="font-heading text-lg font-bold text-amar-navy dark:text-amar-gold">
          AMAR Character Universe
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CAST.map((char) => (
            <div
              key={char.name}
              className="flex items-center gap-3.5 rounded-lg border-2 border-amar-navy/20 bg-amar-silver/40 p-3 dark:border-amar-graphite dark:bg-amar-navy-deep"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 border-amar-gold bg-amar-navy">
                <img
                  src={char.img}
                  alt={char.name}
                  className={`pixel-art h-full w-full ${char.fit || 'object-cover'}`}
                />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-sm font-bold text-amar-navy dark:text-white">
                  {char.name}
                </p>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amar-green dark:text-amar-gold">
                  {char.role}
                </p>
                <p className="mt-1 text-xs leading-snug text-amar-graphite dark:text-amar-silver/80">
                  {char.bio}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Developer Credit & Open-Source License */}
      <section
        id="license"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        <div className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
            <UserCheck className="h-5 w-5 text-amar-green dark:text-amar-gold" />
            Developer &amp; Tech Stack
          </h2>
          <p className="mt-2.5 text-sm text-amar-graphite dark:text-amar-silver/90">
            Designed &amp; developed by{' '}
            <a
              href="https://github.com/N3k0sint/Amar-Arcade"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-amar-navy underline decoration-amar-gold underline-offset-2 transition hover:text-amar-green dark:text-white dark:hover:text-amar-gold"
            >
              N3k0sint
            </a>{' '}
            for the AMAR Anti-Corruption &amp; Integrity Club.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] font-semibold">
            {['Next.js 15', 'React 19', 'Tailwind CSS', 'Framer Motion', 'HTML5 Canvas', 'Turso / libSQL', 'Web Audio API'].map(
              (tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1 rounded border border-amar-navy/25 bg-amar-silver/50 px-2 py-0.5 text-amar-navy dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver"
                >
                  <Code2 className="h-3 w-3 text-amar-green dark:text-amar-gold" />
                  {tech}
                </span>
              )
            )}
          </div>
        </div>

        <div className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
            <Scale className="h-5 w-5 text-amar-green dark:text-amar-gold" />
            Open-Source License (GNU GPLv3)
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
            Released under the{' '}
            <a
              href="https://github.com/N3k0sint/Amar-Arcade/blob/main/LICENSE"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-amar-green underline hover:text-amar-navy dark:text-amar-gold dark:hover:text-white"
            >
              GNU General Public License v3.0 (GPL-3.0)
            </a>{' '}
            — Copyright © 2026{' '}
            <a
              href="https://github.com/N3k0sint/Amar-Arcade"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-amar-navy underline decoration-amar-gold underline-offset-2 transition hover:text-amar-green dark:text-white dark:hover:text-amar-gold"
            >
              N3k0sint
            </a>
            . Student clubs and educators are welcome to learn from, modify, and share this project
            under the same open-source license while retaining attribution. See also our{' '}
            <Link
              href="/privacy"
              onClick={() => playClick()}
              className="font-semibold text-amar-green underline hover:text-amar-navy dark:text-amar-gold dark:hover:text-white"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
