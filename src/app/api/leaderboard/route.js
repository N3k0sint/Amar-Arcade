import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const VALID_GAMES = new Set([
  'audit_run',
  'approve_reject',
  'integrity_swipe',
  'whistleblower',
]);
const MAX_SCORE = 50000;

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

    return NextResponse.json({
      overall: overallRes.rows.map(mapRow),
      audit_run: auditRes.rows.map(mapRow),
      approve_reject: approveRes.rows.map(mapRow),
      integrity_swipe: swipeRes.rows.map(mapRow),
      whistleblower: whistleRes.rows.map(mapRow),
    });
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
    const score = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(MAX_SCORE, Math.floor(rawScore)))
      : 0;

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

    const db = await getDb();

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
      sql: `SELECT owner_token FROM scores WHERE nickname = ?`,
      args: [nickname],
    });

    if (existingRes.rows.length === 0) {
      return NextResponse.json({ ok: true, hidden: Boolean(hidden), updated: false });
    }

    const storedToken = String(existingRes.rows[0].owner_token || '');
    if (storedToken && storedToken !== ownerToken) {
      return NextResponse.json(
        { error: 'This codename was registered from a different browser session.' },
        { status: 403 }
      );
    }

    await db.execute({
      sql: `UPDATE scores SET hidden = ?, owner_token = ? WHERE nickname = ?`,
      args: [hidden, ownerToken, nickname],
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
