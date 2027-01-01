// Video analysis reports — one per upload (VA0001…), written by Navid in the admin builder.
//   GET  /api/admin/reports/:ref          (admin) the report (a fresh draft the first time) + the folder's files
//   PUT  /api/admin/reports/:ref          (admin) save the draft
//   POST /api/admin/reports/:ref/publish  (admin) publish: PDF, and the first time the email with the finished video
//   POST /api/admin/reports/:ref/send     (admin) the same email again
//   POST /api/admin/reports/:ref/video    (admin) where the browser uploads the finished video
//   GET  /api/report/:token               the student's report (drafts only with the admin key, for preview)
//                                         a second link (coachToken) shows the same report for the student's coach, without profile or history
//   GET  /api/player/:token               a player's progress: every published report, scores over time
//   GET  /api/admin/players               (admin) all players with reports
import { randomBytes } from 'node:crypto';
import { isAdmin, json, requireAdmin } from '../lib/auth.mjs';
import { logActivity, readJSON, updateJSON } from '../lib/store.mjs';
import { listFolder, startResumableUpload } from '../lib/google.mjs';
import { SITE_URL } from '../lib/google.mjs';
import { ensurePlayer as savePlayer, externalKey, linkEmail, owns, playerKey, playerTokenKey } from '../lib/players.mjs';
import { AREAS, KINDS, MAX_MAIL_VIDEO, SHOTS, areaScore, kindForPlan, maxItems } from '../../shared/report.js';
import { hasMachine, machineOf } from '../../shared/machine.js';
import { forPlayer } from '../../shared/soon.js';
import { loyaltyState } from '../../shared/loyalty.js';
import { LOYALTY } from '../../assets/js/config.js';
import { isLanguage, languageName } from '../../shared/languages.js';
import { reportMessage } from '../lib/deliver.mjs';
import { canAnalyze, NO_KEY } from '../lib/claude.mjs';

const UPLOADS = 'uploads/list';
const INDEX = 'reports/index'; // [{ ref, token, phone, kind, status, publishedAt }]
const reportKey = (ref) => `reports/by-ref/${ref}`;
const tokenKey = (token) => `reports/by-token/${token}`;
const digits = (p) => String(p ?? '').replace(/\D/g, '');
const str = (s, n = 400) => String(s ?? '').replace(/\r/g, '').trim().slice(0, n);
const line = (s, n = 120) => str(s, n).replace(/\s+/g, ' ');

const findUpload = async (ref) => (await readJSON(UPLOADS, [])).find((u) => u.ref === ref);
const reportUrl = (token) => `${SITE_URL}/report/${token}`;

// Average of the scorecard (Match Reports only); null when there are no scores.
function scoreAverage(scores) {
  const v = AREAS.map((a) => scores?.[a.id]?.score).filter((n) => Number.isFinite(n));
  return v.length ? Math.round((v.reduce((s, n) => s + n, 0) / v.length) * 10) / 10 : null;
}

// Every player (by phone number) gets one private progress link.
async function ensurePlayer(r, u) {
  if (!u.email) return savePlayer(r.student);
  const player = await linkEmail(u); // null: the number belongs to a profile with another email, Navid decides in admin
  await updateJSON(UPLOADS, (list) => { const x = list.find((y) => y.ref === u.ref); if (x) x.profile = player ? 'linked' : 'check'; }, []);
  return player;
}

// The link for the student's own coach (older reports get theirs the first time they are opened).
async function coachToken(r) {
  if (r.coachToken) return r.coachToken;
  const t = await updateJSON(reportKey(r.ref), (x) => { x.coachToken ??= randomBytes(16).toString('hex'); return x.coachToken; }, {});
  await updateJSON(tokenKey(t), (x) => { Object.assign(x, { ref: r.ref, coach: true }); }, {});
  return t;
}

// Where an order stands, in the player's words
const orderState = (u) => (u.reportToken || u.sharedAt ? 'ready' : u.payment === 'waiting' ? 'pay' : ['claimed', 'later'].includes(u.payment) ? 'checking' : 'analysis');

// Published reports of one player, oldest first.
async function playerReports(phone) {
  const index = (await readJSON(INDEX, [])).filter((x) => x.status === 'published' && x.phone === phone)
    .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  const out = [];
  for (const x of index) {
    const r = await readJSON(reportKey(x.ref));
    if (r) out.push(r);
  }
  return out;
}

function blankReport(u) {
  const kind = kindForPlan(u.plan);
  return {
    ref: u.ref, token: randomBytes(16).toString('hex'), kind, plan: u.plan, shots: u.shots ?? 1,
    lang: isLanguage(u.language) ? u.language : digits(u.phone).startsWith('370') ? 'lt' : 'en', status: 'draft',
    student: { firstName: u.firstName, lastName: u.lastName, phone: u.phone },
    machine: u.machine ?? 'no', folderId: u.folderId, studentNotes: u.notes ?? '',
    headline: '', summary: '', strengths: '', closing: '',
    items: [], shotRatings: [], stats: [], scores: {}, weeks: [], videoFileId: null, mediaFileId: null,
    createdAt: new Date().toISOString(), updatedAt: null, publishedAt: null,
  };
}

// Only keep the fields the builder may set, trimmed to sane sizes.
// A field left out of the save keeps its stored value (a partial save must never wipe the draft).
function sanitize(r, given) {
  const b = { ...given };
  for (const k of ['kind', 'lang', 'headline', 'summary', 'strengths', 'closing', 'items', 'shotRatings', 'stats', 'weeks', 'videoFileId', 'mediaFileId']) if (!(k in b)) b[k] = r[k];
  const keepScores = !('scores' in b);
  const kind = KINDS[b.kind] ? b.kind : r.kind;
  const spec = KINDS[kind];
  const limit = maxItems(kind, r.shots);
  const fileId = (v) => (/^[\w-]{10,100}$/.test(String(v ?? '')) ? String(v) : null);
  const shotId = (v) => (SHOTS.some((s) => s.id === v) ? v : '');
  const rated = new Set();
  const shotRatings = (Array.isArray(b.shotRatings) ? b.shotRatings : []).map((x) => ({ shot: shotId(x?.shot), score: Math.round(Number(x?.score)) }))
    .filter((x) => x.shot && x.score >= 1 && x.score <= 10 && !rated.has(x.shot) && rated.add(x.shot)).slice(0, 6);
  const stats = (Array.isArray(b.stats) ? b.stats : []).map((x) => ({ label: line(x?.label, 60), value: line(x?.value, 40) })).filter((x) => x.label && x.value).slice(0, 8);
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, limit).map((i) => ({
    shot: shotId(i?.shot), videoFileId: fileId(i?.videoFileId),
    time: line(i?.time, 12), confirmed: i?.confirmed === true || i?.confirmed === 'true', clipStart: line(i?.clipStart, 12), clipLen: Number(i?.clipLen) > 0 ? Math.min(8, Number(i.clipLen)) : null, title: line(i?.title), detail: str(i?.detail, 600),
    fix: str(i?.fix, 600), drillName: line(i?.drillName, 80), drillHow: str(i?.drillHow, 600), drillOk: i?.drillOk === true || i?.drillOk === 'true', machine: hasMachine(machineOf(i)) ? machineOf(i) : '',
  }));
  const scores = {};
  if (spec.scores) {
    for (const a of AREAS) {
      const s = b.scores?.[a.id] ?? {};
      const num = (v) => { const n = Math.round(Number(v)); return n >= 1 && n <= 10 ? n : null; };
      const shots = {};
      for (const shot of a.shots) {
        const x = s.shots?.[shot.id];
        if (num(x?.score) !== null || x?.note) shots[shot.id] = { score: num(x?.score), note: line(x?.note, 120) };
      }
      const manual = num(s.score);
      // Stored score is final: typed by Navid, else the average of the shots he scored
      scores[a.id] = { score: manual ?? areaScore({ shots }), manual: manual !== null, note: line(s.note, 160), shots };
    }
  }
  const weeks = (Array.isArray(b.weeks) ? b.weeks : []).slice(0, spec.weeks).map((w) => ({ focus: line(w?.focus, 100), plan: str(w?.plan, 800) }));
  return {
    ...r, kind, lang: isLanguage(b.lang) ? b.lang : 'en',
    headline: line(b.headline, 140), summary: str(b.summary, 1500), strengths: str(b.strengths, 800), closing: str(b.closing, 800),
    items, shotRatings, stats, scores: keepScores ? r.scores ?? {} : scores, weeks, videoFileId: fileId(b.videoFileId), mediaFileId: fileId(b.mediaFileId),
    // one voice-over line per fix (spoken in Navid's Higgsfield voice, then laid on the fix clip)
    // Navid's choice: show the AI's shot breakdown (marked pictures) on the student's report
    showBreakdown: 'showBreakdown' in b ? b.showBreakdown === true : r.showBreakdown === true,
    voiceLines: (Array.isArray(b.voiceLines) ? b.voiceLines : r.voiceLines ?? []).slice(0, limit).map((t) => str(t, 300)),
    updatedAt: new Date().toISOString(),
  };
}

const saveReport = async (r) => {
  await updateJSON(reportKey(r.ref), (x) => { const { coachToken: coach, mail } = x; Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, r, coach ? { coachToken: coach } : {}, mail ? { mail } : {}); }, {});
  await updateJSON(tokenKey(r.token), (x) => { x.ref = r.ref; }, {});
};

// Puts the email in the queue and starts it in the background (the video makes it slow). false: one is already on its way.
async function queueMail(req, ref) {
  const ok = await updateJSON(reportKey(ref), (x) => {
    if (['queued', 'sending'].includes(x.mail?.status) && Date.now() - Date.parse(x.mail.at) < 16 * 60e3) return false;
    x.mail = { status: 'queued', at: new Date().toISOString() };
    return true;
  }, {});
  if (!ok) return false;
  await fetch(`${new URL(req.url).origin}/api/deliver-run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() },
    body: JSON.stringify({ ref }),
  }).catch((err) => updateJSON(reportKey(ref), (x) => { x.mail = { status: 'failed', error: err.message, at: new Date().toISOString() }; }, {}));
  return true;
}

// What the student's page needs (no phone number, no folder id).
async function publicView(full) {
  const r = forPlayer(full);
  const uploads = await readJSON(UPLOADS, []);
  const upload = (ref) => uploads.find((u) => u.ref === ref);
  const player = await readJSON(playerKey(digits(r.student.phone)));
  const mine = owns(player, upload(r.ref)); // else this phone number belongs to somebody else's profile
  const index = mine ? await readJSON(INDEX, []) : [];
  const earlier = index.filter((x) => x.status === 'published' && x.ref !== r.ref && x.phone === digits(r.student.phone) && owns(player, upload(x.ref)) &&
    (!r.publishedAt || x.publishedAt < r.publishedAt)).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  const history = [];
  for (const x of earlier.slice(-6)) {
    const e = await readJSON(reportKey(x.ref));
    if (e) history.push({ token: e.token, kind: e.kind, headline: e.headline, publishedAt: e.publishedAt, scores: e.scores });
  }
  const { student, folderId, studentNotes, ai, clips, mail, ...rest } = r; // ai notes and raw clips are for Navid only
  // The video is only in the email. Reports from before that keep the video on the page: those players never got a file.
  if (r.videoByMail || !r.publishedAt) Object.assign(rest, { videoFileId: null, mediaFileId: null, items: r.items.map((i) => ({ ...i, videoFileId: null })) });
  // the shot breakdown pictures, only when Navid ticked "show on the student's report"
  const breakdown = r.showBreakdown && ai?.breakdown?.length ? ai.breakdown.map((s) => ({
    index: s.index, time: s.time, title: s.title,
    phases: s.phases.map((p) => ({ name: p.name, time: p.time, caption: p.caption, img: `/api/report-frame?token=${r.token}&img=${encodeURIComponent(p.img.split('/').pop())}&v=${encodeURIComponent(ai.breakdownAt ?? '')}` })),
  })) : null;
  return { ...rest, breakdown, student: { firstName: student.firstName, lastName: student.lastName }, history, playerToken: mine ? player?.token ?? null : null,
    coachToken: r.status === 'published' ? await coachToken(r) : null };
}

// The same report for the student's own coach: nothing that leads to the profile or to older reports.
async function coachView(r, token) {
  const v = await publicView(r);
  for (const k of ['token', 'coachToken', 'playerToken', 'pdfFileId', 'voiceLines', 'plan', 'closing']) delete v[k];
  const own = (img) => img.replace(`token=${r.token}`, `token=${token}`);
  return { ...v, history: [], coachView: true, breakdown: v.breakdown?.map((s) => ({ ...s, phases: s.phases.map((p) => ({ ...p, img: own(p.img) })) })) ?? null };
}

export default async (req, context) => {
  const { pathname } = new URL(req.url);

  // ---------- student ----------
  if (pathname.startsWith('/api/report/')) {
    const token = String(context.params.token ?? '');
    if (!/^[a-f0-9]{32}$/.test(token)) return json({ error: 'Report not found.' }, 404);
    const pointer = await readJSON(tokenKey(token));
    const r = pointer && await readJSON(reportKey(pointer.ref));
    if (!r || (r.status !== 'published' && !isAdmin(req))) return json({ error: 'Report not found.' }, 404);
    return json(pointer.coach ? await coachView(r, token) : await publicView(r));
  }

  if (pathname.startsWith('/api/player/')) {
    const token = String(context.params.token ?? '');
    const pointer = /^[a-f0-9]{32}$/.test(token) && await readJSON(playerTokenKey(token));
    if (!pointer) return json({ error: 'Player not found.' }, 404);
    const player = await readJSON(playerKey(pointer.phone));
    const uploads = (await readJSON(UPLOADS, [])).filter((u) => digits(u.phone) === pointer.phone);
    const allowed = (ref) => owns(player, uploads.find((u) => u.ref === ref));
    const reports = (await playerReports(pointer.phone)).filter((r) => allowed(r.ref));
    // what the player told us on the upload form (their newest upload that has it)
    const mine = uploads.filter((u) => u.status !== 'started' && owns(player, u)).reverse();
    return json({
      firstName: player.firstName, lastName: player.lastName,
      dominantEye: mine.find((u) => u.dominantEye)?.dominantEye ?? '', model: mine.find((u) => u.model)?.model ?? '', plan: mine[0]?.plan ?? '', lang: mine[0]?.site ?? '',
      loyalty: LOYALTY.active ? loyaltyState(mine, uploads.filter((u) => !u.inhouse)) : null,
      orders: mine.map((u) => ({
        ref: u.ref, item: u.itemName || u.planName, amount: u.amount ?? null, at: u.uploadedAt ?? u.createdAt, state: orderState(u),
        reportToken: u.reportToken ?? null, shot: u.shot ?? '',
        pay: orderState(u) === 'pay' && u.uploadId && Date.now() - Date.parse(u.createdAt) < 14 * 864e5 ? `/upload?order=${u.uploadId}` : null,
      })),
      reports: reports.map((r) => ({
        token: r.token, ref: r.ref, kind: r.kind, lang: r.lang, headline: r.headline, publishedAt: r.publishedAt,
        scores: r.kind === 'match' ? r.scores : null, average: r.kind === 'match' ? scoreAverage(r.scores) : null,
        fixes: r.items.filter((i) => i.title).map((i) => i.title), fixText: r.items.find((i) => i.title)?.fix ?? '',
        strengths: r.strengths ?? '', shotRatings: r.shotRatings ?? [], stats: r.stats ?? [], items: forPlayer(r).items.filter((i) => i.title).map(({ shot, title, detail, fix, drillName, drillHow }) => ({ shot: shot ?? '', title, detail: detail ?? '', fix, drillName, drillHow })), pdfFileId: r.pdfFileId ?? null,
      })),
      external: await readJSON(externalKey(pointer.phone), []),
      lessons: (await readJSON(`lessons/${pointer.phone}`, [])).filter((l) => l.status === 'ready')
        .map(({ id, date, lang, summary, pdfFileId }) => ({ id, date, lang, summary, pdfFileId })),
    });
  }

  // ---------- admin ----------
  const denied = await requireAdmin(req);
  if (denied) return denied;

  if (pathname === '/api/admin/players') {
    const index = (await readJSON(INDEX, [])).filter((x) => x.status === 'published');
    const phones = [...new Set([...index.map((x) => x.phone), ...await readJSON('players/all', [])])];
    const players = [];
    for (const phone of phones) {
      const p = await readJSON(playerKey(phone));
      if (!p) continue;
      const reports = await playerReports(phone);
      const avgs = reports.map((r) => (r.kind === 'match' ? scoreAverage(r.scores) : null)).filter((n) => n !== null);
      const external = await readJSON(externalKey(phone), []);
      players.push({
        external: external.length, lastExternal: external.at(-1)?.date ?? null,
        token: p.token, firstName: p.firstName, lastName: p.lastName, phone: `+${phone}`,
        reports: reports.length, lastAt: [reports.at(-1)?.publishedAt, external.at(-1)?.addedAt].filter(Boolean).sort().at(-1) ?? null,
        firstAverage: avgs[0] ?? null, lastAverage: avgs.at(-1) ?? null,
      });
    }
    players.sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)));
    return json({ players });
  }
  const ref = String(context.params.ref ?? '').toUpperCase();
  const u = await findUpload(ref);
  if (!u) return json({ error: `Upload ${ref} not found.` }, 404);
  let r = await readJSON(reportKey(ref));

  if (req.method === 'GET') {
    if (!r) { r = blankReport(u); await saveReport(r); }
    if (r.shots === undefined) r = await updateJSON(reportKey(ref), (x) => { x.shots = u.shots ?? 1; return { ...x }; }, {}); // reports from before the packs
    const files = await listFolder(u.folderId).then((x) => x.files ?? []).catch(() => []);
    const external = (await readJSON(externalKey(digits(u.phone)), [])).slice(-3).reverse();
    return json({ report: r, upload: { ref: u.ref, planName: u.planName, notes: u.notes, phone: u.phone, email: u.email ?? '', dominantEye: u.dominantEye, machine: u.machine ?? '', followOf: u.followOf ?? '', shot: u.shot ?? '', model: u.model, language: u.language ? languageName(u.language) : '' }, files, external, url: reportUrl(r.token), aiAvailable: canAnalyze() });
  }

  if (!r) return json({ error: 'Open the report first.' }, 400);
  let b = {};
  try { b = await req.json(); } catch { /* publish has no body */ }

  if (req.method === 'PUT') {
    r = sanitize(r, b);
    await saveReport(r);
    return json({ ok: true, report: r });
  }

  if (req.method === 'POST' && pathname.endsWith('/voice')) { // voice lines (audio links) onto the fix clip
    const lines = (Array.isArray(b?.lines) ? b.lines : []).filter((u) => /^https:\/\//.test(u)).slice(0, maxItems(r.kind, r.shots));
    if (!lines.length) return json({ error: 'No voice lines given.' }, 400);
    await updateJSON(reportKey(ref), (x) => { x.clips = { ...(x.clips ?? {}), voiceStatus: 'running', voiceError: null }; }, {});
    await fetch(`${new URL(req.url).origin}/api/voice-run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() },
      body: JSON.stringify({ ref, lines }),
    });
    return json({ report: await readJSON(reportKey(ref)) });
  }

  if (req.method === 'POST' && pathname.endsWith('/clips')) { // 20 s video of the fixes, for Navid's voice-over
    if (r.clips?.status === 'running' && Date.now() - Date.parse(r.clips.startedAt) < 16 * 60e3) return json({ report: r }); // background runs stop after 15 min
    await updateJSON(reportKey(ref), (x) => { x.clips = { ...(x.clips ?? {}), status: 'running', error: null, startedAt: new Date().toISOString() }; }, {});
    await fetch(`${new URL(req.url).origin}/api/clips-run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() },
      body: JSON.stringify({ ref }),
    });
    return json({ report: await readJSON(reportKey(ref)) });
  }

  if (req.method === 'POST' && pathname.endsWith('/check')) { // re-check the fix moments after Navid changed times
    if (!canAnalyze()) return json({ error: NO_KEY }, 503);
    await updateJSON(reportKey(ref), (x) => { x.ai = { ...(x.ai ?? {}), status: 'running', step: 'Double-checking each moment…', startedAt: new Date().toISOString(), error: null }; }, {});
    await fetch(`${new URL(req.url).origin}/api/ai-run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() },
      body: JSON.stringify({ ref, checkOnly: true }),
    });
    return json({ report: await readJSON(reportKey(ref)) });
  }

  if (req.method === 'POST' && pathname.endsWith('/ai')) { // AI first draft from the student's video
    if (!canAnalyze()) return json({ error: NO_KEY, code: 'no-key' }, 503);
    if (r.ai?.status === 'running' && Date.now() - Date.parse(r.ai.startedAt) < 16 * 60e3) return json({ report: r });
    await updateJSON(reportKey(ref), (x) => { x.ai = { status: 'running', step: 'Starting…', progress: 0, startedAt: new Date().toISOString() }; }, {});
    await fetch(`${new URL(req.url).origin}/api/ai-run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() },
      body: JSON.stringify({ ref }),
    });
    return json({ report: await readJSON(reportKey(ref)) });
  }

  if (req.method === 'POST' && pathname.endsWith('/video')) { // the finished video, straight from the browser to the order's Drive folder
    const size = Number(b.size);
    if (!/^video\//.test(String(b.type ?? ''))) return json({ error: 'Please choose a video file.' }, 400);
    if (!(size > 0) || size > MAX_MAIL_VIDEO) return json({ error: 'The video can be 18 MB at most, so that it fits in an email.' }, 400);
    const name = `${ref} – analysis ${new Date().toISOString().slice(0, 16).replace('T', ' ')}.${b.type === 'video/quicktime' ? 'mov' : 'mp4'}`; // the AI draft skips files that start with the order number
    return json({ name, url: await startResumableUpload({ name, parent: r.folderId, mimeType: b.type, size, origin: req.headers.get('origin') || new URL(req.url).origin }) });
  }

  if (req.method === 'POST' && pathname.endsWith('/send')) { // the email again (a correction, a new video, or it failed)
    if (r.status !== 'published') return json({ error: 'Publish the report first.' }, 400);
    if (!u.email) return json({ error: 'This order has no email address.' }, 400);
    if (!(await queueMail(req, ref))) return json({ error: 'The email is already on its way.' }, 409);
    return json({ ok: true });
  }

  if (req.method === 'POST' && pathname.endsWith('/publish')) {
    if (u.inhouse) return json({ error: 'This is an in-house video. Send it from In-house video analysis.' }, 400);
    if (b && Object.keys(b).length) r = sanitize(r, b);
    if (!r.items.some((i) => i.title)) return json({ error: 'Add at least one error/fix before publishing.' }, 400);
    const first = !r.publishedAt;
    r = { ...r, status: 'published', ...(first ? { videoByMail: true } : {}), publishedAt: r.publishedAt ?? new Date().toISOString() };
    await saveReport(r);
    const player = await ensurePlayer(r, u);
    await updateJSON(INDEX, (list) => {
      const x = list.find((y) => y.ref === r.ref);
      const entry = { ref: r.ref, token: r.token, phone: digits(r.student.phone), kind: r.kind, status: 'published', publishedAt: r.publishedAt };
      if (x) Object.assign(x, entry); else list.push(entry);
    }, []);
    await updateJSON(UPLOADS, (list) => {
      const x = list.find((y) => y.ref === r.ref);
      if (x) Object.assign(x, { sharedAt: x.sharedAt ?? new Date().toISOString(), reportToken: r.token });
    }, []);
    if (first) await logActivity({ kind: 'sent', text: `Report ${r.ref} (${KINDS[r.kind].name}) published for ${r.student.firstName}.` });
    // The PDF is made in the background (headless Chromium takes a few seconds); it appears in admin when ready
    await fetch(`${new URL(req.url).origin}/api/pdf-run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() },
      body: JSON.stringify({ ref: r.ref }),
    }).catch((err) => logActivity({ kind: 'failed', text: `Report ${r.ref}: PDF not started — ${err.message}` }));
    const send = reportMessage(u, { lang: r.lang, kindName: KINDS[r.kind].name, url: reportUrl(r.token) });
    // The first time the student gets the email straight away; after a correction Navid presses "Send the email again"
    const mailed = first && Boolean(u.email) && await queueMail(req, r.ref);
    return json({ ok: true, report: r, pdfPending: true, url: reportUrl(r.token), whatsapp: send.whatsapp, email: send.email, mailed, profile: u.email && !player ? 'check' : 'linked' });
  }

  return json({ error: 'Not found' }, 404);
};

export const config = {
  path: ['/api/admin/reports/:ref', '/api/admin/reports/:ref/publish', '/api/admin/reports/:ref/send', '/api/admin/reports/:ref/video', '/api/admin/reports/:ref/ai', '/api/admin/reports/:ref/check', '/api/admin/reports/:ref/clips', '/api/admin/reports/:ref/voice', '/api/report/:token', '/api/player/:token', '/api/admin/players'],
};
