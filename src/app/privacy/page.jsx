'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Database,
  HardDrive,
  Lock,
  Mail,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { playClick } from '@/lib/sound';
import { getStoredTheme, THEME_EVENT } from '@/lib/theme';

export default function PrivacyPolicyPage() {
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
                  <Lock className="h-3.5 w-3.5" />
                  PRIVACY &amp; DATA POLICY
                </span>
                <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Privacy Policy
                </h1>
                <p className="mt-1 font-mono text-xs text-amar-silver/80">
                  AMAR Integrity Arcade • Last Updated: 2026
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

      {/* Core Commitment */}
      <section className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-amar-navy dark:text-amar-gold">
          <ShieldCheck className="h-5 w-5 text-amar-green dark:text-amar-gold" />
          1. Zero Personal Data Collection
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-base">
          <strong>AMAR Integrity Arcade</strong> is a non-commercial educational web game hub built
          for university anti-corruption awareness. We follow strict data-minimization principles in
          alignment with Malaysia&apos;s Personal Data Protection Act (PDPA):
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-amar-graphite dark:text-amar-silver/85">
          <li>We do <strong>not</strong> require user accounts, emails, phone numbers, passwords, or student IDs.</li>
          <li>We do <strong>not</strong> run advertising networks, behavioral trackers, or third-party tracking cookies.</li>
          <li>We do <strong>not</strong> collect precise geolocation, camera, or microphone data.</li>
        </ul>
      </section>

      {/* What IS stored */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
            <Database className="h-5 w-5 text-amar-green dark:text-amar-gold" />
            2. Public Campus Leaderboard
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
            When you finish a game, only your chosen <strong>Agent Codename</strong> (max 16
            characters) and your highest numeric scores for <em>Audit Run</em>, <em>Audit Doom</em>,{' '}
            <em>Integrity Swipe</em>, and <em>Whistleblower</em> are saved in our Turso / libSQL
            database to display the public Top 20 Campus Leaderboard.
          </p>
          <p className="mt-2.5 rounded-lg border border-amar-gold/50 bg-amber-50/70 p-2.5 font-mono text-xs text-amar-navy dark:bg-amar-navy-deep dark:text-amar-silver/85">
            <strong>Tip:</strong> Please choose a fun alias or codename (e.g.,{' '}
            <code>AuditorZero</code>) rather than your full legal name or student matric number.
          </p>
        </div>

        <div className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
            <HardDrive className="h-5 w-5 text-amar-green dark:text-amar-gold" />
            3. Local Browser Storage
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
            Your browser&apos;s <code>localStorage</code> is used strictly on your own device to
            remember:
          </p>
          <ul className="mt-2.5 list-disc space-y-1 pl-5 text-sm text-amar-graphite dark:text-amar-silver/85">
            <li>Your active Agent Codename</li>
            <li>Your Light / Dark theme preference</li>
            <li>Your Sound / Mute toggle preference</li>
          </ul>
          <p className="mt-2.5 text-xs text-amar-graphite/80 dark:text-amar-silver/70">
            This local data never leaves your device unless you submit a score to the leaderboard,
            and you can clear it anytime via your browser settings.
          </p>
        </div>
      </section>

      {/* Hosting & Removal */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
            <Trash2 className="h-5 w-5 text-amar-green dark:text-amar-gold" />
            4. Leaderboard Removal Requests
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
            Want your codename and scores removed from the public leaderboard? Contact the AMAR
            Club committee or the project maintainer (<strong className="text-amar-navy dark:text-white">Jamal Gabriel</strong>)
            with the exact codename you used and it will be deleted promptly.
          </p>
        </div>

        <div className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
            <Mail className="h-5 w-5 text-amar-green dark:text-amar-gold" />
            5. Hosting &amp; Open-Source Transparency
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
            This web application is hosted on <strong>Vercel</strong> with database storage on{' '}
            <strong>Turso</strong>. The full source code is publicly auditable under the{' '}
            <Link
              href="/about#license"
              onClick={() => playClick()}
              className="font-semibold text-amar-green underline hover:text-amar-navy dark:text-amar-gold dark:hover:text-white"
            >
              GNU General Public License v3.0 (GPL-3.0)
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
