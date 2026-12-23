// Launch checklist (video analysis goes live 1 Jan 2027, stage 1): the minimum Navid approves in one
// sitting — his notes on 6 key shots (→ learn/notes, read by the analyser) and the level goals for 3–6.
import { AREAS, LEVELS, SHOTS } from '../../shared/report.js';
import { LADDERS } from '../../shared/ladders.js';
import { LEVEL_DESCS, LEVEL_GOALS, SHOT_NOTES } from '../../shared/proposals.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let password = '';
try { password = sessionStorage.getItem('navid-admin-key') || localStorage.getItem('navid-admin-key') || ''; } catch { /* blocked */ }
const api = async (path, body) => {
  const res = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'x-admin-key': password }, body: body ? JSON.stringify(body) : undefined });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || `Error ${res.status}`);
  return out;
};
const toSec = (t) => String(t ?? '').split(':').map(Number).reduce((a, b) => a * 60 + b, 0) || 0;

// the note is saved under every key, so the analyser finds it whichever shot it sees
const KEY_SHOTS = [
  { id: 'bandeja', en: 'Bandeja', keys: ['bandeja'], techs: ['bandeja'] },
  { id: 'vibora', en: 'Víbora', keys: ['vibora'], techs: ['vibora'] },
  { id: 'volley', en: 'Volleys', keys: ['area:volley'], techs: ['fh_volley', 'bh_volley', 'low_volley', 'block_volley', 'area:volley'] },
  { id: 'lob', en: 'Lob', keys: ['lob'], techs: ['lob', 'lob_before', 'lob_after'] },
  { id: 'exit', en: 'Back-glass exit (forehand and backhand)', keys: ['fh_after', 'bh_after'], techs: ['fh_after', 'bh_after'] },
  { id: 'serve', en: 'Serve', keys: ['serve'], techs: ['serve'] },
];
const LV = [3, 4, 5, 6]; // needed for the launch
const ALL_LV = [3, 4, 5, 6, 2, 7, 8, 9, 10];
const ENOUGH = 5; // goals kept per level to count as done

let data = null;
let vids = new Map(); // point id → number of videos

const shotCard = (s) => {
  const saved = (data.notes[s.keys[0]] ?? '').trim();
  const note = saved || SHOT_NOTES[s.id] || '';
  const pts = data.points.filter((p) => s.techs.includes(p.tech) && vids.has(p.id) && vids.get(p.id) >= 2)
    .sort((a, b) => vids.get(b.id) - vids.get(a.id)).slice(0, 6);
  return `<section class="adm-box ln__shot" data-shot="${s.id}">
    <h3>${esc(s.en)} <span class="ln__done" data-done>${saved ? '✓ written' : 'proposal'}</span></h3>
    <textarea rows="5" data-note placeholder="What you look for, the mistake you see most, your cue…">${esc(note)}</textarea>
    <div class="ln__act"><button type="button" class="btn btn--ghost" data-usenote${saved ? ' hidden' : ''}>✓ Use this note</button><span class="ws__saved" data-saved></span></div>
    ${pts.length ? `<details><summary>Points other coaches agree on (${pts.length})</summary>${pts.map((p) => pointRow(p)).join('')}</details>` : ''}
  </section>`;
};

const pointRow = (p) => {
  const first = data.candidates.find((c) => c.point === p.id);
  return `<div class="ln__pt is-${esc(p.status)}" data-pid="${esc(p.id)}">
    <div><b>${esc(p.fix)}</b><small>${esc(p.mistake)} · said in ${vids.get(p.id)} videos${first ? ` · <a href="https://www.youtube.com/watch?v=${esc(first.source)}&t=${toSec(first.time)}s" target="_blank" rel="noopener">▶ watch</a>` : ''}</small></div>
    <div class="ws__keep"><button type="button" class="ws__yes${p.status === 'approved' ? ' is-on' : ''}" data-pset="approved" title="Keep">✓</button><button type="button" class="ws__no${p.status === 'rejected' ? ' is-on' : ''}" data-pset="rejected" title="Reject">✕</button></div>
  </div>`;
};

const goalRow = (g) => `<div class="ln__goal is-${esc(g.status)}" data-gid="${esc(g.id)}">
  <textarea rows="2" data-goal>${esc(g.goal)}</textarea>
  <div class="ws__keep"><button type="button" class="ws__yes${g.status === 'approved' ? ' is-on' : ''}" data-gset="approved" title="Keep">✓</button><button type="button" class="ws__no${g.status === 'rejected' ? ' is-on' : ''}" data-gset="rejected" title="Reject">✕</button><span class="ws__saved" data-saved></span></div>
</div>`;

const descBox = (n) => {
  const a = data.approvals?.[`level-${n}`];
  const on = a?.status === 'approved';
  if (!LEVEL_DESCS[n]) return '';
  return `<div class="ln__goal is-${on ? 'approved' : 'pending'}" data-aid="level-${n}"><textarea rows="4" data-atext aria-label="Level description">${esc(a?.text || LEVEL_DESCS[n])}</textarea>
  <div class="ws__keep"><button type="button" class="ws__yes${on ? ' is-on' : ''}" data-aset="approved" title="Use this description">✓</button><span class="ws__saved" data-saved></span></div></div>`;
};
const lvCount = (n) => { const k = keptAt(n); return `${k} goal${k === 1 ? '' : 's'} kept${k >= ENOUGH ? ' ✓' : ''}`; };
const levelBox = (n) => {
  const L = LEVELS.find((x) => x.n === n);
  const all = data.goals.filter((g) => g.level === n && g.status !== 'rejected');
  const mine = all.filter((g) => g.source === 'method' || g.status === 'approved');
  const old = all.filter((g) => !mine.includes(g));
  const todo = mine.filter((g) => g.status === 'pending').length;
  return `<details class="adm-box ln__level" data-level="${n}"${n === LV.find((x) => keptAt(x) < ENOUGH) ? ' open' : ''}>
    <summary><b>Level ${n} · ${esc(L?.label ?? '')}</b> <span data-lvcount>${lvCount(n)}</span>${LV.includes(n) ? ' · needed for 1 January' : ''}</summary>
    ${LEVEL_DESCS[n] ? `<h4>Description</h4>${descBox(n)}` : ''}
    <h4>Goals</h4>
    ${todo ? `<button type="button" class="btn btn--ghost" data-keepall>✓ Keep all ${todo} and the description</button>` : ''}
    ${mine.map(goalRow).join('')}
    ${old.length ? `<details class="ln__old"><summary>Older AI drafts (${old.length}) — you can ignore these</summary>${old.map(goalRow).join('')}</details>` : ''}
  </details>`;
};

// shot tables still waiting for his yes
function tables() {
  const list = LADDERS.filter((x) => x.status !== 'approved');
  const lv = (n) => `${n} ${LEVELS.find((x) => x.n === n)?.label ?? ''}`;
  $('[data-tables]').innerHTML = list.length ? `<h2 class="ln__h">The last ${list.length} shot tables</h2>${list.map((x) => {
    const id = `ladder-${x.shots[0]}`;
    const a = data.approvals?.[id];
    const on = a?.status === 'approved';
    return `<section class="adm-box ln__shot"><h3>${esc(SHOTS.find((q) => q.id === x.shots[0])?.en)}</h3>
      ${x.steps.map(([f, t, what, how]) => `<p class="ln__step"><b>${f === t ? lv(f) : `${lv(f)} – ${lv(t)}`}</b> ${esc(what)}: ${esc(how)}</p>`).join('')}
      <div class="ln__goal is-${on ? 'approved' : 'pending'}" data-aid="${id}"><textarea rows="2" data-atext placeholder="Something to change? Write it here">${esc(a?.text)}</textarea>
      <div class="ws__keep"><button type="button" class="ws__yes${on ? ' is-on' : ''}" data-aset="approved" title="Approve this table">✓</button><span class="ws__saved" data-saved></span></div></div></section>`;
  }).join('')}` : '';
}

const keptAt = (n) => data.goals.filter((g) => g.level === n && g.status === 'approved').length;
const noted = (s) => Boolean((data.notes[s.keys[0]] ?? '').trim());

function checklist() {
  const items = [
    ...KEY_SHOTS.map((s) => [noted(s), `Your note on the ${s.en.toLowerCase()}`]),
    ...LV.map((n) => [keptAt(n) >= ENOUGH, `Level ${n} (${LEVELS.find((x) => x.n === n)?.label}): at least ${ENOUGH} goals kept (${keptAt(n)} so far)`]),
    [Boolean(data.settings?.videosPaused), 'Learning from YouTube videos stays paused, so the AI credits go to student reports'],
  ];
  const done = items.filter(([ok]) => ok).length;
  $('[data-check]').innerHTML = `<li class="ln__total">${done} of ${items.length} done${done === items.length ? ' — ready for launch 🎉' : ''}</li>${items.map(([ok, t]) => `<li class="${ok ? 'is-ok' : ''}">${ok ? '✅' : '⬜'} ${esc(t)}</li>`).join('')}`;
}

function render() {
  vids = new Map();
  const m = new Map();
  for (const c of data.candidates) if (c.point) { if (!m.has(c.point)) m.set(c.point, new Set()); m.get(c.point).add(c.source); }
  for (const [k, v] of m) vids.set(k, v.size);
  $('[data-shots]').innerHTML = KEY_SHOTS.map(shotCard).join('');
  for (const [n, gs] of Object.entries(LEVEL_GOALS)) gs.forEach(([area, goal], i) => { // proposals not answered yet
    const id = `method-${n}-${i + 1}`;
    if (!data.goals.some((g) => g.id === id)) data.goals.push({ id, source: 'method', level: Number(n), area, goal, status: 'pending', fresh: true });
  });
  $('[data-levels]').innerHTML = ALL_LV.map(levelBox).join('');
  tables();
  checklist();
}

const flash = (mark, ok, msg) => { mark.textContent = ok ? 'saved ✓' : `not saved: ${msg}`; if (ok) setTimeout(() => { if (mark.textContent === 'saved ✓') mark.textContent = ''; }, 2000); };

// notes
async function saveNote(box) {
  const text = $('[data-note]', box).value.trim();
  const s = KEY_SHOTS.find((x) => x.id === box.dataset.shot);
  const mark = $('[data-saved]', box);
  mark.textContent = '…';
  try {
    for (const k of s.keys) data.notes = (await api('/api/admin/learn/note', { technique: k, text })).notes;
    $('[data-done]', box).textContent = noted(s) ? '✓ written' : '';
    $('[data-usenote]', box).hidden = noted(s);
    flash(mark, true); checklist();
  } catch (err) { flash(mark, false, err.message); }
}
$('[data-shots]').addEventListener('change', (e) => { if (e.target.matches('[data-note]')) saveNote(e.target.closest('[data-shot]')); });
$('[data-shots]').addEventListener('click', (e) => { if (e.target.closest('[data-usenote]')) saveNote(e.target.closest('[data-shot]')); });

// points under a shot (approving passes to every tip inside)
$('[data-shots]').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-pset]');
  if (!b) return;
  const row = b.closest('[data-pid]');
  const p = data.points.find((x) => x.id === row.dataset.pid);
  try {
    const { point } = await api('/api/admin/learn/point', { id: p.id, status: p.status === b.dataset.pset ? 'pending' : b.dataset.pset });
    p.status = point.status;
    row.className = `ln__pt is-${p.status}`;
    $('.ws__yes', row).classList.toggle('is-on', p.status === 'approved');
    $('.ws__no', row).classList.toggle('is-on', p.status === 'rejected');
  } catch (err) { b.title = `Not saved: ${err.message}`; }
});

// goals
async function saveGoal(row, body) {
  const g = data.goals.find((x) => x.id === row.dataset.gid);
  const mark = $('[data-saved]', row);
  mark.textContent = '…';
  try {
    const { goal } = await api('/api/admin/learn/goal', { id: g.id, ...(g.fresh ? { add: true, level: g.level, area: g.area, goal: g.goal, status: 'pending' } : {}), ...body });
    Object.assign(g, goal, { fresh: false });
    row.className = `ln__goal is-${g.status}`;
    $('.ws__yes', row).classList.toggle('is-on', g.status === 'approved');
    $('.ws__no', row).classList.toggle('is-on', g.status === 'rejected');
    const box = row.closest('[data-level]');
    $('[data-lvcount]', box).textContent = lvCount(Number(box.dataset.level));
    flash(mark, true); checklist();
  } catch (err) { flash(mark, false, err.message); }
}
$('[data-levels]').addEventListener('change', (e) => {
  if (!e.target.matches('[data-goal]')) return;
  const row = e.target.closest('[data-gid]');
  const g = data.goals.find((x) => x.id === row.dataset.gid);
  if (e.target.value.trim() && e.target.value.trim() !== g.goal) saveGoal(row, { goal: e.target.value });
});
$('[data-levels]').addEventListener('click', async (e) => {
  const all = e.target.closest('[data-keepall]');
  if (all) { // the whole level in one tap: description + every proposed goal still open (one at a time, same list)
    const box = all.closest('[data-level]');
    all.disabled = true; all.textContent = 'Saving…';
    const d = $('[data-aid]', box);
    if (d && !d.classList.contains('is-approved')) await saveApproval(d, { status: 'approved' });
    for (const row of box.querySelectorAll('[data-gid]')) {
      const g = data.goals.find((x) => x.id === row.dataset.gid);
      if (g.source === 'method' && g.status === 'pending' && !row.closest('.ln__old')) await saveGoal(row, { status: 'approved', goal: $('[data-goal]', row).value });
    }
    const left = data.goals.filter((g) => g.level === Number(box.dataset.level) && g.source === 'method' && g.status === 'pending').length;
    all.disabled = false; all.hidden = !left; all.textContent = `${left} not saved — tap to try again`;
    return;
  }
  const b = e.target.closest('[data-gset]');
  if (!b) return;
  const row = b.closest('[data-gid]');
  const g = data.goals.find((x) => x.id === row.dataset.gid);
  saveGoal(row, { status: g.status === b.dataset.gset ? 'pending' : b.dataset.gset }); // tap again to undo
});

// descriptions and shot tables
async function saveApproval(row, body) {
  const mark = $('[data-saved]', row);
  mark.textContent = '…';
  try {
    data.approvals = (await api('/api/admin/learn/approve', { id: row.dataset.aid, text: $('[data-atext]', row).value, ...body })).approvals;
    const on = data.approvals[row.dataset.aid].status === 'approved';
    row.className = `ln__goal is-${on ? 'approved' : 'pending'}`;
    $('.ws__yes', row).classList.toggle('is-on', on);
    flash(mark, true);
  } catch (err) { flash(mark, false, err.message); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-aset]');
  if (b) { const row = b.closest('[data-aid]'); saveApproval(row, { status: row.classList.contains('is-approved') ? 'pending' : 'approved' }); }
});
document.addEventListener('change', (e) => { if (e.target.matches('[data-atext]')) saveApproval(e.target.closest('[data-aid]'), {}); });

(async () => {
  try { data = await api('/api/admin/learn'); render(); } catch (err) { $('[data-check]').innerHTML = `<li>${esc(err.message === 'Wrong password.' ? 'Log in on the Admin page first.' : err.message)}</li>`; }
})();
