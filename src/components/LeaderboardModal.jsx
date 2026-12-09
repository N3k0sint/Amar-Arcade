'use client';

import { useCallback, useEffect, useState } from 'react';
import { Award, Medal, RefreshCw, Trophy, X } from 'lucide-react';
import { playClick } from '@/lib/sound';

const TABS = [
  { id: 'overall', label: 'Overall Total', scoreKey: 'total' },
  { id: 'audit_run', label: 'Audit Run', scoreKey: 'audit_run' },
  { id: 'approve_reject', label: 'Approve / Reject', scoreKey: 'approve_reject' },
  { id: 'integrity_swipe', label: 'Integrity Swipe', scoreKey: 'integrity_swipe' },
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
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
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
      });
    } catch {
      setError('Could not load leaderboard right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchLeaderboard();
    }
  }, [isOpen, fetchLeaderboard]);

  if (!isOpen) return null;

  const currentTabConfig = TABS.find((t) => t.id === activeTab) || TABS[0];
  const rows = data[activeTab] || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
    >
      <div className="arcade-scanlines relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-4 border-black bg-[#fdfbf4] text-zinc-950 shadow-brutal-lg dark:border-amber-400 dark:bg-[#111827] dark:text-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-4 border-black bg-amber-400 px-3.5 py-3 text-zinc-950 dark:border-amber-400/50 sm:gap-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-black bg-white text-zinc-950 shadow-brutal-sm">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="leaderboard-modal-title"
                className="truncate font-arcade text-xs font-bold tracking-wider sm:text-base"
              >
                AMAR LEADERBOARD
              </h2>
              <p className="truncate font-mono text-[11px] font-bold uppercase text-zinc-800">
                TOP 20 CAMPUS AGENTS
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
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-white text-zinc-950 shadow-brutal-sm transition hover:bg-emerald-300 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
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
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-rose-500 text-white shadow-brutal-sm transition hover:bg-rose-400 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div
          className="grid grid-cols-2 gap-2 border-b-2 border-black bg-zinc-200 p-2.5 dark:border-zinc-700 dark:bg-zinc-950 sm:grid-cols-4 sm:px-5"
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
                className={`min-h-[44px] cursor-pointer rounded-lg border-2 border-black px-2 py-2 font-mono text-xs font-bold uppercase transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                  active
                    ? 'bg-emerald-400 text-zinc-950 shadow-brutal-sm'
                    : 'bg-white text-zinc-800 hover:bg-amber-100 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 sm:px-5">
          {loading && rows.length === 0 ? (
            <div className="py-12 text-center font-arcade text-xs text-zinc-500 dark:text-zinc-400">
              LOADING RANKINGS...
            </div>
          ) : error ? (
            <div className="rounded-lg border-2 border-black bg-rose-500 p-4 text-center font-mono text-sm font-bold text-white shadow-brutal-sm">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-zinc-400 bg-zinc-100 px-4 py-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <Award className="mx-auto h-8 w-8 text-zinc-500" />
              <p className="mt-3 font-arcade text-xs text-zinc-900 dark:text-zinc-100">
                NO SCORES YET FOR {currentTabConfig.label.toUpperCase()}
              </p>
              <p className="mt-1.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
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
                    className={`flex items-center justify-between gap-3 rounded-lg border-2 border-black px-3.5 py-2.5 shadow-brutal-sm ${
                      isMe
                        ? 'bg-emerald-300 text-zinc-950 dark:bg-emerald-500/25 dark:text-emerald-100'
                        : 'bg-white text-zinc-950 dark:bg-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-black font-arcade text-xs font-bold ${
                          rank === 1
                            ? 'bg-amber-400 text-zinc-950'
                            : rank === 2
                              ? 'bg-zinc-300 text-zinc-950'
                              : rank === 3
                                ? 'bg-orange-400 text-zinc-950'
                                : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                        }`}
                      >
                        {rank <= 3 ? <Medal className="h-4 w-4" /> : `#${rank}`}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-mono text-sm font-extrabold">
                          {row.nickname}
                          {isMe && (
                            <span className="ml-2 rounded border border-black bg-amber-300 px-1.5 py-0.5 font-arcade text-[9px] font-bold uppercase text-zinc-950">
                              YOU
                            </span>
                          )}
                        </p>
                        {activeTab === 'overall' && (
                          <p className="truncate font-mono text-[11px] opacity-75">
                            AR:{row.audit_run} | A/R:{row.approve_reject} | IS:{row.integrity_swipe}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-arcade">
                      <span className="text-sm font-bold text-amber-600 dark:text-amber-400 sm:text-base">
                        {Number(scoreVal).toLocaleString()}
                      </span>
                      <span className="ml-1 font-mono text-[10px] font-bold uppercase opacity-75">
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
