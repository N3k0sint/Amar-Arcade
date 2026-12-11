'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Info, Lock, Scale, Shield } from 'lucide-react';
import { playClick } from '@/lib/sound';
import { getStoredTheme, THEME_EVENT } from '@/lib/theme';

export default function Footer() {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    setTheme(getStoredTheme());
    const handleThemeSync = (e) => setTheme(e.detail ?? getStoredTheme());
    window.addEventListener(THEME_EVENT, handleThemeSync);
    return () => window.removeEventListener(THEME_EVENT, handleThemeSync);
  }, []);

  return (
    <footer className="mt-auto border-t-2 border-amar-navy/20 bg-white dark:border-amar-gold/40 dark:bg-amar-navy">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-5 text-center sm:flex-row sm:px-6 sm:text-left">
        {/* Left: AMAR Crest + Initiative & Developer Credit */}
        <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-amar-gold bg-amber-50 p-0.5 shadow-brutal-sm dark:bg-amar-navy-deep">
            <img
              src={theme === 'light' ? '/amar-icon-light.png' : '/amar-icon.png'}
              alt="AMAR MIIT Crest"
              className="pixel-art h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-amar-navy dark:text-amar-gold">
              AMAR Integrity Arcade
            </p>
            <p className="font-mono text-[11px] text-amar-graphite dark:text-amar-silver/70">
              Built by{' '}
              <a
                href="https://github.com/N3k0sint/Amar-Arcade"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amar-navy underline decoration-amar-gold/70 underline-offset-2 transition hover:text-amar-green dark:text-white dark:hover:text-amar-gold"
              >
                N3k0sint
              </a>{' '}
              • Educational Anti-Corruption Initiative
            </p>
          </div>
        </div>

        {/* Right: About, HQ & License Links */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <Link
            href="/"
            onClick={() => playClick()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 border-amar-navy/25 bg-amar-silver/50 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amar-navy transition hover:border-amar-gold hover:bg-amar-gold/20 dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver dark:hover:border-amar-gold dark:hover:text-amar-gold"
          >
            <Shield className="h-3.5 w-3.5 text-amar-green dark:text-amar-gold" />
            HQ
          </Link>
          <Link
            href="/about"
            onClick={() => playClick()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 border-amar-navy/25 bg-amar-silver/50 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amar-navy transition hover:border-amar-gold hover:bg-amar-gold/20 dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver dark:hover:border-amar-gold dark:hover:text-amar-gold"
          >
            <Info className="h-3.5 w-3.5 text-amar-green dark:text-amar-gold" />
            About
          </Link>
          <Link
            href="/privacy"
            onClick={() => playClick()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 border-amar-navy/25 bg-amar-silver/50 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amar-navy transition hover:border-amar-gold hover:bg-amar-gold/20 dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver dark:hover:border-amar-gold dark:hover:text-amar-gold"
          >
            <Lock className="h-3.5 w-3.5 text-amar-green dark:text-amar-gold" />
            Privacy
          </Link>
          <Link
            href="/about#license"
            onClick={() => playClick()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 border-amar-navy/25 bg-amar-silver/50 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-amar-navy transition hover:border-amar-gold hover:bg-amar-gold/20 dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver dark:hover:border-amar-gold dark:hover:text-amar-gold"
          >
            <Scale className="h-3.5 w-3.5 text-amar-green dark:text-amar-gold" />
            GPL-3.0
          </Link>
        </div>
      </div>
    </footer>
  );
}
