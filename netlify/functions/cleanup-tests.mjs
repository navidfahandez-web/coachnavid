// One-time clean-up before the launch (approved by Navid 2026-12-30): removes the test orders VA0001 and
// VA0002 and the "Test GlassWall" player. Without { confirm: 'delete-tests' } it only lists what it would do.
import { getStore } from '@netlify/blobs';
import { json, requireAdmin } from '../lib/auth.mjs';
import { readJSON, updateJSON } from '../lib/store.mjs';
import { drive, listFolder } from '../lib/google.mjs';

const STORES = ['lesson-bookings', 'compare-clips'];
const digits = (p) => String(p ?? '').replace(/\D/g, '');

export default async (req) => {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const b = await req.json().catch(() => ({}));
  const go = b.confirm === 'delete-tests';
  // VA0003 (an analyser test) and the test player only go when asked for with include: 'rest'
  const rest = b.include === 'rest';
  const REFS = rest ? ['VA0001', 'VA0002', 'VA0003'] : ['VA0001', 'VA0002'];

  const uploads = await readJSON('uploads/list', []);
  const others = uploads.filter((u) => !['VA0001', 'VA0002', 'VA0003'].includes(u.ref));
  if (others.length) return json({ error: `Stopped: there are other orders (${others.map((u) => u.ref).join(', ')}).` }, 409);
  const tests = uploads.filter((u) => REFS.includes(u.ref));

  // everything that belongs to the tests: by reference, private link or phone number
  const marks = [...REFS];
  for (const ref of REFS) { const r = await readJSON(`reports/by-ref/${ref}`); if (r?.token) marks.push(r.token); }
  const phones = rest ? tests.map((u) => digits(u.phone)) : [];
  if (rest) for (const p of await readJSON('players/all', [])) {
    const x = await readJSON(`players/by-phone/${p}`);
    if (x?.firstName === 'Test' && x?.lastName === 'GlassWall') phones.push(p);
    if (phones.includes(p) && x?.token) marks.push(x.token);
  }
  const ph = [...new Set(phones.filter((p) => p.length >= 8))];
  const mine = (key) => key.split(/[/.-]/).some((s) => marks.includes(s) || ph.includes(s));
  const keys = [];
  for (const name of STORES) {
    const { blobs } = await getStore({ name, consistency: 'strong' }).list();
    for (const b of blobs) if (mine(b.key)) keys.push([name, b.key]);
  }

  // Drive: VA0001's folder and VA0002's test clips go to the bin; the full match video stays
  const bin = [], keep = [];
  const one = tests.find((u) => u.ref === 'VA0001'), two = tests.find((u) => u.ref === 'VA0002'), three = tests.find((u) => u.ref === 'VA0003');
  if (one?.folderId) bin.push({ id: one.folderId, name: 'VA0001 folder' });
  if (three?.folderId) bin.push({ id: three.folderId, name: 'VA0003 folder' });
  if (two?.folderId) for (const f of (await listFolder(two.folderId)).files ?? []) (/^VA0002 – (reel test|fix clips)/.test(f.name) ? bin : keep).push({ id: f.id, name: f.name });

  const errors = [];
  if (go) {
    for (const f of bin) try { await drive(`files/${f.id}`, { method: 'PATCH', body: JSON.stringify({ trashed: true }) }); } catch (err) { errors.push(`${f.name}: ${err.message}`); }
    if (errors.length) return json({ error: 'Drive step failed, nothing was deleted from the website.', errors }, 502);
    // the numbers start again, so a real VA0002 must not share a folder name with the test
    if (two?.folderId) try { await drive(`files/${two.folderId}`, { method: 'PATCH', body: JSON.stringify({ name: 'TEST MATCH (for testing the AI)' }) }); } catch (err) { errors.push(`rename: ${err.message}`); }
    for (const [name, key] of keys) await getStore({ name, consistency: 'strong' }).delete(key);
    await updateJSON('reports/index', (l) => { for (let i = l.length - 1; i >= 0; i--) if (REFS.includes(l[i].ref)) l.splice(i, 1); }, []);
    await updateJSON('players/all', (l) => { for (let i = l.length - 1; i >= 0; i--) if (ph.includes(l[i])) l.splice(i, 1); }, []);
    await updateJSON('uploads/list', (l) => { for (let i = l.length - 1; i >= 0; i--) if (REFS.includes(l[i].ref)) l.splice(i, 1); }, []);
    if (!(await readJSON('uploads/list', [])).length) await updateJSON('counter/video-ref', (c) => { c.n = 0; }, { n: 0 });
  }
  return json({ v: 4, deleted: go, orders: tests.map((u) => u.ref), keys: keys.map(([n, k]) => `${n}: ${k.replace(/\d{8,}/g, '<phone>').replace(/[0-9a-f]{32}/g, '<link>')}`), bin: bin.map((f) => f.name), keep: keep.map((f) => f.name), left: (await readJSON('uploads/list', [])).map((u) => u.ref), counter: (await readJSON('counter/video-ref'))?.n, errors });
};

export const config = { path: '/api/admin/cleanup-tests' };
