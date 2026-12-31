// Video upload page: creates the student's Drive folder, then uploads each file
// straight to Google Drive in chunks (resumable, with a progress bar).
import { applyStatic, getLang, setLang, t } from './i18n.js';
import { ANALYSIS, currentPlan } from './config.js';
import { renderContacts } from './contact.js';
import { getSetup, setSetup } from './setup.js';
import { LANGUAGES } from '../../shared/languages.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const CHUNK = 16 * 1024 * 1024; // multiple of 256 KB, as Google requires

async function api(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong'), { code: data.code });
  return data;
}

// PUT one chunk; resolves with the XHR so we can read the status.
function putChunk(url, blob, start, total, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    if (blob) xhr.setRequestHeader('Content-Range', `bytes ${start}-${start + blob.size - 1}/${total}`);
    else xhr.setRequestHeader('Content-Range', `bytes */${total}`); // "how much do you have?"
    xhr.upload.onprogress = (e) => onProgress?.(e.loaded);
    xhr.onload = () => resolve(xhr);
    xhr.onerror = () => reject(new Error('network'));
    xhr.send(blob ?? null);
  });
}

const nextOffset = (xhr, fallback) => {
  const range = xhr.getResponseHeader('Range'); // e.g. "bytes=0-16777215"
  return range ? Number(range.split('-')[1]) + 1 : fallback;
};

async function uploadFile(url, file, onProgress) {
  let offset = 0;
  let failures = 0;
  while (offset < file.size) {
    const end = Math.min(offset + CHUNK, file.size);
    try {
      const xhr = await putChunk(url, file.slice(offset, end), offset, file.size, (n) => onProgress(offset + n));
      if (xhr.status === 200 || xhr.status === 201) return;
      if (xhr.status === 308) { offset = nextOffset(xhr, end); failures = 0; continue; }
      if (xhr.status >= 500) throw new Error('server');
      throw new Error(`Upload failed (${xhr.status})`);
    } catch (err) {
      if (++failures > 6 || !/network|server/.test(err.message)) throw err;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** failures)); // back off, then ask Google where we are
      const xhr = await putChunk(url, null, 0, file.size).catch(() => null);
      if (xhr?.status === 200 || xhr?.status === 201) return;
      if (xhr?.status === 308) offset = nextOffset(xhr, 0);
    }
  }
}

const fmtSize = (b) => (b > 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1024 ** 2))} MB`);

function renderFiles() {
  const files = [...$('[name=files]').files];
  $('[data-file-list]').innerHTML = files.map((f) => `<li>🎬 ${esc(f.name)} <small>${fmtSize(f.size)}</small></li>`).join('');
}

function setBusy(on) {
  $('[data-upload-form] button[type=submit]').disabled = on;
  $('[data-upload-form]').classList.toggle('is-busy', on);
}

$('[name=files]').addEventListener('change', renderFiles);

// Shot Improvement = one shot, one video, up to 5 minutes
const QUICK_SECONDS = 5 * 60 + 15; // a little room for phones that round up
const isQuick = () => $('[name=plan]').value === 'quick';
function showLimits() {
  const hint = $('[data-files-hint]');
  hint.dataset.i18n = isQuick() ? 'up.quickHint' : 'up.filesHint';
  hint.textContent = t(hint.dataset.i18n);
  $('[name=files]').multiple = !isQuick();
}
// Length in seconds, or null when this browser can't read the video (then we let it through)
function videoLength(file) {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    const url = URL.createObjectURL(file);
    const end = (n) => { clearTimeout(timer); URL.revokeObjectURL(url); resolve(n); };
    const timer = setTimeout(() => end(null), 6000);
    v.preload = 'metadata';
    v.onloadedmetadata = () => end(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => end(null);
    v.src = url;
  });
}
$('[name=plan]').addEventListener('change', showLimits);

$('[data-upload-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const files = [...$('[name=files]').files];
  const err = $('[data-upload-error]');
  err.hidden = true;
  if (!files.length) { err.textContent = t('up.err.nofile'); err.hidden = false; return; }
  if (isQuick()) {
    const problem = files.length > 1 ? 'up.err.quickFiles' : (await videoLength(files[0])) > QUICK_SECONDS ? 'up.err.quickLong' : null;
    if (problem) { err.textContent = t(problem); err.hidden = false; return; }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) { err.textContent = t('up.err.email'); err.hidden = false; $('[name=email]').focus(); return; }
  if (!f.dominantEye) { err.textContent = t('up.err.eye'); err.hidden = false; $('.eye-help').open = true; $('[name=dominantEye]').focus(); return; }
  if (!f.consentAI) { err.textContent = t('up.err.consent'); err.hidden = false; return; }

  setBusy(true);
  const bar = $('[data-progress]');
  const label = $('[data-progress-label]');
  bar.hidden = false;
  const total = files.reduce((s, x) => s + x.size, 0);
  let done = 0;
  const show = (n) => {
    const pct = Math.min(100, Math.round(((done + n) / total) * 100));
    bar.querySelector('i').style.width = `${pct}%`;
    label.textContent = `${t('up.uploading')} ${pct}% · ${fmtSize(done + n)} / ${fmtSize(total)}`;
  };
  // Leaving the page would stop the upload
  const guard = (ev) => { ev.preventDefault(); ev.returnValue = ''; };
  addEventListener('beforeunload', guard);

  try {
    const { uploadId, ref } = await api('/api/uploads/start', {
      firstName: f.firstName, lastName: f.lastName, phone: f.phone, email: f.email, plan: f.plan,
      paymentRef: f.paymentRef, dominantEye: f.dominantEye, model: f.model, language: f.language, notes: f.notes, company: f.company,
      consentAI: Boolean(f.consentAI), consentPromo: Boolean(f.consentPromo),
    });
    for (const file of files) {
      const { url } = await api('/api/uploads/session', { uploadId, name: file.name, size: file.size, type: file.type || 'video/mp4' });
      await uploadFile(url, file, show);
      done += file.size;
      show(0);
    }
    await api('/api/uploads/done', { uploadId });
    removeEventListener('beforeunload', guard);
    $('[data-upload-form]').hidden = true;
    $('[data-upload-done]').hidden = false;
    $('[data-done-ref]').textContent = ref;
    $('[data-done-text]').dataset.i18n = isQuick() ? 'up.doneQuick' : 'up.doneText';
    $('[data-done-text]').textContent = t($('[data-done-text]').dataset.i18n);
  } catch (error) {
    removeEventListener('beforeunload', guard);
    const key = { name: 'up.err.name', phone: 'up.err.phone', email: 'up.err.email', plan: 'up.err.plan', size: 'up.err.size', type: 'up.err.type', drive: 'up.err.drive' }[error.code];
    err.textContent = key ? t(key) : `${t('up.err.generic')} (${error.message})`;
    err.hidden = false;
    setBusy(false);
  }
});

function render() {
  applyStatic();
  showLimits();
  document.title = t('up.meta');
  renderFallback();
}

// The WhatsApp and email links carry the message of the chosen analysis.
function renderFallback() {
  const key = `msg.send.${$('[name=plan]').value || 'any'}`;
  $('.form__fine [data-wa^="msg.send"]').dataset.wa = key;
  $('.form__fine [data-mail]').dataset.mail = key;
  renderContacts();
}
$('[name=plan]').addEventListener('change', renderFallback);

// Eye and comparison chosen on the homepage are already filled in here
const chosen = getSetup();
if (chosen.eye) $('[name=dominantEye]').value = chosen.eye;
if (chosen.model) $('[name=model]').value = chosen.model;
$('[name=language]').append(...Object.entries(LANGUAGES).map(([id, l]) => new Option(l.own, id)));
$('[name=language]').value = LANGUAGES[chosen.language] ? chosen.language : getLang();
$('[name=language]').addEventListener('change', (e) => { setSetup({ language: e.target.value }); renderContacts(); });
$('[name=dominantEye]').addEventListener('change', (e) => { setSetup({ eye: e.target.value }); renderContacts(); });
$('[name=model]').addEventListener('change', (e) => { setSetup({ model: e.target.value }); renderContacts(); });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  setLang(b.dataset.lang);
  if (!getSetup().language) $('[name=language]').value = getLang(); // until they choose one themselves
  render();
});

// Names and today's prices come from config.js
for (const key of Object.keys(ANALYSIS)) {
  const p = currentPlan(key);
  const option = $(`[name=plan] option[value="${key}"]`);
  option.textContent = `${p.name} · AED ${[p, ...Object.values(p.packs ?? {})].map((x) => x.price).join(' / ')}`;
  // Not open yet: only for people Navid sends a direct link to (/upload?plan=match)
  if (p.status === 'soon' && new URLSearchParams(location.search).get('plan') !== key) option.remove();
}

// Preselect the plan from ?plan=match
const plan = new URLSearchParams(location.search).get('plan');
if (plan && $(`[name=plan] option[value="${CSS.escape(plan)}"]`)) $('[name=plan]').value = plan;
render();
