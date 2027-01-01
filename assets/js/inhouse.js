// /admin/inhouse: In-house video analysis. Players by name → their videos → a chat with Claude per video,
// with every finished video to send from the phone or download.
import { request } from './api.js';
import { uploadFile } from './drive-upload.js';
import { LANGUAGES } from '../../shared/languages.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const day = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
let password = '';
try { password = sessionStorage.getItem('navid-admin-key') || localStorage.getItem('navid-admin-key') || ''; } catch { /* blocked */ }
const headers = { 'x-admin-key': password };
const API = '/api/admin/inhouse';
const post = (path, body) => request(path, { method: 'POST', headers, body: JSON.stringify(body) });
const query = new URLSearchParams(location.search);
const show = (view) => document.querySelectorAll('[data-view]').forEach((x) => { x.hidden = x.dataset.view !== view; });
const fail = (el, text) => { el.textContent = text ?? ''; el.hidden = !text; };
const bar = (el, pct) => { el.hidden = pct === null; $('i', el).style.width = `${pct ?? 0}%`; };
const loading = async (button, job, errorEl) => {
  button.disabled = true;
  fail(errorEl);
  try { await job(); } catch (err) { fail(errorEl, err.message); }
  button.disabled = false;
};

// ---------- players ----------
function showPlayers(players) {
  show('players');
  $('[data-players]').innerHTML = players.length ? players.map((p) => `<a class="adm-box ih__player" href="?player=${esc(p.id)}"><b>${esc(p.name)}</b><small>${p.videos.length} video${p.videos.length === 1 ? '' : 's'}</small></a>`).join('') : '<p class="note">No players yet. Add the first one above.</p>';
}
$('[data-add-player]').addEventListener('submit', (e) => {
  e.preventDefault();
  loading($('button', e.target), async () => {
    const { player } = await post(API, { action: 'player', name: e.target.elements.name.value });
    location.href = `?player=${player.id}`;
  }, $('[data-error]'));
});

// ---------- one player ----------
const upload = $('[data-upload]');
upload.elements.language.append(...Object.entries(LANGUAGES).map(([id, l]) => new Option(l.en, id)));
upload.elements.language.value = 'en';
function showPlayer(p) {
  show('player');
  document.title = `${p.name} · In-house video analysis`;
  $('[data-player-name]').textContent = p.name;
  $('[data-videos]').innerHTML = p.videos.length ? p.videos.map((v) => `<li><a class="adm-box" href="?ref=${esc(v.ref)}"><b>${esc(day(v.at))}</b><span>${esc(v.notes || 'Open the video')}</span></a></li>`).join('') : '<li class="note">No videos yet.</li>';
}

// Length in seconds, or null when this browser can't read the video
const videoLength = (file) => new Promise((resolve) => {
  const v = document.createElement('video');
  const url = URL.createObjectURL(file);
  const end = (n) => { clearTimeout(t); URL.revokeObjectURL(url); resolve(n); };
  const t = setTimeout(() => end(null), 6000);
  v.preload = 'metadata';
  v.onloadedmetadata = () => end(Number.isFinite(v.duration) ? v.duration : null);
  v.onerror = () => end(null);
  v.src = url;
});

upload.addEventListener('submit', (e) => {
  e.preventDefault();
  loading($('[type=submit]', upload), async () => {
    const file = upload.elements.file.files[0];
    if (!file) throw new Error('Choose a video first.');
    const text = upload.elements.text.value.trim();
    const step = $('[data-upload-step]');
    const guard = (ev) => { ev.preventDefault(); ev.returnValue = ''; }; // leaving the page would stop the upload
    addEventListener('beforeunload', guard);
    try {
      const seconds = await videoLength(file);
      const long = seconds ? seconds > 315 : file.size > 400e6; // up to 5 minutes = one shot or a training, longer = a match
      const type = file.type || 'video/mp4';
      const { uploadId, ref } = await post('/api/admin/uploads', { action: 'inhouse', playerId: query.get('player'), plan: long ? 'match' : 'quick', seconds, language: upload.elements.language.value, notes: text });
      const { url } = await post('/api/uploads/session', { uploadId, name: file.name, size: file.size, type });
      await uploadFile(url, file, (n) => { const p = Math.min(100, Math.round((n / file.size) * 100)); bar($('[data-bar]'), p); step.textContent = `Uploading ${p}%. Keep this page open.`; });
      await post('/api/uploads/done', { uploadId });
      removeEventListener('beforeunload', guard);
      await post(API, { action: 'ask', ref, text }).catch(() => {}); // if this fails, the video page has a button to start
      location.href = `?ref=${ref}`;
    } finally {
      removeEventListener('beforeunload', guard);
      bar($('[data-bar]'), null);
      step.textContent = '';
    }
  }, $('[data-error]'));
});

// ---------- one video ----------
const ref = query.get('ref');
const files = new Map(); // result number → File, ready to send
let video = null;
let timer = null;
let shown = '';

async function load() {
  clearTimeout(timer);
  try {
    video = await request(`${API}?ref=${encodeURIComponent(ref)}`, { headers });
    showVideo();
    if (video.status === 'running') timer = setTimeout(load, 5000);
  } catch (err) {
    if (err.status && err.status < 500) { fail($('[data-error]'), err.message); return; }
    timer = setTimeout(load, 10000); // a short network problem: try again
  }
}

function showVideo() {
  show('video');
  const v = video;
  const busy = v.status === 'running';
  $('[data-back]').href = `?player=${v.playerId}`;
  $('[data-back]').textContent = `← ${v.name}`;
  $('[data-video-name]').textContent = v.name;
  $('[data-chat]').innerHTML = v.chat.map((m) => `<p class="ih__msg ih__msg--${m.from === 'navid' ? 'me' : 'claude'}"><small>${m.from === 'navid' ? 'You' : 'Claude'} · ${esc(day(m.at))}</small>${esc(m.text)}${m.result ? `<br><b>🎬 Video ${m.result}</b>` : ''}</p>`).join('');
  $('[data-step]').textContent = busy ? `⏳ ${v.step} You can close this page and come back later.` : v.status === 'new' ? 'The video is in. Press “Send to Claude” to start.' : '';
  bar($('[data-work-bar]'), busy && v.progress !== undefined ? v.progress : null);
  fail($('[data-work-error]'), v.status === 'failed' ? v.error : '');
  for (const b of document.querySelectorAll('[data-ask] button')) b.disabled = busy;
  const now = v.results.map((x) => x.n).join();
  if (now === shown) return; // keep a playing video as it is
  shown = now;
  $('[data-results]').innerHTML = [...v.results].reverse().map((x, i) => `<article class="adm-box ih__result" data-result="${x.n}">
    <h3>🎬 Video ${x.n} <small>${esc(day(x.at))} · ${x.seconds} s</small></h3>
    <p class="note">You asked: ${esc(x.ask || 'analyse this video')}</p>
    <video controls playsinline hidden></video>
    <p class="note" data-get>${i ? '' : 'Getting the video…'}</p>
    <div class="bk__actions">
      ${i ? '<button class="btn btn--ghost" type="button" data-open>▶ Show this video</button>' : ''}
      <button class="btn btn--lime" type="button" data-send hidden>📲 Send</button><a class="btn btn--ghost" data-save hidden>Download ↓</a>
    </div>
    <details><summary>The analysis behind it${x.analysedAt ? ` (${esc(day(x.analysedAt))})` : ''}</summary>${x.headline ? `<p><b>${esc(x.headline)}</b></p>` : ''}
      ${x.fixes.map((f) => `<p>${f.ok === true ? '✅' : f.ok === false ? '⚠️ doesn’t match:' : '•'} <b>${esc(f.time)} ${esc(f.title)}</b><br>${esc(f.detail)}<br><b>Fix:</b> ${esc(f.fix)}</p>`).join('')}</details>
  </article>`).join('');
  if (v.results.length) getVideo(v.results.at(-1).n);
}

// The whole file is fetched first: a phone can only send a file the page already has.
async function getVideo(n) {
  const x = video.results.find((y) => y.n === n);
  const card = $(`[data-result="${n}"]`);
  const note = $('[data-get]', card);
  try {
    if (!files.has(n)) {
      const parts = [];
      for (let from = 0; from < x.bytes;) {
        note.textContent = `Getting the video… ${Math.round((from / x.bytes) * 100)}%`;
        const res = await fetch(`${API}?ref=${encodeURIComponent(ref)}&result=${n}&from=${from}`, { headers });
        if (!res.ok) throw new Error(`The video didn’t load (${res.status}).`);
        const part = await res.blob();
        if (!part.size) throw new Error('The video didn’t load.');
        parts.push(part);
        from += part.size;
      }
      files.set(n, new File(parts, `${video.name.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'Player'} - Coach Navid ${n}.mp4`, { type: 'video/mp4' }));
    }
    const file = files.get(n);
    const url = URL.createObjectURL(file);
    Object.assign($('video', card), { src: url, hidden: false });
    Object.assign($('[data-save]', card), { href: url, download: file.name, hidden: false });
    $('[data-send]', card).hidden = !navigator.canShare?.({ files: [file] });
    $('[data-open]', card)?.remove();
    note.textContent = '';
  } catch (err) { note.textContent = `${err.message} Open the page again to retry.`; }
}

$('[data-results]').addEventListener('click', async (e) => {
  const n = Number(e.target.closest('[data-result]')?.dataset.result);
  if (e.target.closest('[data-open]')) { e.target.disabled = true; await getVideo(n); e.target.disabled = false; }
  if (e.target.closest('[data-send]')) {
    try { await navigator.share({ files: [files.get(n)] }); } catch (err) { if (err.name !== 'AbortError') $('[data-get]', e.target.closest('[data-result]')).textContent = 'Your phone didn’t open the send menu. Use Download instead.'; }
  }
});

const send = (again) => async () => {
  const box = $('[data-ask]').elements.text;
  await post(API, { action: 'ask', ref, text: box.value.trim(), again });
  box.value = '';
  await load();
};
$('[data-ask]').addEventListener('submit', (e) => { e.preventDefault(); loading($('[type=submit]', e.target), send(false), $('[data-work-error]')).then(showBusy); });
$('[data-again]').addEventListener('click', (e) => {
  if (confirm('Analyse the whole video again? This uses credits like the first time.')) loading(e.target, send(true), $('[data-work-error]')).then(showBusy);
});
const showBusy = () => { for (const b of document.querySelectorAll('[data-ask] button')) b.disabled = video?.status === 'running'; };

// ---------- start ----------
async function start() {
  if (ref) { await load(); return; }
  const { players } = await request(API, { headers });
  const id = query.get('player');
  const p = players.find((x) => x.id === id);
  if (id && !p) throw new Error('Player not found.');
  if (p) showPlayer(p); else showPlayers(players);
}
if (!password) location.href = '/admin';
else start().catch((err) => { if (err.status === 401) location.href = '/admin'; else fail($('[data-error]'), err.message); });
