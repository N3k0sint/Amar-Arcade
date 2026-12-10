'use client';

import { useCallback, useEffect, useState } from 'react';
import { Award, Medal, RefreshCw, X } from 'lucide-react';
import { playClick } from '@/lib/sound';

const TABS = [
  { id: 'overall', label: 'Overall', scoreKey: 'total' },
  { id: 'audit_run', label: 'Audit Run', scoreKey: 'audit_run' },
  { id: 'approve_reject', label: 'Audit Doom', scoreKey: 'approve_reject' },
  { id: 'integrity_swipe', label: 'Swipe', scoreKey: 'integrity_swipe' },
  { id: 'whistleblower', label: 'Whistleblower', scoreKey: 'whistleblower' },
];

export default function LeaderboardModal({
  isOpen,
  onClose,
  initialTab = 'overall',
  currentNickname = '',
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [data, setData] = useState({
    overall: [],
    audit_run: [],
    approve_reject: [],
    integrity_swipe: [],
    whistleblower: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [isOpen, initialTab]);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/leaderboard', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData({
        overall: Array.isArray(json.overall) ? json.overall : [],
        audit_run: Array.isArray(json.audit_run) ? json.audit_run : [],
        approve_reject: Array.isArray(json.approve_reject) ? json.approve_reject : [],
        integrity_swipe: Array.isArray(json.integrity_swipe) ? json.integrity_swipe : [],
        whistleblower: Array.isArray(json.whistleblower) ? json.whistleblower : [],
      });
    } catch {
      setError('Could not load leaderboard right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchLeaderboard();
  }, [isOpen, fetchLeaderboard]);

  if (!isOpen) return null;

  const currentTabConfig = TABS.find((t) => t.id === activeTab) || TABS[0];
  const rows = data[activeTab] || [];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-amar-navy-deep/85 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
    >
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-4 border-amar-navy bg-white text-amar-navy shadow-brutal-lg dark:border-amar-gold dark:bg-amar-navy dark:text-amar-silver">
        {/* Institutional Navy & Gold Header */}
        <div className="flex items-center justify-between gap-2 border-b-4 border-amar-gold bg-amar-navy-deep px-3.5 py-3 text-white sm:gap-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border-2 border-amar-gold bg-amar-navy shadow-brutal-sm">
              <img
                src="/assets/characters/integrity-guardian.jpg"
                alt="Integrity Guardian"
                className="pixel-art h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="leaderboard-modal-title"
                className="truncate font-heading text-base font-bold tracking-wide text-amar-gold sm:text-lg"
              >
                AMAR Campus Leaderboard
              </h2>
              <p className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-amar-silver/75">
                Top 20 Integrity Agents
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                fetchLeaderboard();
              }}
              aria-label="Refresh leaderboard"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-2 border-amar-gold/60 bg-amar-navy text-amar-gold shadow-brutal-sm transition hover:bg-amar-gold hover:text-amar-navy active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                onClose?.();
              }}
              aria-label="Close leaderboard"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-amar-red text-white shadow-brutal-sm transition hover:bg-amar-red-bright active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 5 Category Tabs */}
        <div
          className="grid grid-cols-2 gap-1.5 border-b-2 border-amar-navy/20 bg-amar-silver/70 p-2.5 dark:border-amar-graphite dark:bg-amar-navy-deep sm:grid-cols-5 sm:gap-2 sm:px-5"
          role="tablist"
          aria-label="Leaderboard categories"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playClick();
                  setActiveTab(tab.id);
                }}
                className={`min-h-[44px] cursor-pointer rounded-lg border-2 px-2 py-2 font-heading text-xs font-bold uppercase tracking-wide transition active:translate-x-[1px] active:translate-y-[1px] ${
                  active
                    ? 'border-black bg-amar-gold text-amar-navy shadow-brutal-sm'
                    : 'border-amar-navy/25 bg-white text-amar-navy hover:border-amar-gold dark:border-amar-graphite dark:bg-amar-navy dark:text-amar-silver dark:hover:border-amar-gold/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Rankings List */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 sm:px-5">
          {loading && rows.length === 0 ? (
            <div className="py-12 text-center font-mono text-sm text-amar-graphite dark:text-amar-silver/70">
              Loading live rankings...
            </div>
          ) : error ? (
            <div className="rounded-lg border-2 border-black bg-amar-red p-4 text-center font-mono text-sm font-bold text-white shadow-brutal-sm">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-amar-graphite/40 bg-amar-silver/50 px-4 py-10 text-center dark:border-amar-graphite dark:bg-amar-navy-deep">
              <Award className="mx-auto h-8 w-8 text-amar-gold" />
              <p className="mt-3 font-heading text-sm font-bold text-amar-navy dark:text-white">
                No scores logged yet for {currentTabConfig.label}
              </p>
              <p className="mt-1 text-xs text-amar-graphite dark:text-amar-silver/70">
                Play a mission to claim the #1 spot on campus!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {rows.map((row, idx) => {
                const rank = idx + 1;
                const isMe =
                  currentNickname &&
                  row.nickname.toLowerCase() === currentNickname.toLowerCase();
                const scoreVal = row[currentTabConfig.scoreKey] ?? 0;

                return (
                  <div
                    key={`${activeTab}-${row.nickname}`}
                    className={`flex items-center justify-between gap-3 rounded-lg border-2 px-3.5 py-2.5 shadow-brutal-sm ${
                      isMe
                        ? 'border-amar-green bg-amar-green/15 text-amar-navy dark:border-amar-green-bright dark:bg-amar-green/25 dark:text-white'
                        : 'border-amar-navy/25 bg-amar-silver/40 text-amar-navy dark:border-amar-graphite dark:bg-amar-navy-deep dark:text-amar-silver'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-black font-mono text-xs font-bold ${
                          rank === 1
                            ? 'bg-amar-gold text-amar-navy'
                            : rank === 2
                              ? 'bg-amar-silver text-amar-navy'
                              : rank === 3
                                ? 'bg-amber-600 text-white'
                                : 'bg-white text-amar-graphite dark:bg-amar-navy dark:text-amar-silver/80'
                        }`}
                      >
                        {rank <= 3 ? <Medal className="h-4 w-4" /> : `#${rank}`}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-bold">
                          {row.nickname}
                          {isMe && (
                            <span className="ml-2 rounded border border-black bg-amar-gold px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amar-navy">
                              YOU
                            </span>
                          )}
                        </p>
                        {activeTab === 'overall' && (
                          <p className="truncate font-mono text-[11px] opacity-75">
                            AR: {row.audit_run} • AD: {row.approve_reject} • IS: {row.integrity_swipe} • WB: {row.whistleblower ?? 0}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono">
                      <span className="text-base font-bold text-amar-navy dark:text-amar-gold">
                        {Number(scoreVal).toLocaleString()}
                      </span>
                      <span className="ml-1 text-[10px] font-bold uppercase opacity-70">
                        pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
