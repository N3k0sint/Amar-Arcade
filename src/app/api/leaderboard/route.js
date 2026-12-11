import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const VALID_GAMES = new Set([
  'audit_run',
  'approve_reject',
  'integrity_swipe',
  'whistleblower',
]);
const MAX_SCORE_BY_GAME = {
  audit_run: 15000,
  approve_reject: 25000,
  integrity_swipe: 1100,
  whistleblower: 2850,
};

// Lightweight in-memory sliding-window rate limiter (per client IP) for write endpoints
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_POST = 20;
const RATE_LIMIT_PATCH = 15;
const PRUNE_INTERVAL_MS = 60 * 60 * 1000; // Prune inactive >90-day rows at most once per hour
const rateBuckets = globalThis.__amarRateBuckets || new Map();
if (process.env.NODE_ENV !== 'production') {
  globalThis.__amarRateBuckets = rateBuckets;
}
let lastPruneAt = globalThis.__amarLastPruneAt || 0;

async function pruneExpiredScores(db) {
  const now = Date.now();
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) return;
  lastPruneAt = now;
  globalThis.__amarLastPruneAt = now;
  try {
    await db.execute(`DELETE FROM scores WHERE updated_at < datetime('now', '-90 days')`);
  } catch (err) {
    console.warn('[leaderboard] 90-day retention prune skipped:', err?.message || err);
  }
}

function isAllowedOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // Same-origin non-CORS or server calls
  const host = request.headers.get('host');
  const forwardedHost = request.headers.get('x-forwarded-host');
  if (!host && !forwardedHost) return true;
  try {
    const parsed = new URL(origin);
    return parsed.host === host || (Boolean(forwardedHost) && parsed.host === forwardedHost);
  } catch {
    return false;
  }
}

function getClientIp(request) {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim().slice(0, 64);
  return request.headers.get('x-real-ip')?.trim().slice(0, 64) || 'unknown';
}

function checkRateLimit(request, bucketName, maxRequests) {
  const now = Date.now();
  const key = `${bucketName}:${getClientIp(request)}`;

  // Prune stale buckets if map grows large
  if (rateBuckets.size > 2000) {
    for (const [k, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, fresh);
    }
  }

  const recent = (rateBuckets.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= maxRequests) {
    const oldest = recent[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateBuckets.set(key, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function sanitizeNickname(raw) {
  return String(raw ?? '')
    .replace(/[^\p{L}\p{N}_\- .]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 16);
}

function mapRow(row) {
  const audit_run = Number(row.audit_run) || 0;
  const approve_reject = Number(row.approve_reject) || 0;
  const integrity_swipe = Number(row.integrity_swipe) || 0;
  const whistleblower = Number(row.whistleblower) || 0;
  return {
    nickname: String(row.nickname),
    audit_run,
    approve_reject,
    integrity_swipe,
    whistleblower,
    total: audit_run + approve_reject + integrity_swipe + whistleblower,
    updated_at: row.updated_at ? String(row.updated_at) : null,
  };
}

export async function GET() {
  try {
    const db = await getDb();
    await pruneExpiredScores(db);

    const [overallRes, auditRes, approveRes, swipeRes, whistleRes] = await Promise.all([
      db.execute(`
        SELECT nickname, audit_run, approve_reject, integrity_swipe, whistleblower,
               (audit_run + approve_reject + integrity_swipe + whistleblower) AS total,
               updated_at
        FROM scores
        WHERE COALESCE(hidden, 0) = 0
        ORDER BY total DESC, updated_at ASC
        LIMIT 20
      `),
      db.execute(`
        SELECT nickname, audit_run, approve_reject, integrity_swipe, whistleblower, updated_at
        FROM scores
        WHERE COALESCE(hidden, 0) = 0 AND audit_run > 0
        ORDER BY audit_run DESC, updated_at ASC
        LIMIT 20
      `),
      db.execute(`
        SELECT nickname, audit_run, approve_reject, integrity_swipe, whistleblower, updated_at
        FROM scores
        WHERE COALESCE(hidden, 0) = 0 AND approve_reject > 0
        ORDER BY approve_reject DESC, updated_at ASC
        LIMIT 20
      `),
      db.execute(`
        SELECT nickname, audit_run, approve_reject, integrity_swipe, whistleblower, updated_at
        FROM scores
        WHERE COALESCE(hidden, 0) = 0 AND integrity_swipe > 0
        ORDER BY integrity_swipe DESC, updated_at ASC
        LIMIT 20
      `),
      db.execute(`
        SELECT nickname, audit_run, approve_reject, integrity_swipe, whistleblower, updated_at
        FROM scores
        WHERE COALESCE(hidden, 0) = 0 AND whistleblower > 0
        ORDER BY whistleblower DESC, updated_at ASC
        LIMIT 20
      `),
    ]);

    return NextResponse.json(
      {
        overall: overallRes.rows.map(mapRow),
        audit_run: auditRes.rows.map(mapRow),
        approve_reject: approveRes.rows.map(mapRow),
        integrity_swipe: swipeRes.rows.map(mapRow),
        whistleblower: whistleRes.rows.map(mapRow),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (error) {
    console.error('[GET /api/leaderboard] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load leaderboard data.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    if (!isAllowedOrigin(request)) {
      return NextResponse.json(
        { error: 'Cross-origin score submissions are not permitted.' },
        { status: 403 }
      );
    }

    const rate = checkRateLimit(request, 'post', RATE_LIMIT_POST);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many score submissions. Please wait a moment and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const nickname = sanitizeNickname(body?.nickname);
    const game = String(body?.game ?? '').trim();
    const ownerToken = String(body?.ownerToken ?? '').trim().slice(0, 64);
    const rawScore = Number(body?.score);

    if (!nickname) {
      return NextResponse.json(
        { error: 'A valid nickname (1–16 characters) is required.' },
        { status: 400 }
      );
    }

    if (!VALID_GAMES.has(game)) {
      return NextResponse.json(
        {
          error:
            'Invalid game key. Must be audit_run, approve_reject, integrity_swipe, or whistleblower.',
        },
        { status: 400 }
      );
    }

    const maxAllowed = MAX_SCORE_BY_GAME[game] ?? 15000;
    if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > maxAllowed) {
      console.warn(
        `[POST /api/leaderboard] Rejected out-of-range score (${rawScore}) for ${game} by "${nickname}"`
      );
      return NextResponse.json(
        { error: `Score must be between 0 and ${maxAllowed.toLocaleString()} for this game.` },
        { status: 400 }
      );
    }
    const score = Math.floor(rawScore);

    const db = await getDb();
    await pruneExpiredScores(db);

    // Check existing best score to report whether this submission is a new personal record
    const existingRes = await db.execute({
      sql: `SELECT ${game} AS prev_score FROM scores WHERE nickname = ?`,
      args: [nickname],
    });
    const prevScore = existingRes.rows.length > 0 ? Number(existingRes.rows[0].prev_score) || 0 : 0;
    const isNewRecord = score > prevScore;

    await db.execute({
      sql: `
        INSERT INTO scores (nickname, ${game}, owner_token, hidden, updated_at)
        VALUES (?, ?, ?, 0, CURRENT_TIMESTAMP)
        ON CONFLICT(nickname) DO UPDATE SET
          ${game} = MAX(scores.${game}, excluded.${game}),
          owner_token = CASE
            WHEN COALESCE(scores.owner_token, '') = '' AND excluded.owner_token != '' THEN excluded.owner_token
            ELSE scores.owner_token
          END,
          updated_at = CASE
            WHEN excluded.${game} > scores.${game} THEN CURRENT_TIMESTAMP
            ELSE scores.updated_at
          END
      `,
      args: [nickname, score, ownerToken],
    });

    const updatedRes = await db.execute({
      sql: `
        SELECT nickname, audit_run, approve_reject, integrity_swipe, whistleblower, updated_at
        FROM scores
        WHERE nickname = ?
      `,
      args: [nickname],
    });

    return NextResponse.json({
      ok: true,
      isNewRecord,
      player: updatedRes.rows.length > 0 ? mapRow(updatedRes.rows[0]) : null,
    });
  } catch (error) {
    console.error('[POST /api/leaderboard] Error:', error);
    return NextResponse.json(
      { error: 'Failed to submit score.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    if (!isAllowedOrigin(request)) {
      return NextResponse.json(
        { error: 'Cross-origin privacy updates are not permitted.' },
        { status: 403 }
      );
    }

    const rate = checkRateLimit(request, 'patch', RATE_LIMIT_PATCH);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many privacy updates. Please wait a moment and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const nickname = sanitizeNickname(body?.nickname);
    const ownerToken = String(body?.ownerToken ?? '').trim().slice(0, 64);
    const hidden = body?.hidden ? 1 : 0;

    if (!nickname || !ownerToken) {
      return NextResponse.json(
        { error: 'Nickname and browser verification token are required.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existingRes = await db.execute({
      sql: `SELECT nickname, owner_token FROM scores WHERE LOWER(nickname) = LOWER(?)`,
      args: [nickname],
    });

    if (existingRes.rows.length === 0) {
      return NextResponse.json({ ok: true, hidden: Boolean(hidden), updated: false });
    }

    const matchedNickname = String(existingRes.rows[0].nickname);
    const storedToken = String(existingRes.rows[0].owner_token || '');
    if (storedToken && storedToken !== ownerToken) {
      return NextResponse.json(
        { error: 'This codename was registered from a different browser session.' },
        { status: 403 }
      );
    }

    await db.execute({
      sql: `UPDATE scores SET hidden = ?, owner_token = ? WHERE nickname = ?`,
      args: [hidden, ownerToken, matchedNickname],
    });

    return NextResponse.json({ ok: true, hidden: Boolean(hidden), updated: true });
  } catch (error) {
    console.error('[PATCH /api/leaderboard] Error:', error);
    return NextResponse.json(
      { error: 'Failed to update leaderboard visibility.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    if (!isAllowedOrigin(request)) {
      return NextResponse.json(
        { error: 'Cross-origin deletion requests are not permitted.' },
        { status: 403 }
      );
    }

    const rate = checkRateLimit(request, 'delete', RATE_LIMIT_PATCH);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a moment and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const nickname = sanitizeNickname(body?.nickname);
    const ownerToken = String(body?.ownerToken ?? '').trim().slice(0, 64);

    if (!nickname || !ownerToken) {
      return NextResponse.json(
        { error: 'Nickname and browser verification token are required.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existingRes = await db.execute({
      sql: `SELECT nickname, owner_token FROM scores WHERE LOWER(nickname) = LOWER(?)`,
      args: [nickname],
    });

    if (existingRes.rows.length === 0) {
      return NextResponse.json({ ok: true, deleted: false });
    }

    const matchedNickname = String(existingRes.rows[0].nickname);
    const storedToken = String(existingRes.rows[0].owner_token || '');
    if (storedToken && storedToken !== ownerToken) {
      return NextResponse.json(
        { error: 'This codename was registered from a different browser session.' },
        { status: 403 }
      );
    }

    await db.execute({
      sql: `DELETE FROM scores WHERE nickname = ?`,
      args: [matchedNickname],
    });

    return NextResponse.json({ ok: true, deleted: true });
  } catch (error) {
    console.error('[DELETE /api/leaderboard] Error:', error);
    return NextResponse.json(
      { error: 'Failed to delete leaderboard entry.' },
      { status: 500 }
    );
  }
}
