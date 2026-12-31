// "My profile": the email of the order → we send the private link there. WhatsApp number + password also works.
// /me#set=<key> is the one-time link from Navid where the player chooses the password.
import { waLink } from './contact.js';
import { getLang, setLang } from './i18n.js';

const T = {
  en: { doc: 'My profile · Coach Navid', wrong: 'Something went wrong. Please try again.', badEmail: 'Please enter a valid email address.', short: 'Please use at least 8 characters.', same: 'The two passwords are not the same.', login: 'That number or password isn’t right.', limit: 'Too many tries. Please wait 15 minutes.', setup: 'This link was already used or is too old. Ask Coach Navid for a new one.', phone: 'Please enter your WhatsApp number with country code.',
    wa: 'Hi Coach Navid! I can’t open my player profile. Can you help me?' },
  es: { doc: 'Mi perfil · Coach Navid', wrong: 'Algo ha fallado. Inténtalo de nuevo.', badEmail: 'Escribe un email válido.', short: 'Usa al menos 8 caracteres.', same: 'Las dos contraseñas no son iguales.', login: 'El número o la contraseña no es correcto.', limit: 'Demasiados intentos. Espera 15 minutos.', setup: 'Este enlace ya se usó o es demasiado antiguo. Pide uno nuevo a Coach Navid.', phone: 'Escribe tu número de WhatsApp con el prefijo del país.',
    wa: '¡Hola, Coach Navid! No puedo abrir mi perfil de jugador. ¿Me ayudas?',
    kicker: 'Mi perfil', title: 'Tus pedidos, informes y progreso.', back: 'Hola de nuevo,', open: 'Abrir mi perfil', logout: '¿No eres tú? Cerrar sesión',
    linkIntro: 'Escribe el email de tu pedido. Te enviamos ahí tu enlace privado. Sin contraseña.', email: 'Email de tu pedido', linkSend: 'Envíame mi enlace',
    sentTitle: 'Mira tu email', sent: 'Si esta dirección tiene un perfil, el enlace llega en un minuto. Mira también en spam:', other: 'Usar otro email',
    pass: 'Tengo una contraseña', phoneLabel: 'Número de WhatsApp', password: 'Contraseña', show: 'Mostrar contraseña',
    setupText: 'elige una contraseña para tu perfil de jugador. Solo tú la sabrás.', newPass: 'Nueva contraseña (al menos 8 caracteres)', again: 'Escríbela otra vez', save: 'Guardar y abrir mi perfil',
    help: '¿No llega el email o tienes otra pregunta?', ask: 'Escribe a Coach Navid por WhatsApp' },
  lt: { doc: 'Mano profilis · Coach Navid', wrong: 'Įvyko klaida. Bandykite dar kartą.', badEmail: 'Įveskite teisingą el. pašto adresą.', short: 'Įveskite bent 8 simbolius.', same: 'Slaptažodžiai nesutampa.', login: 'Neteisingas numeris arba slaptažodis.', limit: 'Per daug bandymų. Palaukite 15 minučių.', setup: 'Ši nuoroda jau panaudota arba per sena. Paprašykite trenerio Navid naujos.', phone: 'Įveskite WhatsApp numerį su šalies kodu.',
    wa: 'Sveiki, treneri Navid! Negaliu atidaryti savo žaidėjo profilio. Ar galite padėti?',
    kicker: 'Mano profilis', title: 'Jūsų užsakymai, ataskaitos ir pažanga.', back: 'Sveiki sugrįžę,', open: 'Atidaryti mano profilį', logout: 'Ne jūs? Atsijungti',
    linkIntro: 'Įveskite užsakymo el. paštą. Atsiųsime ten jūsų privačią nuorodą. Slaptažodžio nereikia.', email: 'Užsakymo el. paštas', linkSend: 'Atsiųskite mano nuorodą',
    sentTitle: 'Patikrinkite el. paštą', sent: 'Jei šis adresas turi profilį, nuoroda ateis per minutę. Pažiūrėkite ir šlamšto aplanke:', other: 'Naudoti kitą el. paštą',
    pass: 'Turiu slaptažodį', phoneLabel: 'WhatsApp numeris', password: 'Slaptažodis', show: 'Rodyti slaptažodį',
    setupText: 'pasirinkite savo žaidėjo profilio slaptažodį. Jį žinosite tik jūs.', newPass: 'Naujas slaptažodis (bent 8 simboliai)', again: 'Pakartokite', save: 'Išsaugoti ir atidaryti profilį',
    help: 'Negavote laiško arba turite klausimą?', ask: 'Parašykite treneriui Navid per WhatsApp' },
};
const w = (k) => (T[getLang()] ?? T.en)[k] ?? T.en[k];
const ALIAS = { phone: 'phoneLabel', setup: 'setupText' }; // these two names are also error codes
const $ = (s) => document.querySelector(s);
const KEY = 'cn-player';
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }

async function post(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(w({ email: 'badEmail' }[data.code] ?? data.code) ?? data.error ?? w('wrong'));
  return data;
}

const linkForm = $('[data-step=link]');
const sentBox = $('[data-sent]');
const more = $('[data-more]');
const loginForm = $('[data-step=login]');
const setupForm = $('[data-step=setup]');
const showError = (form, msg) => { const e = form.querySelector('[data-error]'); e.textContent = msg; e.hidden = !msg; };
const show = (el) => { for (const x of [$('[data-saved]'), linkForm, sentBox, setupForm]) x.hidden = x !== el; more.hidden = el !== linkForm; };

const english = new Map([...document.querySelectorAll('[data-t]')].map((el) => [el, el.textContent]));
function words() {
  const own = T[getLang()];
  document.documentElement.lang = getLang();
  document.title = w('doc');
  for (const [el, en] of english) el.textContent = (getLang() !== 'en' && own?.[ALIAS[el.dataset.t] ?? el.dataset.t]) || en;
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  $('[data-ask]').href = waLink(w('wa'));
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) { setLang(b.dataset.lang); words(); } });
words();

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

linkForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  showError(linkForm, '');
  const btn = linkForm.querySelector('button[type=submit]');
  const email = linkForm.elements.email.value.trim();
  btn.disabled = true;
  try {
    await post('/api/me/link', { email, lang: getLang() });
    $('[data-sent-to]').textContent = email;
    show(sentBox);
  } catch (err) { showError(linkForm, err.message); }
  btn.disabled = false;
});
$('[data-again]').addEventListener('click', () => { show(linkForm); linkForm.elements.email.select(); });

onSubmit(loginForm, (f) => post('/api/me/login', { phone: f.phone.value, password: f.password.value }));

let setup = new URLSearchParams(location.hash.slice(1)).get('set');
onSubmit(setupForm, async (f) => {
  if (f.password.value.length < 8) throw new Error(w('short'));
  if (f.password.value !== f.again.value) throw new Error(w('same'));
  return post('/api/me/setup', { setup, password: f.password.value });
});

$('[data-logout]').addEventListener('click', () => {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  show(linkForm);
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
    } catch (err) { show(linkForm); showError(linkForm, err.message); }
    return;
  }
  if (!saved?.playerToken) return;
  $('[data-name]').textContent = saved.firstName;
  $('[data-open]').href = `/player/${saved.playerToken}`;
  show($('[data-saved]'));
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#set=')) start(); });
start();
