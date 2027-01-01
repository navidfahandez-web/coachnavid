// Pro reference library: a folder per top player → his shots → checked clips (YouTube embeds only,
// never downloaded) + a technique profile per shot, written by Claude from the checked clips (text only)
// as a job for /api/pros-run (background). The clips were found and checked by a video AI we no longer
// use; Claude can't watch YouTube, so no new ones are added. Navid can still mark a clip right or wrong.
// Clips live in pros/clips (shared with the compare page — only ever ADD fields there).
import { readJSON, updateJSON } from './store.mjs';
import { ask } from './claude.mjs';
import { SHOTS } from '../../shared/report.js';
import { SITE_URL } from './google.mjs';

export const PROS = 'pros/clips';
export const JOBS = 'pros/jobs'; // [{ type: 'profile', player }]
export const STATUS = 'pros/status'; // { step, at, error, log: [] }
export const VIDEOS = 'pros/videos'; // { [youtubeId]: { title, author, embeddable, duration, players: [], indexed } }
export const profileKey = (id) => `pros/profile/${id}`;

// `name` = the player value used in pros/clips (same spelling as learn.mjs PRO_PLAYERS)
export const PLAYERS = [
  { id: 'galan', name: 'Galán', full: 'Alejandro Galán', tour: 'men' },
  { id: 'tapia', name: 'Tapia', full: 'Agustín Tapia', tour: 'men' },
  { id: 'coello', name: 'Coello', full: 'Arturo Coello', tour: 'men' },
  { id: 'chingotto', name: 'Chingotto', full: 'Federico Chingotto', tour: 'men' },
  { id: 'lebron', name: 'Lebrón', full: 'Juan Lebrón', tour: 'men' },
  { id: 'augsburger', name: 'Augsburger', full: 'Leo Augsburger', tour: 'men' },
  { id: 'triay', name: 'Triay', full: 'Gemma Triay', tour: 'women' },
  { id: 'brea', name: 'Brea', full: 'Delfina Brea', tour: 'women' },
  { id: 'sanchez', name: 'Sánchez', full: 'Ariana Sánchez', tour: 'women' },
  { id: 'josemaria', name: 'Josemaría', full: 'Paula Josemaría', tour: 'women' },
  { id: 'gonzalez', name: 'González', full: 'Bea González', tour: 'women' },
];
export const playerByName = (name) => PLAYERS.find((p) => p.name === name || p.id === name || p.full === name);

// Two players can be found at the same second of one video, so the player is part of the clip id
export const clipId = (source, player, t) => `${source}-${playerByName(player)?.id ?? player.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.round(t * 10)}`;
export const sameClip = (a, b) => a.id === b.id && a.player === b.player;
export const isCreditError = (err) => err.status === 402 || err.status === 429 || /credit|quota|billing|exhausted/i.test(err.message);

// One-time clean-up of the clips saved before ids had the player in them (no AI). Changes `list` in place:
// a second clip with the same id gets a new one, and a clip that got its twin's answers (the looping check
// left it with dozens of tries) goes back to unchecked. Navid's own marks are never touched.
export function repairClips(list) {
  const seen = new Set(), renamed = [], reset = [];
  for (const c of list) {
    if ((c.verifyTries ?? 0) > 2 && !c.navid) {
      const t = Number(c.id.match(/-(\d+)$/)?.[1]) / 10; // the time it was found at
      if (c.shotListed !== undefined) { c.shot = c.shotListed; c.phases = c.phasesListed ?? {}; }
      if (c.timed && Number.isFinite(t)) { c.time = fmt(t); c.end = fmt(t + 1.2); }
      for (const k of ['verified', 'checkedAt', 'blind', 'details', 'timed', 'recheck', 'verifyError', 'verifyTries', 'shotListed', 'phasesListed']) delete c[k];
      reset.push(c.id);
    }
    if (seen.has(c.id)) {
      const from = c.id;
      const base = clipId(c.source, c.player, Number(from.match(/-(\d+)$/)?.[1] ?? 0) / 10);
      c.id = base;
      for (let n = 2; seen.has(c.id) || list.some((x) => x !== c && x.id === c.id); n++) c.id = `${base}-${n}`;
      renamed.push({ player: c.player, from, to: c.id });
    }
    seen.add(c.id);
  }
  return { renamed, reset };
}

const S = (d) => ({ type: 'STRING', description: d });
export const sec = (t) => String(t ?? '').split(':').map(Number).reduce((a, b) => a * 60 + b, 0);
export const fmt = (s) => { const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };
const shotName = (id) => SHOTS.find((s) => s.id === id)?.en ?? id;

const PHASE_OBJ = { type: 'OBJECT', required: ['typical', 'special'], properties: { typical: S('what he/she always does in this phase (1-2 short sentences)'), special: S('what is special / different from most players, or "" if nothing') } };

// PROFILE: the player's technique per shot, from his verified clips only
export async function buildProfile(p) {
  const clips = (await readJSON(PROS, [])).filter((c) => c.player === p.name && c.verified === true);
  if (!clips.length) return null;
  const byShot = {};
  for (const c of clips) (byShot[c.shot] ??= []).push(c);
  const input = Object.entries(byShot).map(([shot, list]) => `## ${shot} — ${shotName(shot)} (${list.length} clips)\n${list.map((c) => `- id ${c.id} · quality ${c.quality ?? '?'} · view ${c.view ?? '?'}${c.navid === 'ok' ? ' · approved by coach' : c.recheck === 'unsure' ? ' · second check unsure (weigh less)' : ''}\n  ${Object.entries(c.phases ?? {}).map(([k, v]) => `${k}: ${v}`).join(' | ')}\n  details: ${(c.details ?? []).join('; ')}`).join('\n')}`).join('\n\n');
  const { json, model } = await ask({
    contents: [{ role: 'user', parts: [{ text: `You are helping padel coach Navid build a pro reference library for his students. Below are checked clips of ${p.full} (each one swing, described phase by phase by a video AI).
Write ${p.full}'s technique profile per shot: what is TYPICAL in each of the 5 phases (what repeats across his clips) and what is SPECIAL about him compared with most players, his signature details, and what an amateur student can copy. Base everything on these clips only; where clips disagree, go with the majority; if a shot has only 1-2 clips say so in "confidence". Pick the best 1-3 clip ids per shot to show students (clear, typical, high quality). Simple English, short sentences.

${input}` }] }],
    generationConfig: {
      
      responseSchema: { type: 'OBJECT', required: ['style', 'shots'], properties: {
        style: S(`${p.full}'s game and technique in 3-4 sentences`),
        shots: { type: 'ARRAY', items: { type: 'OBJECT', required: ['shot', 'summary', 'phases', 'signature', 'copy', 'best', 'confidence'], properties: {
          shot: { type: 'STRING', enum: Object.keys(byShot) },
          summary: S('2 sentences: how he/she plays this shot'),
          phases: { type: 'OBJECT', required: ['preparation', 'load', 'drop', 'contact', 'finish'], properties: { preparation: PHASE_OBJ, load: PHASE_OBJ, drop: PHASE_OBJ, contact: PHASE_OBJ, finish: PHASE_OBJ } },
          signature: { type: 'ARRAY', items: { type: 'STRING' }, description: '1-4 signature details' },
          copy: S('what an amateur student can copy from this, 1-2 sentences'),
          best: { type: 'ARRAY', items: { type: 'STRING' }, description: 'best 1-3 clip ids' },
          confidence: { type: 'STRING', enum: ['low', 'medium', 'high'] },
        } } },
      } },
    },
  }, { timeoutMs: 300000 });
  const ids = new Set(clips.map((c) => c.id));
  for (const s of json.shots ?? []) { s.best = (s.best ?? []).filter((id) => ids.has(id)); s.clips = byShot[s.shot]?.length ?? 0; }
  return { player: p.name, style: json.style, shots: json.shots ?? [], clips: clips.length, model, at: new Date().toISOString() };
}

export const setStatus = ({ log, ...s }) => updateJSON(STATUS, (x) => {
  Object.assign(x, s, { at: new Date().toISOString() });
  if (log) x.log = [...(x.log ?? []).slice(-30), `${new Date().toISOString().slice(5, 16).replace('T', ' ')} ${log}`];
}, {});

export const addJobs = (jobs, front = false) => updateJSON(JOBS, (q) => {
  for (const j of front ? jobs.slice().reverse() : jobs) {
    const same = q.find((x) => x.type === j.type && x.player === j.player && (x.source ?? null) === (j.source ?? null));
    if (!same) { if (front) q.unshift(j); else q.push(j); continue; }
    // already listed: keep its progress, move it to the end (so verify/profile run after new videos)
    q.splice(q.indexOf(same), 1);
    const merged = { ...same, ...j, refine: Boolean(same.refine || j.refine) };
    delete merged.max; delete merged.checked; // asked again: count from zero
    if (front) q.unshift(merged); else q.push(merged);
  }
}, []);

// Start the background runner (it chains itself until the job list is empty)
export const kick = (origin = process.env.URL || SITE_URL) => fetch(`${origin}/api/pros-run`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() }, body: '{}',
}).catch(() => {});
