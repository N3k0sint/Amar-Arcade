'use client';

import { useCallback, useEffect, useState } from 'react';
import { Award, Medal, RefreshCw, Trophy, X } from 'lucide-react';
import { playClick } from '@/lib/sound';

const TABS = [
  { id: 'overall', label: 'Overall Total', scoreKey: 'total', accent: 'amber' },
  { id: 'audit_run', label: 'Audit Run', scoreKey: 'audit_run', accent: 'emerald' },
  { id: 'approve_reject', label: 'Approve or Reject', scoreKey: 'approve_reject', accent: 'sky' },
  { id: 'integrity_swipe', label: 'Integrity Swipe', scoreKey: 'integrity_swipe', accent: 'rose' },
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
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
    >
      <div className="arcade-scanlines relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900 shadow-[0_0_50px_rgba(245,158,11,0.18)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-3.5 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="leaderboard-modal-title"
                className="truncate font-arcade text-[11px] font-bold tracking-wider text-white sm:text-sm"
              >
                AMAR LEADERBOARD
              </h2>
              <p className="truncate text-xs text-slate-400">
                Top 20 Campus Integrity Agents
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
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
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
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div
          className="grid grid-cols-2 gap-1.5 border-b border-slate-800 bg-slate-950/60 p-2.5 sm:grid-cols-4 sm:px-6"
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
                className={`min-h-[44px] cursor-pointer rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {loading && rows.length === 0 ? (
            <div className="py-12 text-center font-mono text-sm text-slate-400">
              Loading live rankings...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center text-sm text-rose-300">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-10 text-center">
              <Award className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm font-semibold text-slate-200">
                No scores logged yet for {currentTabConfig.label}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Play a mission to claim the #1 spot on campus!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {rows.map((row, idx) => {
                const rank = idx + 1;
                const isMe =
                  currentNickname &&
                  row.nickname.toLowerCase() === currentNickname.toLowerCase();
                const scoreVal = row[currentTabConfig.scoreKey] ?? 0;

                return (
                  <div
                    key={`${activeTab}-${row.nickname}`}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                      isMe
                        ? 'border-emerald-400/60 bg-emerald-500/15'
                        : 'border-slate-800 bg-slate-950/70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                          rank === 1
                            ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/50'
                            : rank === 2
                              ? 'bg-slate-300/15 text-slate-200 ring-1 ring-slate-400/40'
                              : rank === 3
                                ? 'bg-orange-500/15 text-orange-300 ring-1 ring-orange-400/40'
                                : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {rank <= 3 ? <Medal className="h-4 w-4" /> : `#${rank}`}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-mono text-sm font-bold text-slate-100">
                          {row.nickname}
                          {isMe && (
                            <span className="ml-2 rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                              You
                            </span>
                          )}
                        </p>
                        {activeTab === 'overall' && (
                          <p className="truncate font-mono text-[11px] text-slate-400">
                            AR: {row.audit_run} • A/R: {row.approve_reject} • IS: {row.integrity_swipe}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono">
                      <span className="text-base font-bold text-amber-400">
                        {Number(scoreVal).toLocaleString()}
                      </span>
                      <span className="ml-1 text-[10px] uppercase text-slate-400">pts</span>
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
