// Background runner for the pro library jobs (pros/jobs): write a player's technique profile. One runner
// at a time; after ~12 minutes it starts a fresh copy of itself and stops.
import { isAdmin } from '../lib/auth.mjs';
import { readJSON, updateJSON } from '../lib/store.mjs';
import { JOBS, STATUS, profileKey, playerByName, buildProfile, setStatus, kick, isCreditError } from '../lib/pros.mjs';

const BUDGET = 12 * 60e3;
const sameJob = (a, b) => a.type === b.type && a.player === b.player && (a.source ?? null) === (b.source ?? null);
const saveJob = (job) => updateJSON(JOBS, (q) => { const x = q.find((y) => sameJob(y, job)); if (x) Object.assign(x, job); }, []);
const dropJob = (job) => updateJSON(JOBS, (q) => { const i = q.findIndex((y) => sameJob(y, job)); if (i >= 0) q.splice(i, 1); }, []);

async function profileJob(job) {
  const p = playerByName(job.player) ?? { name: job.player, full: job.player, id: job.player.toLowerCase() };
  await setStatus({ step: `${p.full}: writing the technique profile…` });
  const prof = await buildProfile(p);
  if (!prof) { await setStatus({ log: `${p.full}: no checked clips yet — no profile` }); return true; }
  await updateJSON(profileKey(p.id), (x) => { for (const k of Object.keys(x)) delete x[k]; Object.assign(x, prof); }, {});
  await setStatus({ log: `${p.full}: technique profile written (${prof.shots.length} shots, ${prof.clips} clips)` });
  return true;
}

export default async (req) => {
  if (!isAdmin(req)) return new Response('Forbidden', { status: 403 });
  const t0 = Date.now();
  const left = () => BUDGET - (Date.now() - t0);
  const me = `${t0}-${Math.random().toString(36).slice(2, 6)}`;
  const got = await updateJSON(STATUS, (x) => {
    if (x.runner && x.runner !== me && Date.now() - Date.parse(x.beat ?? 0) < 3 * 60e3) return false;
    Object.assign(x, { runner: me, beat: new Date().toISOString(), error: null });
    return true;
  }, {});
  if (!got) return new Response('already running');
  const beat = setInterval(() => updateJSON(STATUS, (x) => { if (x.runner === me) x.beat = new Date().toISOString(); }, {}).catch(() => {}), 60e3);
  let more = false;
  try {
    for (;;) {
      const job = (await readJSON(JOBS, [])).find((j) => j.type === 'profile'); // old video jobs stay untouched
      if (!job) break;
      if (left() < 2 * 60e3) { more = true; break; }
      try {
        await profileJob(job);
      } catch (err) {
        console.error(`pros-run ${job.type} ${job.player}: ${err.message}`);
        if (isCreditError(err)) { // stop everything and keep the job: it goes on when Navid presses Run
          await setStatus({ log: `${job.player} ${job.type}: stopped, no AI credit`, error: err.message.slice(0, 200) });
          break;
        }
        job.tries = (job.tries ?? 0) + 1;
        await setStatus({ log: `${job.player} ${job.type} failed: ${err.message.slice(0, 160)}${job.tries >= 2 ? ' — skipped' : ' — will retry'}` });
        if (job.tries >= 2) await dropJob(job); else await saveJob(job);
        continue;
      }
      await dropJob(job);
    }
  } finally {
    clearInterval(beat);
    await updateJSON(STATUS, (x) => { if (!x.runner || x.runner === me) { x.runner = null; x.step = more ? 'Continuing in a new run…' : null; } }, {});
  }
  if (more) await kick(new URL(req.url).origin);
  return new Response('ok');
};

export const config = { path: '/api/pros-run', background: true };
