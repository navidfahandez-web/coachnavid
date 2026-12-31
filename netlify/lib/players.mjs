// Players are identified by WhatsApp number (digits only). Each gets one private
// progress link (token) and, when needed, their own Drive folder for external files.
import { createHash, randomBytes } from 'node:crypto';
import { readJSON, updateJSON } from './store.mjs';
import { createFolder, rootFolder } from './google.mjs';

export const digits = (p) => String(p ?? '').replace(/\D/g, '');
export const playerKey = (phone) => `players/by-phone/${phone}`;
export const playerTokenKey = (token) => `players/by-token/${token}`;
export const externalKey = (phone) => `external/${phone}`;

export const readPlayer = (phone) => readJSON(playerKey(digits(phone)));

// Create (or update the name of) a player; returns the player record.
export async function ensurePlayer({ phone, firstName, lastName }) {
  const p = digits(phone);
  const player = await updateJSON(playerKey(p), (x) => {
    if (!x.token) x.token = randomBytes(16).toString('hex');
    Object.assign(x, { phone: p, firstName: firstName || x.firstName || '', lastName: lastName || x.lastName || '' });
    return { ...x };
  }, {});
  await updateJSON(playerTokenKey(player.token), (x) => { x.phone = p; }, {});
  await updateJSON('players/all', (list) => { if (!list.includes(p)) list.push(p); }, []);
  return player;
}

// ---------- the player's email (the private link is sent there) ----------
// Anyone can type any phone number on the order form. So an email only opens a profile when
// the order was paid (or Navid published the report) AND the number was new or already had
// that email. Otherwise nothing is shown until Navid confirms it on the admin page.
const mailOf = (e) => String(e ?? '').trim().toLowerCase();
const emailKey = (e) => `players/by-email/${createHash('sha256').update(mailOf(e)).digest('hex')}`;

// May the person behind this upload see this player's profile? (uploads without an email are from before we asked for it)
export const owns = (player, u) => !u?.email || Boolean(player?.emails?.includes(mailOf(u.email)));

// Returns the player, or null when the number already belongs to a profile with another email.
export async function linkEmail(u, { confirmed = false } = {}) {
  const email = mailOf(u.email);
  const old = await readPlayer(u.phone);
  if (old?.token && !confirmed && !old.emails?.includes(email)) return null;
  // a known profile keeps its name: only the first order sets it
  await ensurePlayer({ phone: u.phone, firstName: old?.firstName || u.firstName, lastName: old?.lastName || u.lastName });
  const player = await updateJSON(playerKey(digits(u.phone)), (x) => {
    x.emails = [...new Set([...(x.emails ?? []), email])].slice(-5);
    return { ...x };
  }, {});
  await updateJSON(emailKey(email), (x) => { x.phones = [...new Set([...(x.phones ?? []), player.phone])]; }, {});
  return player;
}

export async function playersByEmail(email) {
  const phones = (await readJSON(emailKey(email)))?.phones ?? [];
  const players = await Promise.all(phones.map(readPlayer));
  return players.filter((p) => p?.token && p.emails?.includes(mailOf(email)));
}

// "Players / Ana Diaz (+971…)" in the video-analysis Drive folder, created once.
export async function playerFolder(player) {
  if (player.folderId) return player.folderId;
  const players = await updateJSON('players/root-folder', async (x) => {
    if (!x.id) x.id = await createFolder('Players', await rootFolder());
    return x.id;
  }, {});
  const id = await createFolder(`${player.firstName} ${player.lastName} (+${player.phone})`, players);
  await updateJSON(playerKey(player.phone), (x) => { x.folderId = id; }, {});
  return id;
}
