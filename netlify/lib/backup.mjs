// Backup of Navid's methodology to his own Google Drive ("Method backups" folder):
//  - a readable document (principles, levels, goals, notes, kept tips and exercises)
//  - the complete data as JSON, so the site can be restored from it
// Nothing is ever deleted, and a new copy is only written when something changed.
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readJSON, updateJSON } from './store.mjs';
import { createFolder, drive, rootFolder, uploadSimple } from './google.mjs';
import { AREAS, LEVELS, SHOTS } from '../../shared/report.js';
import { PRINCIPLES } from '../../shared/method.js';

export const STATUS = 'backup/status';
// No student data here (fitness/links holds private student links, so it is left out).
const KEYS = ['learn/candidates', 'learn/points', 'learn/points-consolidated-v2', 'learn/goals', 'learn/notes', 'learn/shot-levels',
  'learn/approvals', 'learn/sources', 'learn/queue', 'learn/settings', 'fitness/library', 'fitness/plans', 'pros/clips', 'pros/videos'];

const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const list = (v) => (Array.isArray(v) ? v : []);
const shotName = (id) => SHOTS.find((s) => s.id === id)?.en ?? AREAS.find((a) => `area:${a.id}` === id || a.id === id)?.en ?? id;
const lv = (ls) => list(ls).filter((n) => n >= 1).map((n) => LEVELS.find((l) => l.n === n)?.label ?? n).join(', ');

function readable(data, day) {
  const kept = list(data['learn/candidates']).filter((c) => c.status === 'approved');
  const points = list(data['learn/points']).filter((p) => p.status === 'approved');
  const goals = list(data['learn/goals']).filter((g) => g.status === 'approved');
  const notes = Object.entries(data['learn/notes'] ?? {}).filter(([, v]) => String(v ?? '').trim());
  const tips = [...points.map((p) => ({ ...p, where: p.tech })), ...kept.filter((c) => c.type !== 'fitness' && !c.point).map((c) => ({ ...c, where: c.shot === 'general' ? `area:${c.area}` : c.shot }))]
    .filter((t) => !String(t.where ?? '').startsWith('fit:'));
  const by = new Map();
  for (const t of tips) { if (!by.has(t.where)) by.set(t.where, []); by.get(t.where).push(t); }
  const fit = kept.filter((c) => c.type === 'fitness');
  return `<html><body><h1>Coach Navid – The Method</h1><p>Backup of ${day}</p>
<h2>Principles</h2>${PRINCIPLES.map((p) => `<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>`).join('')}
<h2>Levels</h2>${LEVELS.map((l) => `<h3>${l.n} · ${esc(l.label)}</h3><p>${esc(l.desc)}</p><ul>${goals.filter((g) => g.level === l.n).map((g) => `<li>${esc(g.goal)}</li>`).join('')}</ul>`).join('')}
<h2>Navid's notes</h2>${notes.map(([k, v]) => `<h3>${esc(shotName(k))}</h3><p>${esc(v).replace(/\n/g, '<br>')}</p>`).join('') || '<p>None yet.</p>'}
<h2>Approved coaching points</h2>${[...by].map(([k, ts]) => `<h3>${esc(shotName(k))}</h3><ul>${ts.map((t) => `<li>${t.mistake ? `${esc(t.mistake)} → ` : ''}<b>${esc(t.fix)}</b>${lv(t.levels) ? ` (${esc(lv(t.levels))})` : ''}</li>`).join('')}</ul>`).join('') || '<p>None yet.</p>'}
<h2>Approved fitness exercises</h2><ul>${fit.map((c) => `<li><b>${esc(c.exercise)}</b>: ${esc(c.fix)}${c.dose ? ` – ${esc(c.dose)}` : ''}</li>`).join('')}</ul></body></html>`;
}

export async function runBackup(force = false) {
  const values = await Promise.all(KEYS.map((k) => readJSON(k, null)));
  const data = Object.fromEntries(KEYS.map((k, i) => [k, values[i]]));
  // an empty guide means the read went wrong: never record that as a good backup
  if (!list(data['learn/candidates']).length) throw new Error('The coaching guide came back empty, so no backup was written.');
  const content = JSON.stringify({ data, code: { PRINCIPLES, LEVELS, AREAS } });
  const hash = createHash('sha256').update(content).digest('hex');
  const st = await readJSON(STATUS, {});
  const now = new Date().toISOString();
  if (!force && st.hash === hash) { await updateJSON(STATUS, (x) => { x.checkedAt = now; x.error = null; }, {}); return 'unchanged'; }
  const day = now.slice(0, 16).replace('T', ' ');
  let folder = null;
  if (st.folderId) { try { const f = await drive(`files/${st.folderId}?fields=id,trashed`); if (!f.trashed) folder = f.id; } catch { /* folder gone: make a new one */ } }
  folder ??= await createFolder('Method backups', await rootFolder());
  const zipped = gzipSync(content, { level: 9 }); // Drive takes at most 5 MB in one request
  if (zipped.length > 5e6) throw new Error(`The backup is too big for one upload (${(zipped.length / 1e6).toFixed(1)} MB).`);
  const jsonId = await uploadSimple({ name: `method-data ${day}.json.gz`, mimeType: 'application/gzip', parents: [folder] }, zipped, 'application/gzip');
  const docId = await uploadSimple({ name: `The Method ${day}`, mimeType: 'application/vnd.google-apps.document', parents: [folder] }, Buffer.from(readable(data, day)), 'text/html');
  await updateJSON(STATUS, (x) => Object.assign(x, {
    folderId: folder, hash, at: now, checkedAt: now, error: null, jsonId, docId, bytes: Buffer.byteLength(content), zipped: zipped.length,
    counts: Object.fromEntries(KEYS.map((k) => [k, Array.isArray(data[k]) ? data[k].length : Object.keys(data[k] ?? {}).length])),
  }), {});
  return 'saved';
}
