// Pro library API (admin). GET → players, clips, technique profiles, videos, jobs, status.
// POST { action } →
//   add-video { url, player }   check it can be embedded, then index + verify + profile it
//   verify { player, refine? }  check unchecked shots (refine: also re-time already-checked ones)
//   profile { player }          (re)write the technique profile
//   mark { id, ok }             Navid's own yes/no on a clip (no = hidden everywhere)
//   trim { source, duration }   set a video's real length and remove moments after its end
//   block-source { source }     a video that can't be trusted: hide all its clips
//   repair                      make duplicate clip ids unique + reset clips with a mixed-up check (no AI)
//   run                         restart the job runner
import { requireAdmin, json } from '../lib/auth.mjs';
import { readJSON, updateJSON } from '../lib/store.mjs';
import { PROS, JOBS, STATUS, VIDEOS, PLAYERS, profileKey, playerByName, youtubeId, embedInfo, addJobs, kick, sec, repairClips } from '../lib/pros.mjs';

export default async (req) => {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const origin = new URL(req.url).origin;

  if (req.method === 'GET') {
    const [clips, jobs, status, videos, ...profiles] = await Promise.all([
      readJSON(PROS, []), readJSON(JOBS, []), readJSON(STATUS, {}), readJSON(VIDEOS, {}),
      ...PLAYERS.map((p) => readJSON(profileKey(p.id), null)),
    ]);
    return json({ players: PLAYERS, clips, jobs, status, videos, profiles: Object.fromEntries(PLAYERS.map((p, i) => [p.id, profiles[i]])) });
  }

  const body = await req.json().catch(() => ({}));
  const player = playerByName(body.player)?.name ?? (typeof body.player === 'string' ? body.player.trim().slice(0, 40) : '');

  if (body.action === 'add-video') {
    const source = youtubeId(body.url);
    if (!source) return json({ error: 'That doesn’t look like a YouTube link.' }, 400);
    if (!player) return json({ error: 'Pick the player first.' }, 400);
    const info = await embedInfo(source);
    await updateJSON(VIDEOS, (all) => { all[source] = { ...all[source], ...info }; }, {});
    if (info.embeddable === false) return json({ error: info.missing ? 'YouTube can’t find that video.' : 'The owner of this video doesn’t allow it to be played on other sites, so it can’t go in the library. Try another video.' }, 400);
    await addJobs([{ type: 'index', player, source }, { type: 'verify', player }, { type: 'profile', player }]);
    await kick(origin);
    return json({ ok: true, title: info.title });
  }
  if (body.action === 'verify' && player) { await addJobs([{ type: 'verify', player, refine: Boolean(body.refine) }, { type: 'profile', player }], Boolean(body.first)); await kick(origin); return json({ ok: true }); }
  if (body.action === 'profile' && player) { await addJobs([{ type: 'profile', player }], true); await kick(origin); return json({ ok: true }); }
  if (body.action === 'run') { await kick(origin); return json({ ok: true }); }
  if (body.action === 'clear-jobs') { await updateJSON(JOBS, (q) => { q.length = 0; }, []); await updateJSON(STATUS, (x) => { x.runner = null; x.step = null; x.error = null; }, {}); return json({ ok: true }); }
  if (body.action === 'trim' && body.source && Number(body.duration) > 0) { // real length known: drop moments past the end
    const source = String(body.source), dur = Number(body.duration);
    await updateJSON(VIDEOS, (all) => { all[source] = { ...all[source], duration: dur }; }, {});
    const n = await updateJSON(PROS, (list) => { const before = list.length; for (let i = list.length - 1; i >= 0; i--) if (list[i].source === source && sec(list[i].time) > dur) list.splice(i, 1); return before - list.length; }, []);
    return json({ ok: true, removed: n });
  }
  if (body.action === 'block-source' && body.source) { // a video whose shots can't be trusted: hide all its clips
    const source = String(body.source);
    await updateJSON(VIDEOS, (all) => { all[source] = { ...all[source], blocked: true }; }, {});
    const n = await updateJSON(PROS, (list) => { let k = 0; for (const c of list) if (c.source === source && c.navid !== 'ok') { c.verified = false; c.blocked = true; k += 1; } return k; }, []);
    return json({ ok: true, hidden: n });
  }
  if (body.action === 'repair') {
    const before = await readJSON(PROS, []);
    await updateJSON('pros/clips-before-repair', (x) => { x.clips ??= before; x.at ??= new Date().toISOString(); }, {}); // first copy is kept
    const out = await updateJSON(PROS, (list) => repairClips(list), [], 12);
    for (const p of PLAYERS) { // the best clips named in a technique profile follow their new id
      const ids = new Map(out.renamed.filter((r) => r.player === p.name).map((r) => [r.from, r.to]));
      if (!ids.size || !(await readJSON(profileKey(p.id), null))) continue;
      await updateJSON(profileKey(p.id), (x) => { for (const s of x.shots ?? []) s.best = (s.best ?? []).map((id) => ids.get(id) ?? id); }, {});
    }
    return json({ ok: true, ...out });
  }
  if (body.action === 'mark' && body.id) {
    const ok = Boolean(body.ok);
    const found = await updateJSON(PROS, (list) => {
      const c = list.find((x) => x.id === body.id);
      if (!c) return false;
      c.navid = ok ? 'ok' : 'wrong';
      c.verified = ok;
      return true;
    }, []);
    return found ? json({ ok: true }) : json({ error: 'Clip not found.' }, 404);
  }
  return json({ error: 'Unknown action.' }, 400);
};

export const config = { path: '/api/admin/pros' };
