// In-house video analysis (/admin/inhouse): Navid's own players (only a name), their videos and a chat with
// Claude per video. Also the place to test a change in the analysis: every run keeps its own result.
//   GET  /api/admin/inhouse              → { players: [{ id, name, videos }] }
//   GET  /api/admin/inhouse?ref=IH0001   → one video: chat, progress, results
//   GET  /api/admin/inhouse?ref=…&result=1&from=0 → a piece of that finished video (3 MB at a time)
//   POST /api/admin/inhouse { action: 'player', name }          → { player }
//   POST /api/admin/inhouse { action: 'ask', ref, text, again } → a message to Claude; again = analyse the video from zero
// The upload itself: /api/admin/uploads { action: 'inhouse' } + /api/uploads/session + /done.
import { randomBytes } from 'node:crypto';
import { json, requireAdmin } from '../lib/auth.mjs';
import { readJSON, updateJSON } from '../lib/store.mjs';
import { downloadRange } from '../lib/google.mjs';
import { canAnalyze, NO_KEY } from '../lib/claude.mjs';
import { startInhouseRun } from '../lib/inhouse-start.mjs';
import { kindForPlan } from '../../shared/report.js';

const PLAYERS = 'inhouse/players';
const PIECE = 3 * 1024 * 1024; // a function may answer with at most 6 MB
const reportKey = (ref) => `reports/by-ref/${ref}`;

// Still working? A background job stops after 15 minutes, sometimes without a word.
function state(r) {
  const h = r?.inhouse;
  if (!h) return { status: 'new' };
  if (h.status !== 'running') return { status: h.status, error: h.error ?? null };
  if (h.stage === 'ai' && r.ai?.status === 'failed') return { status: 'failed', error: r.ai.error };
  if (Date.now() - Date.parse(h.startedAt) > 31 * 60e3) return { status: 'failed', error: 'It took too long and stopped. Try again.' };
  return h.stage === 'ai' ? { status: 'running', step: r.ai?.step ?? 'Claude is looking at the video…', progress: r.ai?.progress ?? 0 } : { status: 'running', step: h.step ?? 'Claude is working…' };
}

export default async (req) => {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const url = new URL(req.url);
  const uploads = async () => (await readJSON('uploads/list', [])).filter((u) => u.inhouse && u.status === 'uploaded');

  if (req.method === 'GET') {
    const ref = url.searchParams.get('ref');
    if (!ref) {
      const [players, list] = await Promise.all([readJSON(PLAYERS, []), uploads()]);
      return json({ players: players.map((p) => ({ id: p.id, name: p.name, videos: list.filter((u) => u.inhouse === p.id).reverse().map((u) => ({ ref: u.ref, at: u.createdAt, notes: u.notes })) })) });
    }
    const u = (await uploads()).find((x) => x.ref === ref);
    if (!u) return json({ error: 'Video not found.' }, 404);
    const r = await readJSON(reportKey(ref));
    // The analysis is ready (or a message is waiting) but the video job never started: start it again
    const h = r?.inhouse;
    const waiting = h?.status === 'running' && (h.stage === 'queued' || (h.stage === 'ai' && r.ai?.status === 'ready'));
    const since = Math.max(Date.parse(h?.kickedAt ?? '') || 0, h?.stage === 'ai' ? Date.parse(r.ai?.checkedAt ?? r.ai?.at ?? '') || 0 : 0);
    if (waiting && Date.now() - since > 20e3) {
      await updateJSON(reportKey(ref), (x) => { x.inhouse.kickedAt = new Date().toISOString(); }, {});
      await startInhouseRun(ref).catch((err) => console.error(`in-house ${ref}: ${err.message}`));
    }
    const results = h?.results ?? [];
    if (url.searchParams.has('result')) {
      const x = results.find((y) => y.n === Number(url.searchParams.get('result')));
      const from = Math.max(0, Math.floor(Number(url.searchParams.get('from')) || 0));
      if (!x || from >= x.bytes) return json({ error: 'Video not found.' }, 404);
      const piece = await downloadRange(x.fileId, from, Math.min(x.bytes, from + PIECE) - 1);
      return new Response(piece, { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' } });
    }
    return json({ ref, playerId: u.inhouse, name: u.firstName, at: u.createdAt, ...state(r), chat: r?.inhouse?.chat ?? [], results: results.map(({ fileId, clips, ...x }) => x) });
  }

  const b = await req.json().catch(() => ({}));
  if (b.action === 'player') {
    const name = String(b.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!name) return json({ error: 'Write the player’s name.' }, 400);
    const player = await updateJSON(PLAYERS, (list) => {
      const same = list.find((p) => p.name.toLowerCase() === name.toLowerCase());
      if (same) return same;
      const p = { id: randomBytes(6).toString('hex'), name, createdAt: new Date().toISOString() };
      list.push(p);
      return p;
    }, []);
    return json({ player });
  }

  if (b.action === 'ask') {
    if (!canAnalyze()) return json({ error: NO_KEY }, 503);
    const u = (await uploads()).find((x) => x.ref === b.ref);
    if (!u) return json({ error: 'Video not found.' }, 404);
    const text = String(b.text ?? '').trim().slice(0, 2000);
    const old = await readJSON(reportKey(u.ref));
    if (state(old).status === 'running') return json({ error: 'Claude is still working on your last message.' }, 409);
    const full = Boolean(b.again) || !old?.ai?.moments?.length || !old.items?.some((i) => i.title); // nothing analysed yet: start with that
    if (!text && !full) return json({ error: 'Write what you want.' }, 400);
    const now = new Date().toISOString();
    await updateJSON(reportKey(u.ref), (x) => {
      if (!x.ref) Object.assign(x, { // the same report an order gets, so the analysis is exactly the same
        ref: u.ref, token: randomBytes(16).toString('hex'), kind: kindForPlan(u.plan), plan: u.plan, shots: 1, lang: u.language, status: 'draft',
        student: { firstName: u.firstName, lastName: '', phone: u.phone }, folderId: u.folderId, studentNotes: u.notes ?? '',
        headline: '', summary: '', strengths: '', closing: '', items: [], shotRatings: [], scores: {}, weeks: [], videoFileId: null, mediaFileId: null,
        createdAt: now, updatedAt: null, publishedAt: null,
      });
      const h = (x.inhouse ??= { chat: [], results: [] });
      const wish = text || h.wish || u.notes || '';
      h.chat.push({ from: 'navid', at: now, text: b.again ? `🔁 Analyse again from zero${text ? `: ${text}` : ''}` : text || 'Analyse this video.' });
      Object.assign(h, { status: 'running', fresh: full, stage: full ? 'ai' : 'queued', step: null, kickedAt: full ? null : now, error: null, startedAt: now, ask: wish, seconds: u.seconds ?? null, ...(h.wish === undefined || full ? { wish } : {}) });
      if (full && text && text !== u.notes) x.studentNotes = [u.notes, text].filter(Boolean).join('\n'); // e.g. “wrong player, it is the one in blue”
      if (full) x.ai = { status: 'running', step: 'Starting…', progress: 0, startedAt: now };
    }, {});
    if (full) {
      await fetch(`${url.origin}/api/ai-run`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() }, body: JSON.stringify({ ref: u.ref }),
      });
    } else await startInhouseRun(u.ref).catch((err) => console.error(`in-house ${u.ref}: ${err.message}`));
    return json({ ok: true });
  }
  return json({ error: 'Unknown action.' }, 400);
};

export const config = { path: '/api/admin/inhouse' };
