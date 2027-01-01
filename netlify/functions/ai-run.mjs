// Background (up to 15 min): AI first draft of a report from the student's video — { ref }.
// Started from the report builder; progress is kept in report.ai so the builder can show it.
import { startInhouseRun } from '../lib/inhouse-start.mjs';
import { getStore } from '@netlify/blobs';
import { isAdmin } from '../lib/auth.mjs';
import { logActivity, readJSON, updateJSON } from '../lib/store.mjs';
import { listFolder } from '../lib/google.mjs';
import { externalKey } from '../lib/players.mjs';
import { allRejected, analyzeVideo, draftToReport, markFrames, PART, SHORT_PART, shotPhases, verifyMoment } from '../lib/video-ai.mjs';
import { analyserGuide } from '../lib/learn.mjs';
import { cutMoments, cutParts, cutShot, grabFrames } from '../lib/clips.mjs';
import { markedFrameHtml, renderJpegs } from '../lib/pdf-render.mjs';
import { drive } from '../lib/google.mjs';
import { AREAS, itemVideo, KINDS, maxItems, toSeconds } from '../../shared/report.js';

const BEFORE = 4; // seconds of context before the claimed moment

// A pack (2 or 3 shots) has one video per shot. Each video gets its own run of this function (so the
// 15 minutes count per video) and fills its own 3 boxes: video 1 → boxes 1-3, video 2 → 4-6, …
const PER_VIDEO = KINDS.quick.items;
const inRange = (k, range) => !range || (k >= range[0] && k < range[1]);
const timed = (r, range) => (r.items ?? []).map((it, k) => ({ it, k, t: toSeconds(it.time), video: itemVideo(r, it) }))
  .filter((x) => x.it.title && x.t !== null && x.video && inRange(x.k, range));
const playerIn = (r, video) => r.ai?.pack?.find((p) => p.id === video)?.player || r.ai?.player;
const others = (list, range) => (range ? (list ?? []).filter((x) => !inRange(x.index, range)) : []);

// Watch only the seconds around each fix and record whether they really show it.
async function checkMoments(key, setAi, range) {
  const r = await readJSON(key);
  const items = timed(r, range);
  if (!items.length) return [];
  const keep = others(r.ai?.checks, range);
  await setAi({ step: 'Double-checking each moment…', checks: keep.length ? keep : null });
  const checks = [];
  for (const video of new Set(items.map((x) => x.video))) {
    const mine = items.filter((x) => x.video === video);
    const clips = await cutMoments(video, mine.map((x) => ({ start: x.t - BEFORE, length: BEFORE + 4 })));
    for (const [n, x] of mine.entries()) {
      try {
        const v = await verifyMoment(clips[n], x.it, playerIn(r, video), Math.min(BEFORE, x.t));
        checks.push({ index: x.k, time: x.it.time, title: x.it.title, ok: Boolean(v.matches), seen: v.what_happens ?? '' });
      } catch (err) { checks.push({ index: x.k, time: x.it.time, title: x.it.title, ok: null, seen: `Couldn’t check: ${err.message}` }); }
    }
  }
  await setAi({ checks: [...keep, ...checks].sort((a, b) => a.index - b.index), checkedAt: new Date().toISOString() });
  return checks;
}

// Shot breakdown: for each fix, the 3 phases of that shot (preparation → contact → ending) as frames
// with the important body parts marked. Pictures in Blobs (compare-clips store), served by
// /api/admin/compare/frame; the list in report.ai.breakdown.
const mmss = (sec) => `${Math.floor(sec / 60)}:${(sec % 60).toFixed(1).padStart(4, '0')}`;
async function breakdown(key, setAi, range) {
  const r = await readJSON(key);
  const items = timed(r, range).slice(0, maxItems(r.kind, r.shots));
  if (!items.length) throw new Error('No fixes with a time yet.');
  const store = getStore({ name: 'compare-clips', consistency: 'strong' });
  const shots = [];
  const cards = [];
  for (const [n, x] of items.entries()) {
    await setAi({ breakdownStep: `Shot ${n + 1} of ${items.length}: finding preparation, contact and ending…` });
    const before = Math.min(2.5, x.t);
    const start = x.t - before;
    const clip = await cutShot(x.video, start, 4.5);
    const phases = await shotPhases(clip, x.it, playerIn(r, x.video), before);
    let prev = -1;
    for (const p of phases) { if (!Number.isFinite(p.t) || p.t <= prev) p.t = Math.min(4.4, prev + 0.4); p.t = Math.max(0, Math.min(4.4, p.t)); prev = p.t; }
    const at = phases.map((p) => start + p.t);
    await setAi({ breakdownStep: `Shot ${n + 1} of ${items.length}: marking the body on each frame…` });
    const frames = await grabFrames(x.video, at);
    const marked = await markFrames(frames, x.it, phases, playerIn(r, x.video));
    const shot = { index: x.k, time: x.it.time, title: x.it.title, phases: phases.map((p, i) => ({ id: p.id, name: p.name, time: mmss(at[i]), what: p.what, ...marked[i], img: `breakdown/${r.ref}/${x.k}-${p.id}` })) };
    shots.push(shot);
    shot.phases.forEach((ph, i) => cards.push({ ph, html: markedFrameHtml(frames[i], { phase: `${x.k + 1} · ${ph.name}`, time: ph.time, caption: ph.caption, marks: ph.marks }) }));
  }
  await setAi({ breakdownStep: 'Drawing the marks…' });
  const jpgs = await renderJpegs(cards.map((c) => c.html));
  for (const [i, c] of cards.entries()) await store.set(`${c.ph.img}.jpg`, jpgs[i]);
  await setAi({ breakdown: [...others(r.ai?.breakdown, range), ...shots].sort((a, b) => a.index - b.index), breakdownAt: new Date().toISOString() });
}

// The customer's own videos, in the order they were uploaded (not our fix clips or a voice-over)
async function packVideos(r, ref) {
  const { files = [] } = await listFolder(r.folderId);
  const videos = files.filter((f) => /^video\//.test(f.mimeType) && !f.name.startsWith(`${ref} – `) && f.id !== r.mediaFileId);
  const sent = new Set(((await readJSON('uploads/list', [])).find((u) => u.ref === ref)?.files ?? []).map((f) => f.name));
  const own = videos.filter((f) => sent.has(f.name));
  return (own.length ? own : videos).sort((a, b) => String(a.createdTime).localeCompare(String(b.createdTime))).slice(0, r.shots);
}

// One text for the whole report from the drafts of its videos
const joined = (pack, k) => pack.map((p) => p.text?.[k]).filter(Boolean).join('\n\n');
const EMPTY = { shot: '', time: '', title: '', detail: '', fix: '', drillName: '', drillHow: '' };
function packTexts(pack) {
  const heads = pack.map((p) => p.text?.headline).filter(Boolean);
  const all = heads.join(' · ');
  return { headline: all.length <= 140 ? all : heads[0] ?? '', summary: joined(pack, 'summary'), strengths: joined(pack, 'strengths'), closing: pack.map((p) => p.text?.closing).filter(Boolean).at(-1) ?? '' };
}

const digits = (p) => String(p ?? '').replace(/\D/g, '');

// The AI watches one video and writes its draft (nothing is saved here but the progress)
async function watchVideo(r, ref, videoId, setAi) {
  const ms = Number((await drive(`files/${videoId}?fields=videoMediaMetadata`)).videoMediaMetadata?.durationMillis) || 0;
  const short = ms > 0 && ms < 4 * 60e3; // a short clip (training): cut and looked at in more detail
  const partSec = short ? SHORT_PART : PART;
  const total = ms ? Math.ceil(ms / 1000 / partSec) : '?';
  await setAi({ status: 'running', step: `Cutting the video into ${ms ? `${total} ` : ''}parts and watching each one…`, progress: 0, error: null });
  // Context: earlier published reports of this player + GlassWall
  const phone = digits(r.student.phone);
  const index = (await readJSON('reports/index', [])).filter((x) => x.status === 'published' && x.phone === phone && x.ref !== ref).slice(-3);
  const history = [];
  for (const x of index) {
    const e = await readJSON(`reports/by-ref/${x.ref}`);
    if (e) history.push({ date: e.publishedAt?.slice(0, 10), kind: e.kind, fixes: e.items.map((i) => i.title), scores: Object.fromEntries(AREAS.filter((a) => e.scores?.[a.id]?.score).map((a) => [a.id, e.scores[a.id].score])) });
  }
  const glasswall = (await readJSON(externalKey(phone), [])).slice(-2).map((g) => ({ date: g.date, focus: g.focus.map((f) => f.title), stats: g.metrics.map((m) => `${m.name}: ${m.value}${m.unit === '%' ? '%' : ` ${m.unit}`}`) }));

  // Safety: a video whose internal clock is broken comes out much longer than it really is (the AI
  // would then get repeated frames and wrong times) — stop before spending AI credits on it.
  const cut = (onPart) => cutParts(videoId, partSec, async (k, buf) => {
    if (ms && k * partSec > ms / 1000 + 30) throw new Error(`The video’s timing looks broken (part ${k + 1} starts after the real end at ${Math.round(ms / 60000)} min), so the AI’s times would be wrong. Your report wasn’t changed — tell Claude which video this is.`);
    return onPart(k, buf);
  }, { short });
  // Navid's approved material: merged points strongest first, his notes, approved level goals, his principles
  const { guide, guideNotes, goals, method } = await analyserGuide();
  return analyzeVideo(cut, r, { history, glasswall, guide, guideNotes, goals, method, partSec },
    (done) => setAi({ step: done === total ? 'Writing the draft from the moments…' : `Watched part ${done} of ${total}…` }));
}

// One video of a pack: its draft goes into its own 3 boxes. A video that fails leaves its boxes as they were.
async function packPart(r, ref, key, part, setAi, over) {
  const now = () => new Date().toISOString();
  if (part === 0) {
    const videos = await packVideos(r, ref);
    if (!videos.length) throw new Error('No video in the student’s folder yet.');
    await updateJSON(key, (x) => {
      x.ai = { ...(x.ai ?? {}), status: 'running', error: null, moments: [], parts: [], checks: null,
        pack: videos.map((f) => ({ id: f.id, name: f.name, status: 'waiting' })),
        packBefore: { headline: x.headline, summary: x.summary, strengths: x.strengths, closing: x.closing } };
    }, {});
  }
  const { pack, packBefore } = (await readJSON(key)).ai;
  const video = pack[part];
  const range = [part * PER_VIDEO, (part + 1) * PER_VIDEO];
  const say = (ai) => setAi(ai.step ? { ...ai, step: `Video ${part + 1} of ${pack.length}: ${ai.step}` } : ai);
  const mark = (x, data) => {
    Object.assign(x.ai.pack[part], data);
    const done = x.ai.pack.filter((p) => p.status === 'ready');
    Object.assign(x, done.length ? packTexts(done) : packBefore);
    x.movementIssues = done.flatMap((p) => p.moves ?? []).slice(0, 3);
  };
  await updateJSON(key, (x) => { x.ai.pack[part].status = 'running'; x.ai.startedAt = now(); }, {});
  try {
    const { draft, model, moments, setting, parts } = await watchVideo(r, ref, video.id, say);
    if (over()) return;
    let before; // these 3 boxes as they were, put back if the double-check rejects every fix
    await updateJSON(key, (x) => {
      const d = draftToReport(x, draft);
      const items = Array.from({ length: Math.max(range[1], x.items?.length ?? 0) }, (_, k) => x.items?.[k] ?? { ...EMPTY });
      before = items.slice(...range);
      for (let i = 0; i < PER_VIDEO; i++) items[range[0] + i] = { ...EMPTY, ...d.items[i], videoFileId: video.id };
      Object.assign(x, { items, videoFileId: pack[0].id, updatedAt: now() });
      x.ai.moments = [...x.ai.moments, ...moments.map((m) => ({ ...m, id: `${part + 1}-${m.id}`, video: video.id, n: part + 1 }))];
      x.ai.parts = [...x.ai.parts, ...parts.map((p) => ({ ...p, n: part + 1 }))];
      Object.assign(x.ai, { model });
      mark(x, { status: 'ready', setting, player: draft.player_identified, notes: draft.confidence_notes, moves: d.movementIssues,
        text: { headline: d.headline, summary: d.summary, strengths: d.strengths, closing: d.closing } });
    }, {});
    let checks = [];
    try { checks = await checkMoments(key, say, range); } catch (err) { await updateJSON(key, (x) => { x.ai.pack[part].notes = `${x.ai.pack[part].notes ?? ''} Moments not checked: ${err.message}`.trim(); }, {}); }
    if (over()) return;
    if (setting !== 'training' && allRejected(checks)) {
      await updateJSON(key, (x) => { x.items.splice(range[0], PER_VIDEO, ...before); x.ai.checks = others(x.ai.checks, range); }, {});
      throw new Error('The double-check found none of the fixes in the video, so this part of the draft was thrown away.');
    }
    if (setting === 'training') {
      await say({ step: 'Breaking down each shot (preparation → contact → ending)…', breakdownStatus: 'running' });
      try { await breakdown(key, setAi, range); await setAi({ breakdownStatus: 'ready', breakdownStep: null }); } catch (err) { await setAi({ breakdownStatus: 'failed', breakdownStep: null, breakdownError: err.message.slice(0, 300) }); }
    }
  } catch (err) {
    if (over()) return;
    console.error(`AI draft for ${ref}, video ${part + 1} failed: ${err.message}`);
    await updateJSON(key, (x) => mark(x, { status: 'failed', error: err.message.replace(/ ?Your report wasn’t changed\.?/g, '') }), {});
  }
}

// After each video: start the next one, or finish the draft
async function packNext(req, ref, key, part, setAi) {
  const { pack } = (await readJSON(key)).ai;
  if (part + 1 < pack.length) {
    await setAi({ status: 'running', startedAt: new Date().toISOString(), step: `Video ${part + 2} of ${pack.length}: starting…` });
    const res = await fetch(`${new URL(req.url).origin}/api/ai-run`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() },
      body: JSON.stringify({ ref, part: part + 1 }),
    });
    if (!res.ok) throw new Error(`Video ${part + 2} could not be started (${res.status}). The boxes of the videos before it are filled in.`);
    return;
  }
  const bad = pack.map((p, i) => (p.status === 'ready' ? '' : `Video ${i + 1}: ${p.error ?? 'not watched.'}`)).filter(Boolean);
  if (bad.length === pack.length) return setAi({ status: 'failed', step: null, error: `${bad.join(' ')} Your report wasn’t changed.` });
  await setAi({ status: 'ready', step: null, at: new Date().toISOString(), setting: pack.some((p) => p.setting === 'training') ? 'training' : 'match' });
  await logActivity({ kind: 'sent', text: `AI draft ready for ${ref} (${pack.length - bad.length} of ${pack.length} videos) — check it in the report builder.` });
}

export default async (req) => {
  if (!isAdmin(req)) return new Response('Forbidden', { status: 403 });
  const { ref, checkOnly, breakdownOnly, part = 0 } = await req.json();
  const key = `reports/by-ref/${ref}`;
  let lastStep = 'starting';
  const setAi = (ai) => { if (ai.step) lastStep = ai.step; return updateJSON(key, (x) => { x.ai = { ...(x.ai ?? {}), ...ai }; }, {}); };
  // Netlify stops a background function after 15 min without a word, which left the builder saying
  // "running" for ever: save a clear message just before that.
  let inPack = false, late = false;
  const watchdog = setTimeout(() => {
    if (inPack) { // this video took too long: go on with the next one
      late = true;
      updateJSON(key, (x) => Object.assign(x.ai.pack[part], x.ai.pack[part].status === 'ready' ? { notes: `${x.ai.pack[part].notes ?? ''} Out of time: not every moment was double-checked.`.trim() } : { status: 'failed', error: 'The AI took too long.' }), {})
        .then(() => packNext(req, ref, key, part, setAi)).catch((err) => setAi({ status: 'failed', error: err.message }).catch(() => {}));
      return;
    }
    console.error(`AI draft for ${ref}: out of time (${lastStep})`);
    setAi({ status: 'failed', error: `The AI took too long (stopped while: ${lastStep}). ${lastStep.startsWith('Double') ? 'The new draft is in, but its moments weren’t all double-checked' : 'Your report wasn’t changed'} — try again later; if it happens again, tell Claude.` }).catch(() => {});
  }, 14 * 60e3);
  try {
    if (breakdownOnly) { // Navid asked for the shot breakdown of the current fixes
      await setAi({ breakdownStatus: 'running', breakdownStep: 'Starting…', breakdownError: null });
      try { await breakdown(key, setAi); await setAi({ breakdownStatus: 'ready', breakdownStep: null }); } catch (err) {
        console.error(`breakdown ${ref}: ${err.message}`);
        await setAi({ breakdownStatus: 'failed', breakdownStep: null, breakdownError: err.message.slice(0, 300) });
      }
      return new Response('done');
    }
    if (checkOnly) { // Navid changed times: only re-check the moments
      await checkMoments(key, setAi);
      await setAi({ status: 'ready', step: null });
      return new Response('done');
    }
    const r = await readJSON(key);
    if (!r) return new Response('Not found', { status: 404 });

    if (r.kind === 'quick' && r.shots > 1) {
      inPack = true;
      await packPart(r, ref, key, part, setAi, () => late);
      if (!late) { clearTimeout(watchdog); await packNext(req, ref, key, part, setAi); }
      return new Response('done');
    }

    // The student's video: the one chosen in the builder, else the biggest video in the folder
    let videoId = r.videoFileId;
    if (!videoId) {
      const { files = [] } = await listFolder(r.folderId);
      videoId = files.filter((f) => /^video\//.test(f.mimeType) && !f.name.startsWith(`${ref} – `)).sort((a, b) => Number(b.size) - Number(a.size))[0]?.id;
    }
    if (!videoId) throw new Error('No video in the student’s folder yet.');

    const { draft, model, moments, setting, parts, duration } = await watchVideo(r, ref, videoId, setAi);
    let before; // the report as it was, put back if the double-check rejects every fix
    await updateJSON(key, (x) => {
      const filled = draftToReport(x, draft);
      before = Object.fromEntries(Object.keys(filled).filter((k) => k !== 'ai').map((k) => [k, x[k]]));
      Object.assign(x, filled, {
        videoFileId: x.videoFileId || videoId,
        ai: { status: 'ready', at: new Date().toISOString(), model, setting, player: draft.player_identified, notes: draft.confidence_notes, moments, parts, duration, checked: false },
        updatedAt: new Date().toISOString(),
      });
    }, {});
    await setAi({ status: 'running', step: 'Double-checking each moment…' });
    try { await checkMoments(key, setAi); } catch (err) { await setAi({ checks: [{ ok: null, seen: `Moments not checked: ${err.message}` }] }); }
    if (setting !== 'training' && allRejected((await readJSON(key)).ai?.checks)) {
      await updateJSON(key, (x) => { for (const [k, v] of Object.entries(before)) { if (v === undefined) delete x[k]; else x[k] = v; } }, {});
      throw Object.assign(new Error('The double-check watched every fix again and none of them matched the video, so this draft was thrown away. Your report wasn’t changed — check that the video shows a real match, or ask for another one.'), { moments, partLog: parts, setting });
    }
    if (setting === 'training' && !r.inhouse) { // technique clips: break each fix's shot down into its phases
      await setAi({ status: 'running', step: 'Breaking down each shot (preparation → contact → ending)…', breakdownStatus: 'running' });
      try { await breakdown(key, setAi); await setAi({ breakdownStatus: 'ready', breakdownStep: null }); } catch (err) { await setAi({ breakdownStatus: 'failed', breakdownStep: null, breakdownError: err.message.slice(0, 300) }); }
    }
    await setAi({ status: 'ready', step: null });
    if (r.inhouse) { // in-house: Claude now does what Navid wrote and makes the video
      await startInhouseRun(ref).catch((err) => console.error(`in-house ${ref}: ${err.message}`)); // if it gets lost, the open page starts it again (inhouse.mjs)
      return new Response('done');
    }
    await logActivity({ kind: 'sent', text: `AI draft ready for ${ref} (${model}) — check it in the report builder.` });
  } catch (err) {
    console.error(`AI draft for ${ref} failed: ${err.message}`);
    await setAi({ status: 'failed', error: err.message, ...(err.moments ? { moments: err.moments, parts: err.partLog, setting: err.setting } : {}) });
  } finally {
    clearTimeout(watchdog);
  }
  return new Response('done');
};

export const config = { path: '/api/ai-run', background: true };
