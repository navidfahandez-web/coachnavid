// Order page: 1. details and video (each file goes straight to Google Drive in chunks,
// resumable, with a progress bar)  2. payment on Ziina  3. confirmation.
import { applyStatic, getLang, setLang, t } from './i18n.js';
import { ANALYSIS, currentPlan } from './config.js';
import { renderContacts } from './contact.js';
import { getSetup, setSetup } from './setup.js';
import { LANGUAGES } from '../../shared/languages.js';
import { MACHINE_ON } from '../../shared/machine.js';
import { SHOT_GROUPS, isShot, shotFull } from '../../shared/shots.js';
import { uploadFile } from './drive-upload.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function api(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong'), { code: data.code });
  return data;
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

// The private link from the two-week email (?again=…): the same shot again for less
let again = new URLSearchParams(location.search).get('again') ?? '';
// The loyalty reward from the player profile (#reward=…: the part after # never leaves the browser by itself)
const reward = new URLSearchParams(location.hash.slice(1)).get('reward') ?? '';
let offer = null, againGone = false;
$('[data-machine-field]').hidden = !MACHINE_ON;
async function loadOffer() {
  if (!again && !reward) return;
  try {
    offer = await api('/api/uploads/offer', again ? { again } : { reward });
    for (const k of ['dominantEye', 'model', 'language', 'machine']) if (offer[k]) $(`[name=${k}]`).value = offer[k];
    if (offer.shot && !$('[name=shot]').value) $('[name=shot]').value = offer.shot;
  } catch (err) { if (['again', 'reward'].includes(err.code)) againGone = true; else throw err; }
}

// Shot Improvement = one shot, one video, up to 5 minutes
const QUICK_SECONDS = 5 * 60 + 15; // a little room for phones that round up
const isQuick = () => $('[name=plan]').value === 'quick';
const shots = () => (isQuick() ? Number($('[name=shots]').value) : 1);
function showLimits() {
  const hint = $('[data-files-hint]');
  hint.textContent = isQuick() ? t(shots() > 1 ? 'up.packHint' : 'up.quickHint', { n: shots() }) : t('up.filesHint');
  $('[name=files]').multiple = !isQuick() || shots() > 1;
  $('[data-shots]').hidden = !isQuick();
  $('[name=shots]').disabled = !isQuick();
  const { price, packs } = currentPlan('quick');
  if (offer) { // the same shot again: fixed plan, fixed number of shots, lower price
    $('[name=plan]').value = 'quick';
    $('[name=shots]').value = String(offer.shots);
  }
  for (const s of ['plan', 'shots']) for (const o of $(`[name=${s}]`).options) o.disabled = Boolean(offer) && !o.selected;
  for (const o of $('[name=shots]').options) o.textContent = `${t(`va.pack.${o.value}`)} · AED ${packs?.[o.value]?.price ?? price}`;
  if (offer) $('[name=shots]').selectedOptions[0].textContent = `${t(`va.pack.${offer.shots}`)} · AED ${offer.price}`;
  const note = $('[data-again]');
  const kind = again ? 'up.again' : 'up.reward';
  note.hidden = !offer && !againGone;
  note.textContent = offer ? t(reward && !again && offer.price === 0 ? 'up.reward.free' : kind, offer) : againGone ? t(`${kind}.gone`) : '';
  $('[data-shot]').hidden = !isQuick() || shots() > 1; // with a pack they say it in the message
  $('[data-upload-form] button[type=submit]').textContent = t(offer?.price === 0 ? 'up.submitFree' : 'up.submit');
}
function renderShots() {
  const el = $('[name=shot]'), now = el.value, lang = getLang();
  el.replaceChildren(new Option(t('up.shot.any'), ''), ...SHOT_GROUPS.map((a) => {
    const g = document.createElement('optgroup');
    g.label = a[lang] ?? a.en;
    g.append(...a.shots.map((s) => new Option(shotFull(s.id, lang), s.id)));
    return g;
  }));
  el.value = now;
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
$('[name=shots]').addEventListener('change', showLimits);

$('[data-upload-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const files = [...$('[name=files]').files];
  const err = $('[data-upload-error]');
  err.hidden = true;
  if (!files.length) { err.textContent = t('up.err.nofile'); err.hidden = false; return; }
  if (isQuick()) {
    const long = (await Promise.all(files.map(videoLength))).some((s) => s > QUICK_SECONDS);
    const problem = files.length !== shots() ? (shots() > 1 ? 'up.err.packFiles' : 'up.err.quickFiles') : long ? 'up.err.quickLong' : null;
    if (problem) { err.textContent = t(problem, { n: shots() }); err.hidden = false; return; }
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
    const { uploadId } = await api('/api/uploads/start', {
      firstName: f.firstName, lastName: f.lastName, phone: f.phone, email: f.email, plan: f.plan,
      shots: shots(), site: getLang(), dominantEye: f.dominantEye, model: f.model, language: f.language, notes: f.notes, company: f.company,
      machine: f.machine, shot: shots() === 1 ? f.shot : '', ...(offer ? (again ? { again } : { reward }) : {}),
      consentAI: Boolean(f.consentAI), consentPromo: Boolean(f.consentPromo),
    });
    for (const file of files) {
      const { url } = await api('/api/uploads/session', { uploadId, name: file.name, size: file.size, type: file.type || 'video/mp4' });
      await uploadFile(url, file, show);
      done += file.size;
      show(0);
    }
    const order = await api('/api/uploads/done', { uploadId });
    removeEventListener('beforeunload', guard);
    showOrder(uploadId, order);
    scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    removeEventListener('beforeunload', guard);
    const key = { name: 'up.err.name', phone: 'up.err.phone', email: 'up.err.email', plan: 'up.err.plan', size: 'up.err.size', type: 'up.err.type', drive: 'up.err.drive', again: 'up.again.gone', reward: 'up.reward.gone', rewardWho: 'up.err.rewardWho' }[error.code];
    err.textContent = key ? t(key) : `${t('up.err.generic')} (${error.message})`;
    err.hidden = false;
    setBusy(false);
  }
});

// ---------- payment and confirmation ----------
// An order that is not paid yet is remembered in this browser, so it can be finished after
// closing the page. The payment page also brings the customer back with ?order=…
const OPEN = 'cn-open-order';
const remember = (id) => { try { if (id) localStorage.setItem(OPEN, id); else localStorage.removeItem(OPEN); } catch { /* private mode */ } };
let current = null; // { id, ...order }

function showOrder(id, order) {
  current = { id, ...order };
  remember(order.payment === 'waiting' ? id : null);
  renderOrder();
}

function renderOrder() {
  if (!current) return;
  const o = current;
  const waiting = o.payment === 'waiting';
  $('[data-upload-form]').hidden = true;
  $('.upload__lede').hidden = true;
  $('.upload h1').hidden = true;
  $('[data-upload-pay]').hidden = !waiting;
  $('[data-upload-done]').hidden = waiting;
  [...$('[data-order-steps]').children].forEach((li, i) => {
    if (i === (waiting ? 1 : 2)) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  if (waiting) {
    $('[data-pay-item]').textContent = o.item;
    $('[data-pay-amount]').textContent = `AED ${o.amount}`;
    $('[data-pay-ref]').textContent = o.ref;
    $('[data-pay-text]').textContent = t(o.checked ? 'up.payChecked' : 'up.payLink', { price: o.amount });
    $('[data-pay-link]').href = o.pay;
    $('[data-pay-link]').target = o.checked ? '' : '_blank'; // our own payment page comes back here by itself
    return;
  }
  $('[data-done-title]').textContent = t(o.payment === 'paid' && o.amount !== 0 ? 'up.paidTitle' : 'up.doneTitle');
  $('[data-done-ref]').textContent = o.ref;
  $('[data-done-text]').textContent = `${t(o.amount === 0 ? 'up.done.free' : `up.done.${o.payment}`)} ${t(o.plan === 'quick' ? 'up.doneQuick' : 'up.doneText')}`;
}

$('[data-pay-done]').addEventListener('click', async (e) => {
  const err = $('[data-pay-error]');
  err.hidden = true;
  e.target.disabled = true;
  try {
    // With a payment page made for this order Ziina tells us; with a fixed link Navid checks it
    const order = await api(current.checked ? '/api/uploads/order' : '/api/uploads/paid', { uploadId: current.id });
    showOrder(current.id, order);
    if (order.payment === 'waiting') { err.textContent = t('up.err.notPaid'); err.hidden = false; }
  } catch (error) {
    err.textContent = `${t('up.err.order')} (${error.message})`;
    err.hidden = false;
  }
  e.target.disabled = false;
});

async function resumeOrder() {
  const back = new URLSearchParams(location.search).get('order');
  if (back) history.replaceState(null, '', location.pathname); // keep the private order key out of the address bar
  let id = back;
  try { id ||= localStorage.getItem(OPEN); } catch { /* private mode */ }
  if (!id) return;
  try {
    let order = await api('/api/uploads/order', { uploadId: id });
    // Just back from paying: Ziina can need a few seconds
    for (let i = 0; back && order.payment === 'waiting' && i < 2; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      order = await api('/api/uploads/order', { uploadId: id });
    }
    showOrder(id, order);
    if (back && order.payment === 'waiting') { $('[data-pay-error]').textContent = t('up.err.notPaid'); $('[data-pay-error]').hidden = false; }
  } catch {
    if (!back) remember(null); // too old or gone: start a new order
  }
}

function render() {
  applyStatic();
  renderShots();
  renderOrder();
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
  if (!option) continue; // no upload form for this product yet (Match Situations)
  option.textContent = p.packs ? p.name : `${p.name} · AED ${p.price}`;
  // Not open yet: only for people Navid sends a direct link to (/upload?plan=match)
  if (p.status === 'soon' && new URLSearchParams(location.search).get('plan') !== key) option.remove();
}

// Preselect the plan from ?plan=match
const plan = new URLSearchParams(location.search).get('plan');
if (plan && $(`[name=plan] option[value="${CSS.escape(plan)}"]`)) $('[name=plan]').value = plan;
const wanted = new URLSearchParams(location.search).get('shots');
if (['1', '2', '3'].includes(wanted)) $('[name=shots]').value = wanted;
render();
const shot = new URLSearchParams(location.search).get('shot'); // from a locked shot on the player profile
if (isShot(shot)) { $('[name=plan]').value = 'quick'; $('[name=shot]').value = shot; showLimits(); }
if (again || reward) loadOffer().catch(() => { againGone = true; }).finally(showLimits);
else resumeOrder();
