// Report builder: coachnavid.com/admin/report?ref=VA0001
import { request } from './api.js';
import { uploadFile } from './drive-upload.js';
import { AREAS, KINDS, MAX_MAIL_VIDEO, SAFE_MAIL_VIDEO, areaScore, maxItems, SHOTS } from '../../shared/report.js';
import { showsDrill } from '../../shared/soon.js';
import { MACHINES, MACHINE_ON, MACHINE_DRILLS, hasMachine, machineOf } from '../../shared/machine.js';
import { ALL_DRILLS, MISTAKES, drillsFor, findDrill } from '../../shared/drills.js';
import { LANGUAGES } from '../../shared/languages.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const KEY = 'navid-admin-key';
let password = '';
try { password = sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || ''; } catch { /* storage blocked */ }
const ref = (new URLSearchParams(location.search).get('ref') || '').toUpperCase();
const api = (method, path = '', body) => request(`/api/admin/reports/${encodeURIComponent(ref)}${path}`, {
  method, headers: { 'x-admin-key': password }, ...(body ? { body: JSON.stringify(body) } : {}),
});

let report = null;
let files = [];
let page = null; // what the server sent
let player = {}; // the order: email, notes…
let dirty = false;

let toastTimer;
function toast(html, ms = 6000) {
  const el = $('[data-toast]');
  el.innerHTML = html;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

const form = () => $('[data-rb]');
const val = (name) => form().elements[name]?.value ?? '';

// ---------- render ----------
function fileOptions(kind, selected) {
  const want = kind === 'video' ? (f) => /^video\//.test(f.mimeType) : (f) => /^video\//.test(f.mimeType) && f.name.startsWith(`${ref} – `);
  const list = files.filter(want);
  return `<option value="">${list.length ? '— choose —' : '— no files yet —'}</option>` +
    (selected && !list.some((f) => f.id === selected) ? `<option value="${esc(selected)}" selected>Current video (the folder list didn’t load)</option>` : '') + // never lose the choice on save
    list.map((f) => `<option value="${esc(f.id)}" ${f.id === selected ? 'selected' : ''}>${esc(f.name)}</option>`).join('');
}

const drillOption = (d, selected) => `<option value="${esc(d.name)}" ${d.name === selected ? 'selected' : ''}>${esc(d.name)}${d.draft ? ' (draft)' : ''}</option>`;
const drillOptions = (selected, shot = '') => `<option value="">Pick from your drill library…</option>` +
  (drillsFor(shot).length ? `<optgroup label="★ For this shot">${drillsFor(shot).map((d) => drillOption(d, selected)).join('')}</optgroup>` : '') +
  AREAS.map((a) => `<optgroup label="${esc(a.en)}">${ALL_DRILLS.filter((d) => d.area === a.id && !drillsFor(shot).includes(d))
    .map((d) => drillOption(d, selected)).join('')}</optgroup>`).join('');

const shotOptions = (selected) => `<option value="">Which shot?</option>` +
  AREAS.map((a) => `<optgroup label="${esc(a.en)}">${a.shots.map((x) => `<option value="${x.id}" ${x.id === selected ? 'selected' : ''}>${esc(x.en)}</option>`).join('')}</optgroup>`).join('');

// Common mistakes of the chosen shot: one tap fills in the error, the fix and the drill
const mistakeButtons = (shot, i) => (MISTAKES[shot] ?? []).map((m, n) => `<button type="button" class="pill" data-mistake="${n}" data-for="${i}">${esc(m[0])}${findDrill(m[2])?.draft ? ' <small>draft</small>' : ''}</button>`).join('');

// Shot Improvement: Navid rates each shot 1–10, so the player sees it grow from report to report
function renderRatings() {
  const kind = val('kind') || report.kind;
  const box = $('[data-ratings]');
  box.hidden = kind !== 'quick';
  if (box.hidden) return;
  const shots = [...new Set([...document.querySelectorAll('[data-k=shot]')].map((x) => x.value).filter(Boolean))];
  const old = Object.fromEntries([...box.querySelectorAll('[data-rate]')].map((x) => [x.dataset.rate, x.value]));
  const score = (id) => old[id] ?? report.shotRatings?.find((x) => x.shot === id)?.score ?? '';
  box.innerHTML = shots.length ? `<b>Rate the shot</b> <small class="note">1 to 10 for how it looks today. The player sees it grow with every report.</small>
    ${shots.map((id) => `<label class="rb__rate"><span>${esc(SHOTS.find((x) => x.id === id)?.en)}</span><input type="number" min="1" max="10" step="1" data-rate="${id}" value="${esc(score(id))}" /></label>`).join('')}`
    : '<small class="note">Choose the shot of each error to rate it and to see its drills first.</small>';
}

function renderKind() {
  const kind = val('kind') || report.kind;
  const spec = KINDS[kind];
  $('[data-scores-box]').hidden = !spec.scores;
  $('[data-weeks-box]').hidden = !spec.weeks;
  $('[data-items-title]').textContent = kind === 'match' ? 'Top 3 fixes' : report.shots > 1 ? `Key errors: 3 for each of the ${report.shots} shots` : '3 key errors';

  const items = Array.from({ length: maxItems(kind, report.shots) }, (_, i) => report.items[i] ?? {});
  $('[data-items]').innerHTML = items.map((it, i) => `
    <fieldset class="rb__item" data-item="${i}">
      <legend>${i + 1}</legend>
      ${kind === 'quick' && report.shots > 1 ? `<label class="field">Video of this shot <select data-k="videoFileId">${fileOptions('video', it.videoFileId || report.ai?.pack?.[Math.floor(i / 3)]?.id || report.videoFileId)}</select></label>` : ''}
      <label class="field">Shot <select data-k="shot">${shotOptions(it.shot)}</select></label>
      <div class="rb__mistakes" data-mistakes>${mistakeButtons(it.shot, i)}</div>
      <div class="rb__row">
        <label class="field rb__time">Time <input data-k="time" value="${esc(it.time)}" placeholder="3:12" /></label>
        <label class="field rb__time" title="Where the clip of this fix starts. Empty = 1 second before the time.">Clip from <input data-k="clipStart" value="${esc(it.clipStart ?? '')}" placeholder="auto" /></label>
        <label class="check rb__ok" title="Tick after you've watched this moment in the full video"><input type="checkbox" data-k="confirmed" ${it.confirmed ? 'checked' : ''} /> I checked this moment</label>
        <label class="field rb__time" title="Seconds shown at normal speed (then repeated in slow motion)">Clip secs <input data-k="clipLen" type="number" min="1" max="8" step="0.5" value="${esc(it.clipLen ?? '')}" placeholder="2.4" /></label>
        <label class="field">${kind === 'match' ? 'Fix' : 'Error'} <input data-k="title" value="${esc(it.title)}" placeholder="e.g. Bandeja hit too flat and too early" /></label>
      </div>
      <label class="field">What happens <textarea data-k="detail" rows="2" placeholder="What you see in the clip and why it costs points.">${esc(it.detail)}</textarea></label>
      <label class="field">The fix <textarea data-k="fix" rows="2" placeholder="Your cue — how to do it right.">${esc(it.fix)}</textarea></label>
      <div class="rb__row">
        <label class="field">Drill <select data-drill>${drillOptions(it.drillName, it.shot)}</select></label>
        <label class="field">Drill name <input data-k="drillName" value="${esc(it.drillName)}" /></label>
      </div>
      <label class="field">How to do the drill <textarea data-k="drillHow" rows="2">${esc(it.drillHow)}</textarea></label>
      <label class="check rb__ok"><input type="checkbox" data-k="drillOk" ${it.drillOk ? 'checked' : ''} /> Show this drill to the player</label>
      <label class="field" ${MACHINE_ON ? '' : 'hidden'}>Ball machine version <select data-k="machine"><option value="">None: this drill needs a partner</option>${MACHINE_DRILLS.map((n) => `<option value="${esc(n)}" ${n === machineOf(it) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <p><button type="button" class="pill" data-compare-pro="${i}" title="Opens this moment next to a pro's shot, both in slow motion">🎾 Compare with a pro ↗</button></p>
    </fieldset>`).join('');
  renderRatings();

  $('[data-scores]').innerHTML = AREAS.map((a) => {
    const s = report.scores?.[a.id] ?? {};
    const shots = s.shots ?? {};
    const scored = a.shots.filter((x) => shots[x.id]?.score).length;
    const manual = s.manual === false ? '' : (s.score ?? ''); // older reports: score was always typed
    return `<div class="rb__area" data-area="${a.id}">
      <div class="rb__score">
        <span>${esc(a.en)}</span>
        <input type="number" min="1" max="10" step="1" data-score value="${esc(manual)}" placeholder="${esc(areaScore({ shots }) ?? '–')}" aria-label="${esc(a.en)} score" title="Leave empty to use the average of the shots" />
        <input data-note value="${esc(s.note ?? '')}" placeholder="One line, e.g. solid cross-court, rushes the lob" />
      </div>
      <details class="rb__shots" ${scored ? 'open' : ''}>
        <summary>Shots <small data-shot-count>${scored ? `${scored} scored` : 'score only what you saw'}</small></summary>
        ${a.shots.map((x) => `<div class="rb__shot" data-shot="${x.id}">
          <span>${esc(x.en)}</span>
          <input type="number" min="1" max="10" step="1" data-shot-score value="${esc(shots[x.id]?.score ?? '')}" aria-label="${esc(x.en)} score" />
          <input data-shot-note value="${esc(shots[x.id]?.note ?? '')}" placeholder="Note (optional)" />
        </div>`).join('')}
      </details>
    </div>`;
  }).join('');

  const weeks = Array.from({ length: spec.weeks }, (_, i) => report.weeks[i] ?? {});
  $('[data-weeks]').innerHTML = weeks.map((w, i) => `
    <div class="rb__item" data-week="${i}">
      <label class="field">Week ${i + 1} focus <input data-k="focus" value="${esc(w.focus)}" placeholder="e.g. Bandeja depth" /></label>
      <label class="field">Sessions <textarea data-k="plan" rows="3" placeholder="e.g. 2 × 45 min: Bandeja shadow + feed, then 20 min points where bandejas must land deep.">${esc(w.plan)}</textarea></label>
    </div>`).join('');
}

function renderStats() {
  $('[data-stats]').innerHTML = Array.from({ length: 8 }, (_, i) => report.stats?.[i] ?? {}).map((x, i) => `<div class="rb__stat" data-stat>
    <input maxlength="60" value="${esc(x.label)}" placeholder="${i ? '' : 'In balance at contact'}" aria-label="Stat ${i + 1}" /><input maxlength="40" value="${esc(x.value)}" placeholder="${i ? '' : '5 of 8'}" aria-label="Value of stat ${i + 1}" /></div>`).join('');
}

function renderFiles() {
  $('[name=videoFileId]').innerHTML = fileOptions('video', report.videoFileId);
  $('[name=mediaFileId]').innerHTML = fileOptions('media', report.mediaFileId);
}

// ---------- voice-over lines (one per fix, sized to the fix's seconds in the clip) ----------
const WORDS_PER_SEC = 2.7; // Navid's Higgsfield voice: 19 words ≈ 7 s
const fixSeconds = (it) => (Number(it.clipLen) || 2.4) * 3; // normal speed + 2x slow motion
function suggestLine(it, words) {
  const text = `${it.title ? `${it.title}.` : ''} ${it.fix ?? ''}`.replace(/\s+/g, ' ').trim();
  const sentences = text.split(/(?<=[.!?])\s+/);
  let out = '';
  for (const s of sentences) {
    const next = `${out} ${s}`.trim();
    if (next.split(' ').length > words && out) break;
    out = next;
  }
  return out.split(' ').slice(0, words + 4).join(' ');
}
function renderVoice() {
  const c = report.clips ?? {};
  const box = $('[data-voice-box]');
  box.hidden = c.status !== 'ready';
  if (box.hidden) return;
  $('[data-voice-ref]').textContent = report.ref;
  const items = (report.items ?? []).filter((i) => i.title);
  const lines = report.voiceLines ?? [];
  const wrap = $('[data-voice-lines]');
  if (!wrap.dataset.ready) { // don't overwrite what's being typed
    wrap.innerHTML = items.map((it, k) => {
      const secs = fixSeconds(it);
      const words = Math.floor(secs * WORDS_PER_SEC);
      return `<label class="field">${k + 1} · ${esc(it.title)} <small class="note">≈ ${secs.toFixed(1)} s · up to ~${words} words · <span data-wc></span></small>
        <textarea data-voice-line rows="2" data-max="${words}">${esc(lines[k] || suggestLine(it, words))}</textarea></label>`;
    }).join('');
    wrap.dataset.ready = '1';
    wrap.querySelectorAll('[data-voice-line]').forEach(countWords);
  }
  $('[data-voice-status]').textContent = c.voiceStatus === 'running' ? '⏳ Putting your voice on the clip…'
    : c.voiceStatus === 'failed' ? `⚠️ ${c.voiceError}` : c.voiceFileId ? '✅ Your voice is on the clip (left player).' : '';
}
function countWords(t) {
  const n = t.value.trim() ? t.value.trim().split(/\s+/).length : 0;
  const max = Number(t.dataset.max);
  const span = t.closest('label').querySelector('[data-wc]');
  span.textContent = `${n} words${n > max ? ' — too long, it will run into the next fix' : ''}`;
  span.style.color = n > max ? 'var(--danger)' : '';
}
document.addEventListener('input', (e) => { if (e.target.matches('[data-voice-line]')) countWords(e.target); });

// ---------- fix clips (normal speed + slow motion, for the voice-over) ----------
let clipsTimer = null;
function renderClips() {
  const c = report.clips ?? {};
  const btn = $('[data-clips-run]');
  btn.disabled = c.status === 'running';
  btn.textContent = c.status === 'running' ? 'Cutting…' : c.status === 'ready' ? 'Make the clip again' : 'Make 20 s clip';
  const link = $('[data-clips-open]');
  link.hidden = c.status !== 'ready';
  if (c.fileId) link.href = `https://drive.google.com/file/d/${c.fileId}/view`;
  // players: the clip, and the student's full video to check the timestamps against
  const setPlayer = (sel, id) => {
    const fig = $(sel);
    fig.hidden = !id;
    const frame = fig.querySelector('iframe');
    const src = id ? `https://drive.google.com/file/d/${id}/preview` : '';
    if (frame.getAttribute('src') !== src) frame.setAttribute('src', src);
  };
  setPlayer('[data-clips-player]', c.status === 'ready' ? (c.voiceFileId || c.fileId) : null);
  $('[data-clips-player] figcaption').textContent = c.voiceFileId ? 'Fix clip with your voice' : 'Fix clip';
  setPlayer('[data-video-player]', val('videoFileId') || report.videoFileId || null);
  $('[data-video-times]').textContent = (report.items ?? []).filter((i) => i.time).map((i, n) => `${n + 1}: ${i.time}`).join(' · ');
  renderVoice();
  $('[data-clips-status]').textContent = c.status === 'running' ? `${c.step || 'Starting…'} — usually 1–3 minutes.`
    : c.status === 'failed' ? `⚠️ ${c.error}`
    : c.status === 'ready' ? `✅ ${c.seconds} s clip saved in the student’s Drive folder. You can choose it below as the video for the email.`
    : 'Each fix at normal speed, then again in slow motion with a label — about 20 seconds, silent, ready for your voice-over. Uses the times of the fixes below; adjust “Clip from” if a moment is off.';
  clearTimeout(clipsTimer);
  if (c.status === 'running') clipsTimer = setTimeout(pollClips, 5000);
}
async function pollClips() {
  try {
    const data = await api('GET');
    report.clips = data.report.clips;
    if (report.clips?.status === 'ready') { files = data.files; renderFiles(); toast('Fix clip ready ✅', 8000); }
    renderClips();
  } catch { clipsTimer = setTimeout(pollClips, 10000); }
}

// ---------- AI first draft ----------
let aiAvailable = false;
let aiTimer = null;
function renderAi() {
  const ai = report.ai ?? {};
  const btn = $('[data-ai-run]');
  const bar = $('[data-ai-progress]');
  btn.disabled = !aiAvailable || ai.status === 'running';
  btn.textContent = ai.status === 'running' ? 'Working…' : ai.status === 'ready' ? 'Make a new AI draft' : 'Make AI draft';
  bar.hidden = ai.status !== 'running';
  bar.querySelector('i').style.width = `${ai.progress ?? 0}%`;
  // Claude prepares the draft from Navid's laptop once the order is paid
  const filled = Boolean(report.headline || report.items?.some((i) => i.title));
  $('[data-ai-status]').textContent = ai.status === 'running' ? `${ai.step ?? 'Working…'}`
    : filled ? '✅ The draft is filled in below. Check every moment and fix, give your rating, then publish.'
    : 'Claude starts the draft by itself once the order is paid. Want it sooner? Tell Claude “analyse this order”.';
  const notes = $('[data-ai-notes]');
  const checks = ai.checks ?? [];
  const missed = (ai.parts ?? []).filter((p) => p.failed);
  notes.hidden = ai.status !== 'ready' || !(ai.pack || ai.player || ai.notes || checks.length || missed.length || ai.breakdown || report.items?.some((i) => i.time));
  const pack = (ai.pack ?? []).map((p, i) => `<p class="${p.status === 'failed' ? 'rb__bad' : ''}"><b>Video ${i + 1} (boxes ${i * 3 + 1} to ${i * 3 + 3}): ${esc(p.name)}.</b> ${p.status === 'failed' ? `Not analysed, its boxes weren’t changed: ${esc(p.error)}` : `${p.player ? `Player: ${esc(p.player)}` : ''}${p.notes ? ` <b>Not sure about:</b> ${esc(p.notes)}` : ''}`}</p>`).join('');
  notes.innerHTML = `${pack}${ai.setting === 'training' ? '<p><b>Training video:</b> no points were played, so the AI judged each repetition on technique.</p>' : ''}${missed.length ? `<p class="rb__bad"><b>Not watched:</b> the AI couldn’t watch ${missed.map((p) => `the 5 minutes from ${esc(p.from)}${p.n ? ` of video ${p.n}` : ''}`).join(', ')}, so nothing there is in this draft — check those minutes yourself.</p>` : ''}${ai.player ? `<p><b>Who it analysed:</b> ${esc(ai.player)}</p>` : ''}${ai.notes ? `<p><b>Not sure about:</b> ${esc(ai.notes)}</p>` : ''}
    ${checks.length ? `<p><b>Moment check</b> (the AI re-watched the seconds around each time):</p>${checks.map((c) => `<p class="${c.ok === false ? 'rb__bad' : ''}">${c.ok === true ? '✅' : c.ok === false ? '⚠️' : '•'} ${c.index !== undefined ? `Fix ${c.index + 1} at ${esc(c.time)} — ` : ''}${c.ok === false ? '<b>doesn’t match.</b> It shows: ' : ''}${esc(c.seen)}</p>`).join('')}` : ''}
    ${ai.moments?.length ? `<details class="rb__moments"><summary>All moments the AI found (${ai.moments.length}) — swap a fix for another moment</summary>
      ${ai.moments.map((m) => `<div class="rb__moment">
        <span class="rb__mt">${m.n ? `Video ${m.n} · ` : ''}${esc(m.time)}</span><span>${m.kind === 'error' ? '⚠️' : '👍'} ${esc(m.what_happens)}${m.tip ? ` <i>Tip: ${esc(m.tip)}</i>` : ''}</span>
        <span class="rb__mb">${(report.items ?? []).map((_, k) => m.n && Math.floor(k / 3) + 1 !== m.n ? '' : `<button type="button" class="pill" data-use-moment="${m.id}" data-fix="${k}">Fix ${k + 1}</button>`).join('')}</span>
      </div>`).join('')}</details>` : ''}
    ${ai.breakdown?.length ? breakdownHtml(ai) : ''}`;
  loadFrames();
  clearTimeout(aiTimer);
  if (ai.status === 'running' || ai.breakdownStatus === 'running') aiTimer = setTimeout(pollAi, 5000);
}

// Shot breakdown: each fix's shot in 3 frames (preparation → contact → ending) with the body marked
function breakdownHtml(ai) {
  const running = ai.breakdownStatus === 'running';
  return `<div class="rb__bd">
    <p><b>Shot breakdown</b> — each fix’s shot in 3 pictures (preparation → contact → ending), with the important parts marked: green = good, orange = to fix.</p>
    ${running ? `<p>⏳ ${esc(ai.breakdownStep ?? 'Working…')} (about a minute per shot)</p>` : ''}
    ${ai.breakdownStatus === 'failed' ? `<p class="rb__bad">⚠️ ${esc(ai.breakdownError)}</p>` : ''}
    ${(ai.breakdown ?? []).map((s) => `<div class="rb__bd-shot"><p><b>Fix ${s.index + 1} at ${esc(s.time)} — ${esc(s.title)}</b></p>
      <div class="rb__bd-row">${s.phases.map((p) => `<figure><img data-frame="${esc(p.img)}" alt="${esc(p.name)} at ${esc(p.time)}"><figcaption><b>${esc(p.name)}</b> · ${esc(p.time)}</figcaption></figure>`).join('')}</div></div>`).join('')}
    ${ai.breakdown?.length ? `<label class="check"><input type="checkbox" data-show-bd ${report.showBreakdown ? 'checked' : ''} /> Show these pictures on the student’s report (under each fix)</label>` : ''}
  </div>`;
}
const frameUrls = new Map();
async function loadFrames() {
  for (const img of document.querySelectorAll('img[data-frame]')) {
    const k = img.dataset.frame;
    try {
      if (!frameUrls.has(k)) {
        const res = await fetch(`/api/admin/compare/frame?key=${encodeURIComponent(k)}&v=${encodeURIComponent(report.ai?.breakdownAt ?? '')}`, { headers: { 'x-admin-key': password } });
        if (!res.ok) continue;
        frameUrls.set(k, URL.createObjectURL(await res.blob()));
      }
      img.src = frameUrls.get(k);
      img.onclick = () => window.open(img.src, '_blank');
    } catch { /* leave it empty */ }
  }
}
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-breakdown]')) return;
  try {
    if (dirty) await save(); // use the fix times on screen
    frameUrls.clear();
    const res = await fetch('/api/ai-run', { method: 'POST', headers: { 'x-admin-key': password, 'Content-Type': 'application/json' }, body: JSON.stringify({ ref, breakdownOnly: true }) });
    if (!res.ok && res.status !== 202) throw new Error(`Couldn’t start (${res.status})`);
    report.ai = { ...(report.ai ?? {}), breakdownStatus: 'running', breakdownStep: 'Starting…', breakdownError: null };
    renderAi();
  } catch (err) { toast(esc(err.message)); }
});
async function pollAi() {
  try {
    const data = await api('GET');
    if (data.report.ai?.status === 'ready' && report.ai?.status === 'running') {
      dirty = false;
      render(data);
      toast('AI draft ready ✅ — check it before publishing.', 10000);
    } else { report.ai = data.report.ai; renderAi(); }
  } catch { aiTimer = setTimeout(pollAi, 10000); }
}

function render(data) {
  report = data.report;
  files = data.files;
  aiAvailable = Boolean(data.aiAvailable);
  page = data;
  const u = player = data.upload;
  $('[data-ref]').textContent = report.ref;
  $('[data-student]').textContent = `${report.student.firstName} ${report.student.lastName}`;
  $('[data-meta]').textContent = `${u.planName} · ${u.email || u.phone} · ${report.status === 'published' ? `published ${new Date(report.publishedAt).toLocaleDateString('en-GB')}` : 'draft'}`;
  const about = [
    u.notes && `📝 Student asked: ${u.notes}`,
    u.model && u.model !== 'navid' && `🎯 Compare with: ${u.model[0].toUpperCase()}${u.model.slice(1)}`,
    u.language && `🗣 Analysis in: ${u.language}`,
    u.dominantEye && `👁 Dominant eye: ${u.dominantEye === 'unclear' ? 'not clear' : u.dominantEye}`,
    u.shot && `🎾 Shot: ${SHOTS.find((s) => s.id === u.shot)?.en ?? u.shot}`,
    u.machine && u.machine !== 'no' && `🤖 Ball machine: ${MACHINES[u.machine]}`,
    u.followOf && `🔁 The same shot again: compare with ${u.followOf}`,
  ].filter(Boolean);
  $('[data-student-notes]').hidden = !about.length;
  $('[data-student-notes]').textContent = about.join(' · ');
  $('[data-folder]').href = `https://drive.google.com/drive/folders/${report.folderId}`;
  const gw = data.external ?? [];
  $('[data-gw-box]').hidden = !gw.length;
  $('[data-gw]').innerHTML = gw.map((e) => `
    <p><b>${esc(e.date)}</b>${e.coachName ? ` · ${esc(e.coachName)}` : ''}: ${esc(e.focus.map((f) => `${f.category}: ${f.title}`).join(' · '))}</p>
    ${e.metrics.length ? `<p class="note">${esc(e.metrics.map((m) => `${m.name}: ${m.value}${m.unit === '%' ? '%' : ` ${m.unit}`}`).join(' · '))}</p>` : ''}`).join('');
  $('[data-preview]').href = `/report/${report.token}`;
  $('[data-publish]').textContent = report.status === 'published' ? 'Update the report ↗' : 'Publish & send ↗';
  if (!form().elements.lang.options.length) form().elements.lang.append(...Object.entries(LANGUAGES).map(([id, l]) => new Option(l.en, id)));
  for (const k of ['kind', 'lang', 'headline', 'summary', 'strengths', 'closing']) form().elements[k].value = report[k] ?? '';
  renderFiles();
  renderKind();
  renderStats();
  renderMail();
  form().hidden = false;
  $('[data-status]').hidden = true;
  renderAi();
  renderClips();
}

// ---------- collect ----------
function collect() {
  const items = [...document.querySelectorAll('[data-item]')].map((el) =>
    Object.fromEntries([...el.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.type === 'checkbox' ? i.checked : i.value])));
  const weeks = [...document.querySelectorAll('[data-week]')].map((el) =>
    Object.fromEntries([...el.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.value])));
  const scores = Object.fromEntries([...document.querySelectorAll('[data-area]')].map((el) => [el.dataset.area, {
    score: el.querySelector('[data-score]').value, note: el.querySelector('[data-note]').value,
    shots: Object.fromEntries([...el.querySelectorAll('[data-shot]')].map((x) => [x.dataset.shot,
      { score: x.querySelector('[data-shot-score]').value, note: x.querySelector('[data-shot-note]').value }])),
  }]));
  return {
    kind: val('kind'), lang: val('lang'), headline: val('headline'), summary: val('summary'),
    strengths: val('strengths'), closing: val('closing'), videoFileId: val('videoFileId'), mediaFileId: val('mediaFileId'),
    stats: [...document.querySelectorAll('[data-stat]')].map((el) => { const [label, value] = el.querySelectorAll('input'); return { label: label.value, value: value.value }; }),
    items, weeks, scores, shotRatings: [...document.querySelectorAll('[data-rate]')].map((x) => ({ shot: x.dataset.rate, score: x.value })),
    showBreakdown: document.querySelector('[data-show-bd]') ? document.querySelector('[data-show-bd]').checked : report.showBreakdown === true,
    voiceLines: document.querySelector('[data-voice-line]') ? [...document.querySelectorAll('[data-voice-line]')].map((t) => t.value.trim()) : undefined,
  };
}

async function save() {
  const r = await api('PUT', '', collect());
  report = r.report;
  dirty = false;
  $('[data-saved]').textContent = `Saved ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

// ---------- events ----------
const tickDrill = (box, on) => { box.querySelector('[data-k=drillOk]').checked = on; };
form().addEventListener('input', (e) => {
  dirty = true;
  // Navid writes or changes a drill himself: that is his choice, so it is ticked. Emptied: nothing to show.
  if (e.target.matches('[data-k=drillName], [data-k=drillHow]')) { const box = e.target.closest('[data-item]'); tickDrill(box, Boolean(box.querySelector('[data-k=drillName]').value.trim() || box.querySelector('[data-k=drillHow]').value.trim())); }
  $('[data-saved]').textContent = 'Unsaved changes';
  const area = e.target.closest('[data-area]');
  if (area && e.target.matches('[data-shot-score]')) { // show the live shot average as the area's placeholder
    const vals = [...area.querySelectorAll('[data-shot-score]')].map((i) => Number(i.value)).filter((n) => n >= 1 && n <= 10);
    area.querySelector('[data-score]').placeholder = vals.length ? String(Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10) : '–';
    area.querySelector('[data-shot-count]').textContent = vals.length ? `${vals.length} scored` : 'score only what you saw';
  }
});
form().addEventListener('change', (e) => {
  if (e.target.matches('[data-k=shot]')) {
    const box = e.target.closest('[data-item]');
    box.querySelector('[data-mistakes]').innerHTML = mistakeButtons(e.target.value, box.dataset.item);
    box.querySelector('[data-drill]').innerHTML = drillOptions(box.querySelector('[data-k=drillName]').value, e.target.value);
    renderRatings();
  }
  if (e.target.name === 'kind') {
    report = { ...report, ...collect() }; // keep what's typed while switching
    renderKind();
  }
  if (e.target.matches('[data-drill]')) {
    const d = findDrill(e.target.value);
    const box = e.target.closest('[data-item]');
    if (d) { box.querySelector('[data-k=drillName]').value = d.name; box.querySelector('[data-k=drillHow]').value = d.how; box.querySelector('[data-k=machine]').value = hasMachine(d.name) ? d.name : ''; tickDrill(box, true); }
  }
});
form().addEventListener('click', (e) => {
  const b = e.target.closest('[data-mistake]');
  if (!b) return;
  const box = b.closest('[data-item]');
  const set = (k, v) => { box.querySelector(`[data-k=${k}]`).value = v; };
  const [mistake, cue, drill] = MISTAKES[box.querySelector('[data-k=shot]').value][Number(b.dataset.mistake)];
  if (box.querySelector('[data-k=fix]').value.trim() && !confirm('This replaces the error, the fix and the drill of this box. Continue?')) return;
  set('title', mistake); set('fix', cue); set('drillName', drill); set('drillHow', findDrill(drill)?.how ?? ''); set('machine', hasMachine(drill) ? drill : '');
  box.querySelector('[data-drill]').value = drill;
  tickDrill(box, false); // filled in by the button, not chosen: Navid ticks it
  dirty = true;
  $('[data-saved]').textContent = 'Unsaved changes';
});
form().addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await save(); toast('Draft saved ✅'); } catch (err) { toast(esc(err.message)); }
});
$('[data-preview]').addEventListener('click', async () => { if (dirty) await save().catch(() => {}); });

// ---------- the finished video and the email ----------
let mailTimer = null;
function renderMail() {
  const m = report.mail, box = $('[data-mail-status]');
  const at = m?.at ? new Date(m.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  box.hidden = !m;
  box.textContent = !m ? '' : m.status === 'sent' ? `✅ Email sent ${at}${m.video ? ' with the video' : ', without a video'}.` : m.status === 'failed' ? `⚠️ The email was not sent: ${m.error}` : 'Sending the email with the video…';
  $('[data-send]').hidden = report.status !== 'published' || !player.email;
  clearTimeout(mailTimer);
  if (['queued', 'sending'].includes(m?.status) && Date.now() - Date.parse(m.at) < 16 * 60e3) mailTimer = setTimeout(pollMail, 5000);
}
async function pollMail() {
  try { report.mail = (await api('GET')).report.mail; } catch { /* next time */ }
  renderMail();
  if (['sent', 'failed'].includes(report.mail?.status)) toast(esc($('[data-mail-status]').textContent), 12000);
}
$('[data-video-up]').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > MAX_MAIL_VIDEO) return toast(`This video is ${(file.size / 1e6).toFixed(1)} MB. An email takes 18 MB at most.`, 12000);
  if (file.size > SAFE_MAIL_VIDEO && !confirm(`This video is ${(file.size / 1e6).toFixed(1)} MB. Some mailboxes refuse more than 14 MB. Use it anyway?`)) return;
  const bar = $('[data-video-progress]');
  try {
    bar.hidden = false;
    const { url, name } = await api('POST', '/video', { size: file.size, type: file.type });
    await uploadFile(url, file, (n) => { bar.firstElementChild.style.width = `${Math.min(100, (n / file.size) * 100)}%`; });
    files = (await api('GET')).files;
    const mine = files.find((f) => f.name === name);
    if (!mine) throw new Error('The video is uploaded, but not in the list yet. Open this page again in a minute.');
    $('[name=mediaFileId]').innerHTML = fileOptions('media', mine.id);
    await save();
    toast('Video ready for the email ✅');
  } catch (err) { toast(esc(err.message), 12000); } finally { bar.hidden = true; }
});
// The report Claude wrote in the chat: { ref, lang, headline, summary, strengths, items, shotRatings, stats, closing, … }
$('[data-import]').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const given = JSON.parse(await file.text());
    if (String(given.ref ?? '').toUpperCase() !== ref) return toast(`This file is for order ${esc(given.ref || '(no number)')}, this page is ${esc(ref)}.`, 12000);
    if ((report.headline || report.items?.some((i) => i.title)) && !confirm('This replaces what is in the report now. Continue?')) return;
    const body = Object.fromEntries(['kind', 'lang', 'headline', 'summary', 'strengths', 'closing', 'items', 'shotRatings', 'stats', 'scores', 'weeks'].filter((k) => k in given).map((k) => [k, given[k]]));
    if (Array.isArray(body.items)) body.items = body.items.map((i) => ({ ...i, drillOk: false })); // Navid ticks the drills himself
    $('[data-ratings]').innerHTML = ''; // the ratings of the file, not the ones on screen
    render({ ...page, files, report: (await api('PUT', '', body)).report });
    dirty = false;
    toast('Report filled in ✅ Check it before you publish.');
  } catch (err) { toast(err instanceof SyntaxError ? 'This is not a report file.' : esc(err.message), 12000); }
});
$('[data-send]').addEventListener('click', async () => {
  const video = val('mediaFileId');
  if (!confirm(`Send the email to ${player.email} again, ${video ? 'with the video' : 'WITHOUT a video'}?`)) return;
  try {
    if (dirty) return toast('You changed something. Press “Update the report” first, then send.', 9000);
    await api('POST', '/send');
    report.mail = { status: 'queued', at: new Date().toISOString() };
    renderMail();
  } catch (err) { toast(esc(err.message)); }
});
$('[data-publish]').addEventListener('click', async () => {
  const first = !report.publishedAt, video = val('mediaFileId');
  const hidden = collect().items.map((i, n) => (i.title && (i.drillName || i.drillHow) && !showsDrill(i) ? n + 1 : 0)).filter(Boolean);
  if (hidden.length && !confirm(`The drill of number ${hidden.join(', ')} is not ticked, so the player does not see it. Continue?`)) return;
  if (!confirm(!first ? 'Update the report page and the PDF? No email is sent.'
    : !player.email ? 'Publish this report? This order has no email address, so nothing is sent.'
      : `Publish this report and send the email to ${player.email} now, ${video ? 'with the finished video' : 'WITHOUT a video'}?`)) return;
  try {
    const r = await api('POST', '/publish', collect());
    report = { ...r.report, mail: r.mailed ? { status: 'queued', at: new Date().toISOString() } : report.mail };
    dirty = false;
    toast(`${first ? 'Published' : 'Updated'} ✅ ${r.profile === 'check' ? '⚠️ This phone number already has a profile with another email: check it on the admin page · ' : ''}<a href="${esc(r.url)}" target="_blank" rel="noopener">Open report ↗</a> · <a href="${esc(r.whatsapp)}" target="_blank" rel="noopener">Tell them on WhatsApp ↗</a> · The PDF is ready in about a minute`, 600000);
    $('[data-publish]').textContent = 'Update the report ↗';
    renderMail();
  } catch (err) { toast(esc(err.message)); }
});
addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-use-moment]');
  if (!b) return;
  const m = (report.ai?.moments ?? []).find((x) => String(x.id) === b.dataset.useMoment);
  const box = document.querySelector(`[data-item="${b.dataset.fix}"]`);
  if (!m || !box) return;
  box.querySelector('[data-k=time]').value = m.time;
  if (m.video && box.querySelector('[data-k=videoFileId]')) box.querySelector('[data-k=videoFileId]').value = m.video;
  box.querySelector('[data-k=clipStart]').value = '';
  box.querySelector('[data-k=confirmed]').checked = false;
  const detail = box.querySelector('[data-k=detail]');
  detail.value = m.what_happens;
  dirty = true;
  $('[data-saved]').textContent = 'Unsaved changes';
  toast(`Fix ${Number(b.dataset.fix) + 1} now uses ${esc(m.time)}. Update its title, fix and drill if needed, then Save.`);
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-recheck]')) return;
  try {
    await save();
    const r = await api('POST', '/check');
    report = { ...report, ai: r.report.ai };
    renderAi();
  } catch (err) { toast(esc(err.message)); }
});

$('[data-clips-run]').addEventListener('click', async () => {
  const unchecked = [...document.querySelectorAll('[data-item]')].filter((el) => el.querySelector('[data-k=title]').value && !el.querySelector('[data-k=confirmed]').checked).length;
  if (unchecked && !confirm(`${unchecked} fix${unchecked > 1 ? 'es are' : ' is'} not ticked as checked yet. Make the clip anyway?`)) return;
  try {
    await save(); // use the times as they are on screen now
    const r = await api('POST', '/clips');
    report = { ...report, clips: r.report.clips };
    renderClips();
  } catch (err) { toast(esc(err.message)); }
});

$('[data-ai-run]').addEventListener('click', async () => {
  const hasContent = report.headline || report.items?.some((i) => i.title);
  if (hasContent && !confirm('The AI draft will replace what’s in this report now. Continue?')) return;
  try {
    if (val('videoFileId') && val('videoFileId') !== report.videoFileId) await save(); // analyse the video picked above
    const r = await api('POST', '/ai');
    report = { ...report, ai: r.report.ai };
    renderAi();
  } catch (err) { toast(esc(err.message)); }
});

// ---------- boot ----------
if (!password) location.href = '/admin';
else if (!ref) $('[data-status]').textContent = 'No upload selected — open a report from the admin page.';
else api('GET').then(render).catch((err) => { $('[data-status]').textContent = err.message; });

// "Compare with a pro": this fix's moment next to a pro shot of the same kind (shot from the AI moment
// at that time, else guessed from the fix title)
function shotFor(time, title, video) {
  const m = (report.ai?.moments ?? []).find((x) => x.time === time && (!x.video || !video || x.video === video) && x.shot && x.shot !== 'none');
  if (m) return m.shot;
  const t = String(title ?? '').toLowerCase();
  const hit = SHOTS.find((s) => t.includes(s.id.replace(/_/g, ' ')) || t.includes(s.en.toLowerCase().split(/[ (:]/)[0]));
  return hit?.id ?? '';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-compare-pro]');
  if (!b) return;
  const box = b.closest('[data-item]');
  const time = box.querySelector('[data-k=time]').value.trim();
  if (!time) { toast('Give this fix a time first.'); return; }
  const video = box.querySelector('[data-k=videoFileId]')?.value ?? '';
  const shot = shotFor(time, box.querySelector('[data-k=title]').value, video);
  window.open(`/admin/compare?ref=${encodeURIComponent(report.ref)}&t=${encodeURIComponent(time)}${video ? `&v=${encodeURIComponent(video)}` : ''}${shot ? `&shot=${encodeURIComponent(shot)}` : ''}`, '_blank', 'noopener');
});
