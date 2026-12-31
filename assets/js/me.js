// "My profile": WhatsApp number + password → the player's private progress page.
// /me#set=<key> is the one-time link from Navid where the player chooses the password.
import { waLink } from './contact.js';
const $ = (s) => document.querySelector(s);
const KEY = 'cn-player';
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }

async function post(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

const loginForm = $('[data-step=login]');
const setupForm = $('[data-step=setup]');
const showError = (form, msg) => { const e = form.querySelector('[data-error]'); e.textContent = msg; e.hidden = !msg; };
const show = (el) => { for (const x of [$('[data-saved]'), loginForm, setupForm]) x.hidden = x !== el; };

$('[data-ask]').href = waLink('Hi Coach Navid! Please send me the link to choose the password for my player profile.');

function enter(r) {
  try { localStorage.setItem(KEY, JSON.stringify({ playerToken: r.playerToken, firstName: r.firstName })); } catch { /* fine — just won't be remembered */ }
  location.href = `/player/${r.playerToken}`;
}

// Runs one form: shows the error on the form, and stops double taps
function onSubmit(form, send) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError(form, '');
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try { enter(await send(form.elements)); } catch (err) { showError(form, err.message); btn.disabled = false; }
  });
  form.querySelector('[data-show]').addEventListener('change', (e) => {
    for (const name of ['password', 'again']) if (form.elements[name]) form.elements[name].type = e.target.checked ? 'text' : 'password';
  });
}

onSubmit(loginForm, (f) => post('/api/me/login', { phone: f.phone.value, password: f.password.value }));

let setup = new URLSearchParams(location.hash.slice(1)).get('set');
onSubmit(setupForm, async (f) => {
  if (f.password.value.length < 8) throw new Error('Please use at least 8 characters.');
  if (f.password.value !== f.again.value) throw new Error('The two passwords are not the same.');
  return post('/api/me/setup', { setup, password: f.password.value });
});

$('[data-logout]').addEventListener('click', () => {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  show(loginForm);
});

async function start() {
  setup = new URLSearchParams(location.hash.slice(1)).get('set');
  if (setup) {
    history.replaceState(null, '', location.pathname); // the key doesn't stay in the address bar
    try {
      const r = await post('/api/me/setup', { setup });
      $('[data-setup-name]').textContent = r.firstName;
      setupForm.elements.phone.value = r.phone;
      show(setupForm);
    } catch (err) { show(loginForm); showError(loginForm, err.message); }
    return;
  }
  if (!saved?.playerToken) return;
  $('[data-name]').textContent = saved.firstName;
  $('[data-open]').href = `/player/${saved.playerToken}`;
  show($('[data-saved]'));
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#set=')) start(); });
start();
