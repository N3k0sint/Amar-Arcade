'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  HardDrive,
  Lock,
  Mail,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  clearAllLocalData,
  getHideOnLeaderboard,
  getOrCreatePlayerToken,
  getStoredNickname,
  NICKNAME_EVENT,
  PRIVACY_EVENT,
  setHideOnLeaderboard,
} from '@/lib/player';
import { playClick } from '@/lib/sound';
import { getStoredTheme, THEME_EVENT } from '@/lib/theme';

export default function PrivacyPolicyPage() {
  const [theme, setTheme] = useState('dark');
  const [nickname, setNickname] = useState('');
  const [hideOnLb, setHideOnLb] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState('');
  const [clearedLocal, setClearedLocal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [alsoDeleteFromLb, setAlsoDeleteFromLb] = useState(true);
  const [clearingData, setClearingData] = useState(false);

  useEffect(() => {
    setTheme(getStoredTheme());
    setNickname(getStoredNickname());
    setHideOnLb(getHideOnLeaderboard());

    const handleThemeSync = (e) => setTheme(e.detail ?? getStoredTheme());
    const handleNameSync = (e) => setNickname(e.detail ?? getStoredNickname());
    const handlePrivacySync = (e) => setHideOnLb(Boolean(e.detail));

    window.addEventListener(THEME_EVENT, handleThemeSync);
    window.addEventListener(NICKNAME_EVENT, handleNameSync);
    window.addEventListener(PRIVACY_EVENT, handlePrivacySync);
    return () => {
      window.removeEventListener(THEME_EVENT, handleThemeSync);
      window.removeEventListener(NICKNAME_EVENT, handleNameSync);
      window.removeEventListener(PRIVACY_EVENT, handlePrivacySync);
    };
  }, []);

  const handleToggleLeaderboardVisibility = async () => {
    playClick();
    const nextHidden = !hideOnLb;
    setSavingPrivacy(true);
    setPrivacyNotice('');

    // Immediately save local preference so future games respect it
    setHideOnLeaderboard(nextHidden);
    setHideOnLb(nextHidden);

    if (nickname) {
      try {
        const res = await fetch('/api/leaderboard', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nickname,
            ownerToken: getOrCreatePlayerToken(),
            hidden: nextHidden,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setPrivacyNotice(
            json?.error ||
              'Local Private Mode updated. Note: existing scores from another browser require club admin removal.'
          );
        } else if (!json.updated) {
          setPrivacyNotice(
            nextHidden
              ? `Private Mode ON — no existing leaderboard entry found for "${nickname}"; future scores will stay private.`
              : `Public Mode ON — future scores for "${nickname}" will appear on the leaderboard.`
          );
        } else {
          setPrivacyNotice(
            nextHidden
              ? `Private Mode ON — "${nickname}" is now hidden from the public leaderboard.`
              : `Public Mode ON — "${nickname}" is visible on the public leaderboard.`
          );
        }
      } catch {
        setPrivacyNotice(
          nextHidden
            ? 'Private Mode ON locally — future scores will stay off the public leaderboard.'
            : 'Public Mode ON locally.'
        );
      }
    } else {
      setPrivacyNotice(
        nextHidden
          ? 'Private Mode ON — your scores will stay private and will not appear on the public leaderboard.'
          : 'Public Mode ON — future scores will sync to the Campus Leaderboard.'
      );
    }

    setSavingPrivacy(false);
  };

  const handleConfirmClearLocal = async () => {
    playClick();
    setClearingData(true);
    let deletedServer = false;

    if (alsoDeleteFromLb && nickname) {
      try {
        const res = await fetch('/api/leaderboard', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nickname,
            ownerToken: getOrCreatePlayerToken(),
          }),
        });
        if (res.ok) {
          const json = await res.json();
          deletedServer = Boolean(json.deleted);
        }
      } catch {
        // Proceed with local clear even if offline
      }
    }

    clearAllLocalData();
    setNickname('');
    setHideOnLb(false);
    setClearingData(false);
    setShowClearConfirm(false);
    setClearedLocal(true);
    setPrivacyNotice(
      deletedServer
        ? 'Local browser data and your public leaderboard entry have been deleted.'
        : 'Local browser data cleared.'
    );
    setTimeout(() => setClearedLocal(false), 3500);
  };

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
                  PRIVACY &amp; DATA CONTROLS
                </span>
                <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Privacy Policy
                </h1>
                <p className="mt-1 font-mono text-xs text-amar-silver/80">
                  AMAR Integrity Arcade • Self-Service Player Privacy Controls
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

      {/* Interactive Self-Service Leaderboard Visibility Control */}
      <section className="rounded-xl border-2 border-amar-gold bg-white p-5 shadow-brutal dark:bg-amar-navy sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-amar-navy dark:text-amar-gold">
              {hideOnLb ? (
                <EyeOff className="h-5 w-5 text-amber-500" />
              ) : (
                <Eye className="h-5 w-5 text-amar-green dark:text-amar-gold" />
              )}
              Hide My Name on the Public Leaderboard
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
              Prefer to play privately? Toggle <strong>Private Mode</strong> to immediately hide
              your codename{nickname ? ` ("${nickname}")` : ''} from the public Top 20 leaderboard
              and keep future game scores local to your device.
            </p>
          </div>

          <button
            type="button"
            disabled={savingPrivacy}
            onClick={handleToggleLeaderboardVisibility}
            className={`inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-black px-4 py-2.5 font-heading text-xs font-bold uppercase tracking-wider shadow-brutal-sm transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:opacity-50 ${
              hideOnLb
                ? 'bg-amber-400 text-amar-navy hover:bg-amber-300'
                : 'bg-amar-green text-white hover:bg-emerald-600'
            }`}
          >
            {hideOnLb ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {savingPrivacy
              ? 'Updating...'
              : hideOnLb
                ? 'Private Mode: HIDDEN'
                : 'Leaderboard: VISIBLE'}
          </button>
        </div>

        {privacyNotice && (
          <p className="mt-3 flex items-center gap-2 rounded-lg border border-amar-gold/50 bg-amber-50/80 px-3 py-2 font-mono text-xs font-semibold text-amar-navy dark:bg-amar-navy-deep dark:text-amar-gold">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amar-green dark:text-amar-gold" />
            {privacyNotice}
          </p>
        )}
      </section>

      {/* Core Commitment */}
      <section className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-amar-navy dark:text-amar-gold">
          <ShieldCheck className="h-5 w-5 text-amar-green dark:text-amar-gold" />
          1. Minimal Data Collection (No Personal Information)
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-base">
          <strong>AMAR Integrity Arcade</strong> is a non-commercial educational web game hub built
          for university anti-corruption awareness. We collect only the bare minimum needed for the
          optional campus leaderboard, following Malaysia&apos;s Personal Data Protection Act (PDPA)
          data-minimization principles:
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-amar-graphite dark:text-amar-silver/85">
          <li>We do <strong>not</strong> require user accounts, real names, emails, phone numbers, passwords, or student IDs.</li>
          <li>We do <strong>not</strong> run advertising networks, behavioral trackers, or third-party tracking cookies.</li>
          <li>We do <strong>not</strong> collect precise geolocation, camera, or microphone data.</li>
          <li>Standard request IP addresses are only inspected transiently in memory for API rate-limiting and are never saved to our database.</li>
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
            Unless Private Mode is enabled above, finishing a game stores only your chosen{' '}
            <strong>Agent Codename</strong> (max 16 characters), your highest numeric scores, and a
            randomly generated browser ownership token (<code>crypto.randomUUID()</code>, stored
            locally so only your browser can hide/unhide your entry).
          </p>
          <p className="mt-2 text-xs leading-relaxed text-amar-graphite/85 dark:text-amar-silver/80">
            <strong>Retention:</strong> Inactive leaderboard entries are automatically removed
            after <strong>90 days</strong>, or earlier on request.
          </p>
          <p className="mt-2.5 rounded-lg border border-amar-gold/50 bg-amber-50/70 p-2.5 font-mono text-xs text-amar-navy dark:bg-amar-navy-deep dark:text-amar-silver/85">
            <strong>Tip:</strong> Choose a fun alias (e.g., <code>AuditorZero</code>) rather than
            your full legal name or student matric number.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
              <HardDrive className="h-5 w-5 text-amar-green dark:text-amar-gold" />
              3. Local Browser Storage
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
              Your browser&apos;s <code>localStorage</code> is used strictly on your own device to
              remember your Agent Codename, Light/Dark theme, sound mute toggle, Private Mode
              preference, and local ownership token.
            </p>
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                playClick();
                setShowClearConfirm(true);
              }}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border-2 border-amar-navy bg-amar-silver/60 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-amar-navy shadow-brutal-sm transition hover:bg-rose-100 hover:text-rose-700 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver dark:hover:border-rose-400 dark:hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {clearedLocal ? 'Local Data Cleared!' : 'Clear Local Browser Data'}
            </button>
          </div>
        </div>
      </section>

      {/* Open Source & Contact */}
      <section className="rounded-xl border-2 border-amar-navy bg-white p-5 shadow-brutal dark:border-amar-graphite dark:bg-amar-navy">
        <h2 className="flex items-center gap-2 font-heading text-base font-bold text-amar-navy dark:text-amar-gold">
          <Mail className="h-5 w-5 text-amar-green dark:text-amar-gold" />
          4. Hosting, Open-Source Transparency &amp; Support
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-amar-graphite dark:text-amar-silver/90">
          This web application is hosted on <strong>Vercel</strong> with database storage on{' '}
          <strong>Turso</strong>, which process standard server logs for uptime and security. The
          full source code is publicly auditable under the{' '}
          <Link
            href="/about#license"
            onClick={() => playClick()}
            className="font-semibold text-amar-green underline hover:text-amar-navy dark:text-amar-gold dark:hover:text-white"
          >
            GNU General Public License v3.0 (GPL-3.0)
          </Link>
          . If you switched devices or cleared your browser and need an older leaderboard entry
          removed manually, reach out to the AMAR Club committee or maintainer{' '}
          <a
            href="https://github.com/N3k0sint/Amar-Arcade"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-amar-navy underline decoration-amar-gold underline-offset-2 transition hover:text-amar-green dark:text-white dark:hover:text-amar-gold"
          >
            N3k0sint
          </a>
          .
        </p>
      </section>

      {/* Confirmation Popup before clearing localStorage */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-amar-navy-deep/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-local-title"
        >
          <div className="w-full max-w-md rounded-xl border-4 border-amar-navy bg-white p-5 text-amar-navy shadow-brutal-lg dark:border-amar-gold dark:bg-amar-navy dark:text-white">
            <div className="flex items-center gap-2.5 text-amar-red dark:text-amar-red-bright">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 id="clear-local-title" className="font-heading text-base font-bold uppercase">
                Clear Local Browser Data?
              </h3>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-amar-graphite dark:text-amar-silver/90 sm:text-sm">
              This will erase your saved <strong>Agent Codename</strong>, theme/sound preferences,
              and local browser token.
            </p>
            {nickname && (
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-amar-gold/50 bg-amber-50/80 p-2.5 text-xs font-medium text-amar-navy dark:bg-amar-navy-deep dark:text-amar-silver">
                <input
                  type="checkbox"
                  checked={alsoDeleteFromLb}
                  onChange={(e) => setAlsoDeleteFromLb(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-amar-red"
                />
                <span>
                  Also permanently delete <strong>&ldquo;{nickname}&rdquo;</strong> and its scores
                  from the public Campus Leaderboard.
                </span>
              </label>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={clearingData}
                onClick={() => {
                  playClick();
                  setShowClearConfirm(false);
                }}
                className="min-h-[44px] cursor-pointer rounded-lg border-2 border-amar-navy bg-amar-silver/60 px-3 py-2 font-heading text-xs font-bold uppercase text-amar-navy shadow-brutal-sm transition hover:bg-amar-silver disabled:opacity-50 dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearingData}
                onClick={handleConfirmClearLocal}
                className="min-h-[44px] cursor-pointer rounded-lg border-2 border-black bg-amar-red px-3 py-2 font-heading text-xs font-bold uppercase text-white shadow-brutal-sm transition hover:bg-amar-red-bright active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:opacity-50"
              >
                {clearingData ? 'Clearing...' : 'Yes, Clear Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
