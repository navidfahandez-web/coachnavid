// "My profile" for players. The easy way: their email → we send their private link there.
//   POST /api/me/link    { email, lang }      → always { ok: true }; the email only goes out when that address has a profile
// The second way: WhatsApp number + a password only they know.
//   POST /api/admin/player-access { phone, firstName?, lastName? } (Navid) → { url } one-time link to choose the password
//   POST /api/me/setup   { setup }            → { firstName, phone } (is this link still good?)
//   POST /api/me/setup   { setup, password }  → saves the password, { playerToken }
//   POST /api/me/login   { phone, password }  → { playerToken } (their private progress page)
// Passwords are stored only as a salted scrypt hash. Forgot it = Navid sends a new link.
// Second way in (needs a working WhatsApp Cloud API connection; not shown on /me now): a 6-digit code.
//   POST /api/me/code    { phone }        → sends the code (only to numbers that have reports)
//   POST /api/me/verify  { phone, code }  → { playerToken } (their private progress page)
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { json, requireAdmin } from '../lib/auth.mjs';
import { logActivity, readJSON, updateJSON } from '../lib/store.mjs';
import { ensurePlayer, playersByEmail, readPlayer } from '../lib/players.mjs';
import { EMAIL } from '../lib/deliver.mjs';
import { mailProfile } from '../lib/mail.mjs';
import { SITE_URL } from '../lib/google.mjs';
import { sendLoginCode } from '../lib/whatsapp.mjs';

const CODE_MINUTES = 10;
const MAX_CODES_PER_HOUR = 3;
const MAX_ATTEMPTS = 5;
const key = (phone) => `login/${phone}`;
const hash = (phone, code) => createHash('sha256').update(`${phone}:${code}`).digest('hex');
const phoneOf = (p) => String(p ?? '').replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^\+/, '');

const SETUP_DAYS = 7;
const MIN_PASSWORD = 8;
const MAX_WRONG = 8; // wrong passwords per number in 15 minutes
const passKey = (phone) => `login-pass/${phone}`; // { salt, hash, setup, setupExp, setAt }
const wrongKey = (phone) => `login-wrong/${phone}`;
const setupKey = (h) => `login-setup/${h}`;
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const derive = promisify(scrypt);
const hashPassword = async (password, salt) => (await derive(String(password).normalize('NFKC'), salt, 64)).toString('hex');

// The phone a set-password link belongs to, or null when it is used, replaced or too old
async function phoneOfSetup(setup) {
  if (!/^[a-f0-9]{48}$/.test(String(setup ?? ''))) return null;
  const h = sha(setup);
  const phone = (await readJSON(setupKey(h)))?.phone;
  const pass = phone && await readJSON(passKey(phone));
  return pass && pass.setup === h && Date.now() < pass.setupExp ? phone : null;
}

async function access(req) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const phone = phoneOf(b.phone);
  if (!/^\d{8,15}$/.test(phone)) return json({ error: 'Enter the player’s WhatsApp number with country code.' }, 400);
  let player = await readPlayer(phone);
  if (!player?.token) {
    const name = (v) => String(v ?? '').trim().slice(0, 60);
    if (!name(b.firstName)) return json({ error: 'Enter the player’s name first.' }, 400);
    player = await ensurePlayer({ phone, firstName: name(b.firstName), lastName: name(b.lastName) });
  }
  const setup = randomBytes(24).toString('hex');
  const h = sha(setup);
  // an old password keeps working until the new one is chosen; an older link stops working now
  const isReset = await updateJSON(passKey(phone), (x) => { Object.assign(x, { setup: h, setupExp: Date.now() + SETUP_DAYS * 864e5 }); return Boolean(x.hash); }, {});
  await updateJSON(setupKey(h), (x) => { x.phone = phone; }, {});
  return json({ url: `${new URL(req.url).origin}/me#set=${setup}`, firstName: player.firstName, isReset, days: SETUP_DAYS });
}

async function setPassword(b) {
  const phone = await phoneOfSetup(b.setup);
  const old = () => json({ error: 'This link was already used or is too old. Ask Coach Navid for a new one.', code: 'setup' }, 410);
  if (!phone) return old();
  const player = await readPlayer(phone);
  if (!player?.token) return old();
  if (b.password === undefined) return json({ firstName: player.firstName, phone: `+${phone}` });
  const password = String(b.password);
  if (password.length < MIN_PASSWORD || password.length > 200) return json({ error: `Please use at least ${MIN_PASSWORD} characters.`, code: 'short' }, 400);
  const salt = randomBytes(16).toString('hex');
  const hashed = await hashPassword(password, salt);
  const h = sha(b.setup);
  const saved = await updateJSON(passKey(phone), (x) => {
    if (x.setup !== h || Date.now() >= x.setupExp) return false; // used meanwhile: one use only
    Object.assign(x, { salt, hash: hashed, setAt: new Date().toISOString() });
    delete x.setup; delete x.setupExp;
    return true;
  }, {});
  if (!saved) return old();
  await updateJSON(wrongKey(phone), (x) => { x.at = []; }, {});
  return json({ playerToken: player.token, firstName: player.firstName });
}

async function login(phone, password) {
  // Count the try before checking it, so many guesses at the same moment are all counted
  const allowed = await updateJSON(wrongKey(phone), (x) => {
    x.at = (x.at ?? []).filter((t) => Date.now() - t < 15 * 60e3);
    if (x.at.length >= MAX_WRONG) return false;
    x.at.push(Date.now());
    return true;
  }, {});
  if (!allowed) return json({ error: 'Too many tries. Please wait 15 minutes, or ask Coach Navid for a new link.', code: 'limit' }, 429);
  const [player, pass] = await Promise.all([readPlayer(phone), readJSON(passKey(phone))]);
  // Same work and same answer when the number has no login, so numbers can't be probed
  const given = await hashPassword(String(password ?? '').slice(0, 200), pass?.salt ?? 'none');
  const ok = Boolean(pass?.hash && player?.token) && timingSafeEqual(Buffer.from(given, 'hex'), Buffer.from(pass.hash, 'hex'));
  if (!ok) return json({ error: 'That number or password isn’t right.', code: 'login' }, 401);
  await updateJSON(wrongKey(phone), (x) => { x.at = []; }, {});
  return json({ playerToken: player.token, firstName: player.firstName });
}

const MAX_LINKS_PER_HOUR = 3;
async function sendLink(b) {
  const email = String(b.email ?? '').trim().toLowerCase();
  if (email.length > 120 || !EMAIL.test(email)) return json({ error: 'Please enter a valid email address.', code: 'email' }, 400);
  const work = async () => {
    const players = await playersByEmail(email);
    if (!players.length) return;
    const allowed = await updateJSON(`login-link/${sha(email)}`, (x) => {
      x.at = (x.at ?? []).filter((t) => Date.now() - t < 3600e3);
      if (x.at.length >= MAX_LINKS_PER_HOUR) return false;
      x.at.push(Date.now());
      return true;
    }, {});
    if (allowed) await mailProfile(email, players.map((p) => ({ name: p.firstName, url: `${SITE_URL}/player/${p.token}` })), b.lang);
  };
  // Same answer after the same time, so nobody can find out who is a customer
  await Promise.all([
    Promise.race([work().catch(async (err) => { console.error(`profile link: ${err.message}`); await logActivity({ kind: 'failed', text: `A player asked for their profile link and the email was not sent: ${err.message}` }); }), new Promise((r) => setTimeout(r, 4000))]),
    new Promise((r) => setTimeout(r, 4000)),
  ]);
  return json({ ok: true });
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const { pathname } = new URL(req.url);
  if (pathname === '/api/admin/player-access') return access(req);
  let b = {};
  try { b = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  if (!b || typeof b !== 'object') return json({ error: 'Invalid request' }, 400);
  if (pathname.endsWith('/link')) return sendLink(b);
  if (pathname.endsWith('/setup')) return setPassword(b);
  const phone = phoneOf(b.phone);
  if (!/^\d{8,15}$/.test(phone)) return json({ error: 'Please enter your WhatsApp number with country code.', code: 'phone' }, 400);
  if (pathname.endsWith('/login')) return login(phone, b.password);

  if (pathname.endsWith('/code')) {
    const player = await readJSON(`players/by-phone/${phone}`);
    // Same answer whether or not the number has reports, so numbers can't be probed.
    if (!player) return json({ ok: true });
    const code = String(randomInt(0, 1e6)).padStart(6, '0');
    const allowed = await updateJSON(key(phone), (x) => {
      const recent = (x.sent ?? []).filter((t) => Date.now() - t < 3600e3);
      if (recent.length >= MAX_CODES_PER_HOUR) return false;
      Object.assign(x, { hash: hash(phone, code), exp: Date.now() + CODE_MINUTES * 60e3, attempts: 0, sent: [...recent, Date.now()] });
      return true;
    }, {});
    if (!allowed) return json({ error: 'Too many codes requested. Please try again in an hour.', code: 'limit' }, 429);
    try {
      await sendLoginCode(phone, code);
    } catch (err) {
      await logActivity({ kind: 'failed', text: `Login code to …${phone.slice(-4)} not sent — ${err.message}` });
      return json({ error: 'We couldn’t send the code on WhatsApp. Please ask Coach Navid for your link.', code: 'send' }, 502);
    }
    return json({ ok: true });
  }

  if (pathname.endsWith('/verify')) {
    const given = String(b.code ?? '').replace(/\D/g, '');
    const ok = await updateJSON(key(phone), (x) => {
      if (!x.hash || Date.now() > x.exp || x.attempts >= MAX_ATTEMPTS) return false;
      x.attempts += 1;
      const match = given.length === 6 && timingSafeEqual(Buffer.from(hash(phone, given)), Buffer.from(x.hash));
      if (match) delete x.hash; // one use only
      return match;
    }, {});
    if (!ok) {
      await new Promise((r) => setTimeout(r, 500));
      return json({ error: 'That code isn’t right or has expired. Ask for a new one.', code: 'code' }, 401);
    }
    const player = await readJSON(`players/by-phone/${phone}`);
    return json({ playerToken: player.token, firstName: player.firstName });
  }

  return json({ error: 'Not found' }, 404);
};

export const config = { path: ['/api/me/link', '/api/me/login', '/api/me/setup', '/api/me/code', '/api/me/verify', '/api/admin/player-access'] };
