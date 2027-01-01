// Video analysis uploads into Navid's Google Drive — one folder per upload.
// The customer fills in the form and uploads first, and pays last.
//   POST /api/uploads/start    { firstName, lastName, phone, email, plan, shots, dominantEye, model, language, site, notes } → { uploadId, ref }
//   POST /api/uploads/offer    { reward: the player's own profile link } → their loyalty reward (shared/loyalty.js)
//   POST /api/uploads/offer    { again } → the price of "the same shot again" (the private link from the two-week email)
//   POST /api/uploads/session  { uploadId, name, size, type } → { url } (browser uploads straight to Google)
//   POST /api/uploads/done     { uploadId } → the video is in: { ref, amount, payment, pay } (pay = where to pay)
//   POST /api/uploads/order    { uploadId } → the same, after asking Ziina if it was paid
//   POST /api/uploads/paid     { uploadId } → "I have paid" (only for the fixed payment links)
//   POST /api/ziina/webhook    Ziina: a payment changed
//   Once paid: email to Navid, confirmation email to the customer.
//   GET  /api/admin/uploads                  (admin) list
//   POST /api/admin/uploads    { action: 'inhouse', playerId, plan, seconds, language, notes } (admin) → { uploadId, ref }
//        In-house video analysis (inhouse.mjs): no payment, no emails. Then session + done as above.
//   POST /api/admin/uploads    { id, action: 'paid' } (admin) → Navid saw the money in Ziina
//   POST /api/admin/uploads    { id, action: 'link' } (admin) → same person: this email may open the profile of that phone number
//   POST /api/admin/uploads    { id, action: 'share' } (admin) → view link + email and WhatsApp message for the student
import { randomBytes } from 'node:crypto';
import { json, requireAdmin } from '../lib/auth.mjs';
import { logActivity, nextInhouseRef, nextUploadRef, readJSON, updateJSON } from '../lib/store.mjs';
import { SITE_URL, createFolder, folderUrl, listFolder, rootFolder, startResumableUpload } from '../lib/google.mjs';
import { EMAIL } from '../lib/deliver.mjs';
import { mailCoach, mailCustomer } from '../lib/mail.mjs';
import { digits, linkEmail, owns, playerTokenKey, readPlayer } from '../lib/players.mjs';
import { createPayment, paymentState, ziinaOn } from '../lib/ziina.mjs';
import { AGAIN, STATUS, againDeal, currentPlan, rewardDeal } from '../../assets/js/config.js';
import { MACHINES, MACHINE_ON } from '../../shared/machine.js';
import { nextReward, rewardTaken } from '../../shared/loyalty.js';
import { isShot, shotFull } from '../../shared/shots.js';
import { isLanguage, languageName } from '../../shared/languages.js';

const KEY = 'uploads/list';
const INHOUSE = 'inhouse/players';
const PLANS = { quick: 'Shot Improvement', match: 'Match Report', progress: 'Progress Plan' };
const EYES = { right: 'right', left: 'left', unclear: 'did the test, not clear' };
// Who the player wants to be compared with (ids as in the pro library)
const MODELS = { navid: 'Navid’s model', coello: 'Coello', tapia: 'Tapia', galan: 'Galán', chingotto: 'Chingotto', lebron: 'Lebrón', augsburger: 'Augsburger' };
const MAX_BYTES = 8 * 1024 ** 3; // 8 GB per file
const clean = (s, n = 80) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const gb = (b) => `${(b / 1024 ** 3).toFixed(b > 1024 ** 3 ? 1 : 2)} GB`;

async function body(req) {
  try { return await req.json(); } catch { return null; }
}
// A new upload with its own Drive folder (an order, or an in-house video)
async function newUpload(b, who, deal) {
  const ref = deal.ref ?? await nextUploadRef();
  const folderId = await createFolder(`${ref} · ${who.firstName} ${who.lastName}${deal.inhouse ? '(in-house)' : ` (${who.phone})`}`, await rootFolder());
  const u = {
    id: ref, uploadId: randomBytes(18).toString('hex'), ref, folderId, ...who, plan: b.plan, planName: PLANS[b.plan], ...deal,
    dominantEye: Object.hasOwn(EYES, b.dominantEye) ? b.dominantEye : '',
    model: Object.hasOwn(MODELS, b.model) ? b.model : 'navid',
    language: isLanguage(b.language) ? b.language : 'en',
    machine: MACHINE_ON && Object.hasOwn(MACHINES, b.machine) ? b.machine : 'no',
    shot: b.plan === 'quick' && isShot(b.shot) ? b.shot : '',
    notes: clean(b.notes, 400),
    consentAI: true, consentPromo: b.consentPromo === true, consentAt: new Date().toISOString(),
    files: [], status: 'started', createdAt: new Date().toISOString(),
  };
  await updateJSON(KEY, (list) => { list.push(u); }, []);
  return u;
}
// The first order behind a "same shot again" link, while its discount was not used yet
const findAgain = async (code) => (AGAIN.active && /^[a-f0-9]{32}$/.test(String(code ?? '')) && (await readJSON(KEY, [])).find((u) => u.again?.code === code && !u.again.usedBy)) || null;
// The loyalty reward of the player whose private profile link this is
async function findReward(token) {
  const phone = /^[a-f0-9]{32}$/.test(String(token ?? '')) && (await readJSON(playerTokenKey(token)))?.phone;
  const player = phone && await readPlayer(phone);
  if (!player) return null;
  const all = (await readJSON(KEY, [])).filter((u) => !u.inhouse && digits(u.phone) === phone);
  const mine = all.filter((u) => owns(player, u));
  const reward = nextReward(mine, all);
  return reward && { ...reward, link: rewardDeal(reward.percent).link, player, last: mine.filter((u) => u.status === 'uploaded').at(-1) ?? {} };
}
// Two orders started with the same discount: only the first one that is finished keeps it
function keepOrDropDeal(x, list) {
  const first = x.followOf && list.find((y) => y.ref === x.followOf);
  if (first?.again) first.again.usedBy ??= x.ref;
  const lost = (first?.again && first.again.usedBy !== x.ref) || (x.reward && rewardTaken(list.filter((y) => y !== x && digits(y.phone) === digits(x.phone)), x.reward.n));
  if (!lost) return;
  const plan = currentPlan('quick'), deal = plan.packs?.[x.shots] ?? plan;
  delete x.followOf; delete x.reward;
  Object.assign(x, { itemName: `${PLANS.quick}${x.shots > 1 ? ` (${x.shots} shots)` : ''}`, amount: deal.price, payLink: deal.link });
}
const canPay = (u) => Boolean(u.payLink) || Boolean((u.followOf || u.reward) && ziinaOn()); // the discount prices may have no fixed link
const findUpload = async (uploadId) => (await readJSON(KEY, [])).find((u) => u.uploadId === uploadId);

// ---------- payment ----------
const PAYMENT = {
  waiting: '⏳ NOT PAID YET',
  claimed: '⚠️ The customer says they paid: check it in Ziina',
  paid: '✅ PAID (confirmed by Ziina)',
  later: '⚠️ No payment link for this order: send the payment details',
};

function orderText(u) {
  return [
    `Student: ${u.firstName} ${u.lastName} (${u.phone})`,
    `Email: ${u.email}`,
    `Order: ${u.itemName} · AED ${u.amount}`,
    `Payment: ${u.amount === 0 ? '🎁 FREE (loyalty reward), nothing to pay' : PAYMENT[u.payment]}`,
    ...(u.reward ? [`🎁 Loyalty reward at ${u.reward.n} points: ${u.reward.percent === 100 ? 'free' : `${u.reward.percent}% off`}`] : []),
    ...(u.shot ? [`Shot: ${shotFull(u.shot)}`] : []),
    `Dominant eye: ${EYES[u.dominantEye] ?? '(not given)'}`,
    `Compare with: ${MODELS[u.model] ?? MODELS.navid}`,
    `Language of the analysis: ${languageName(u.language)}`,
    `Files: ${u.fileCount} · ${gb(u.totalBytes)}`,
    ...(u.followOf ? [`🔁 The same shot again (${AGAIN.percent}% off): compare with the first report, ${u.followOf}`] : []),
    ...(u.machine && u.machine !== 'no' ? [`🤖 Ball machine: ${MACHINES[u.machine]}`] : []),
    ...(u.notes ? [`📝 ${u.notes}`] : []),
    u.consentPromo ? '📣 OK to use in posts (made unrecognisable)' : '🔒 Not for posts',
    '',
    `Open folder: ${folderUrl(u.folderId)}`,
  ].join('\n');
}

// Each message on its own: one that fails never stops the others or the customer's order.
async function tell(u, jobs) {
  for (const [what, job] of Object.entries(jobs)) {
    try {
      await job();
      await logActivity({ kind: 'sent', text: `Order ${u.ref}: ${what} sent.` });
    } catch (err) {
      console.error(`${u.ref} ${what}: ${err.message}`);
      await logActivity({ kind: 'failed', text: `Order ${u.ref}: ${what} not sent — ${err.message}` });
    }
  }
}

// Opens the player's profile for this email; '' when the number already has a profile with another email.
async function openProfile(u, confirmed = false) {
  const player = await linkEmail(u, { confirmed });
  await updateJSON(KEY, (list) => { const x = list.find((y) => y.id === u.id); if (x) x.profile = player ? 'linked' : 'check'; }, []);
  if (!player) await logActivity({ kind: 'failed', text: `Order ${u.ref}: this phone number already has a player profile without the email ${u.email}. If it is the same person, press “Same person” on the order.` });
  return player ? `${SITE_URL}/player/${player.token}` : '';
}

// Moves the order to its new payment state once; only the first call sends the messages.
async function setPayment(id, payment, byNavid = false) {
  const u = await updateJSON(KEY, (list) => {
    const x = list.find((y) => y.id === id);
    if (!x || x.payment === payment || x.payment === 'paid') return null;
    Object.assign(x, { payment, paymentAt: new Date().toISOString(), ...(byNavid ? { paidBy: 'Navid' } : {}) });
    return { ...x };
  }, []);
  if (!u) return;
  const profile = u.payment === 'paid' && u.email ? await openProfile(u).catch((err) => { console.error(`${u.ref} profile: ${err.message}`); return ''; }) : '';
  if (byNavid) return tell(u, { 'confirmation to the customer': () => mailCustomer(u, profile) });
  const again = u.payment === 'paid' && u.claimedAt; // they said so before, now Ziina confirms it
  await tell(u, {
    'email to Navid': () => mailCoach(u, `${again ? 'Payment confirmed' : 'New order'} ${u.ref}: ${u.itemName}, AED ${u.amount}`, `🎾 ${again ? 'Payment confirmed' : 'New order'} ${u.ref}\n\n${orderText(u)}`),
    'confirmation to the customer': () => mailCustomer(u, profile),
  });
}

// Where the customer pays: a payment made for this order, or the fixed link from config.js.
async function payUrl(u) {
  if (!canPay(u)) return '';
  if (!ziinaOn()) return u.payLink;
  try {
    const p = await createPayment({ amount: u.amount, message: `${u.itemName} · ${u.ref}`, back: `${SITE_URL}/upload?order=${u.uploadId}` });
    await updateJSON(KEY, (list) => { const x = list.find((y) => y.id === u.id); if (x) x.intents = [...(x.intents ?? []), p.id].slice(-10); }, []);
    return p.url;
  } catch (err) {
    console.error(`${u.ref}: ${err.message}`);
    if (!u.payLink) await setPayment(u.id, 'later'); // nothing else to pay with: Navid sends the payment details
    await logActivity({ kind: 'failed', text: `Order ${u.ref}: Ziina payment page not made, the fixed link is used — ${err.message}` });
    return u.payLink;
  }
}

// Asks Ziina about every payment page made for this order.
async function checkPayment(u) {
  if (u.payment === 'paid') return true;
  for (const id of u.intents ?? []) {
    if ((await paymentState(id, u.amount)) === 'paid') { await setPayment(u.id, 'paid'); return true; }
  }
  return false;
}

// What the page shows the customer
async function orderView(uploadId) {
  let u = await findUpload(uploadId);
  const pay = u.payment === 'waiting' ? await payUrl(u) : '';
  if (!pay && u.payment === 'waiting') u = await findUpload(uploadId);
  return { ref: u.ref, plan: u.plan, item: u.itemName, amount: u.amount, payment: u.payment, pay, checked: Boolean(pay) && pay !== u.payLink };
}

// In-house video analysis: Navid uploads a video for one of the in-house players (only a name). No payment, no
// emails, and it never becomes a published report. What he wrote is the first message of the chat with Claude.
async function startInhouse(b) {
  const player = (await readJSON(INHOUSE, [])).find((p) => p.id === b.playerId);
  if (!player) return json({ error: 'Choose a player first.' }, 400);
  if (!['quick', 'match'].includes(b.plan)) return json({ error: 'Invalid request' }, 400);
  try {
    const seconds = Number(b.seconds) > 0 ? Math.round(Number(b.seconds)) : null;
    const u = await newUpload(b, { firstName: player.name, lastName: '', phone: '+0' }, { // no real number: it never opens a player profile with orders
      ref: await nextInhouseRef(), shots: 1, itemName: 'In-house video', amount: null, payLink: '', payment: 'free', site: 'en', inhouse: player.id, seconds,
    });
    return json({ uploadId: u.uploadId, ref: u.ref });
  } catch (err) {
    console.error(`In-house upload start failed: ${err.message}`);
    return json({ error: 'Google Drive isn’t ready. Check the Drive connection on the admin page.' }, 503);
  }
}

export default async (req) => {
  const { pathname } = new URL(req.url);

  // ---------- admin ----------
  if (pathname === '/api/admin/uploads') {
    const denied = await requireAdmin(req);
    if (denied) return denied;
    if (req.method === 'POST') {
      const b = await body(req);
      if (b?.action === 'inhouse') return await startInhouse(b);
      const u = (await readJSON(KEY, [])).find((x) => x.id === b?.id);
      if (!u) return json({ error: 'Upload not found.' }, 404);
      if (b.action === 'paid') { // Navid saw the money in Ziina
        if (u.status === 'uploaded' && u.payment && !u.inhouse) await setPayment(u.id, 'paid', true);
        return json({ ok: true });
      }
      if (b.action === 'link') { // Navid knows this is the same person
        if (u.email) await openProfile(u, true);
        return json({ ok: true });
      }
      return json({ error: 'Unknown action.' }, 400);
    }
    const list = (await readJSON(KEY, [])).filter((u) => !u.inhouse).filter((u) => u.status !== 'started' || Date.now() - Date.parse(u.createdAt) < 864e5);
    return json({ uploads: list.reverse().map(({ uploadId, intents, ...u }) => ({ ...u, modelName: MODELS[u.model], languageName: u.language ? languageName(u.language) : '', folderUrl: folderUrl(u.folderId) })) });
  }

  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const b = await body(req);
  if (!b) return json({ error: 'Invalid request' }, 400);

  // ---------- Ziina: we never trust the message itself, we ask Ziina about that payment ----------
  if (pathname === '/api/ziina/webhook') {
    const id = String(b.data?.id ?? b.id ?? '');
    const paid = id && (await readJSON(KEY, [])).find((x) => x.intents?.includes(id));
    if (paid) await checkPayment(paid);
    return json({ ok: true });
  }

  // ---------- student: what "the same shot again" costs, and their choices from the first order (no names, no contact details) ----------
  if (pathname.endsWith('/offer')) {
    if (b.reward) {
      const r = STATUS.quick === 'open' && await findReward(b.reward);
      if (!r) return json({ error: 'There is no reward to use right now.', code: 'reward' }, 404);
      return json({ n: r.n, percent: r.percent, price: r.price, full: r.full, shots: 1, dominantEye: r.last.dominantEye ?? '', model: r.last.model ?? '', language: r.last.language ?? '', machine: r.last.machine ?? '' });
    }
    const first = await findAgain(b.again);
    if (!first) return json({ error: 'This discount was already used or is no longer valid.', code: 'again' }, 404);
    const { price, full } = againDeal(first.shots ?? 1);
    return json({ shots: first.shots ?? 1, price, full, percent: AGAIN.percent, dominantEye: first.dominantEye ?? '', model: first.model ?? '', language: first.language ?? '', machine: first.machine ?? '', shot: first.shot ?? '' });
  }

  // ---------- student: start ----------
  if (pathname.endsWith('/start')) {
    if (b.company) return json({ error: 'Invalid request' }, 400); // honeypot
    const firstName = clean(b.firstName, 60), lastName = clean(b.lastName, 60);
    const phone = String(b.phone ?? '').replace(/[^\d+]/g, '').replace(/^00/, '+');
    if (!firstName || !lastName) return json({ error: 'Please enter your first and last name.', code: 'name' }, 400);
    if (!/^\+\d{8,15}$/.test(phone)) return json({ error: 'Please enter your WhatsApp number with country code.', code: 'phone' }, 400);
    const email = String(b.email ?? '').trim().slice(0, 120);
    if (!EMAIL.test(email)) return json({ error: 'Please enter a valid email address.', code: 'email' }, 400);
    if (!Object.hasOwn(PLANS, b.plan)) return json({ error: 'Please choose your analysis.', code: 'plan' }, 400);
    if (b.consentAI !== true) return json({ error: 'Please agree to the AI first draft (see the Privacy Policy) to upload.', code: 'consent' }, 400);
    // The price comes from our own list, never from the browser
    const first = b.again ? await findAgain(b.again) : null;
    if (b.again && !first) return json({ error: 'This discount was already used or is no longer valid.', code: 'again' }, 400);
    const reward = !first && b.reward && STATUS.quick === 'open' ? await findReward(b.reward) : null;
    if (!first && b.reward && !reward) return json({ error: 'There is no reward to use right now.', code: 'reward' }, 400);
    if (reward && (digits(phone) !== reward.player.phone || !owns(reward.player, { email }))) return json({ error: 'Use the same phone number and email as in your player profile.', code: 'rewardWho' }, 400);
    if (first || reward) b.plan = 'quick';
    const plan = currentPlan(b.plan);
    const shots = reward ? 1 : first ? first.shots ?? 1 : b.plan === 'quick' && plan.packs?.[b.shots] ? Number(b.shots) : 1;
    const deal = reward ?? (first ? againDeal(shots) : shots > 1 ? plan.packs[shots] : plan);
    try {
      const u = await newUpload(b, { firstName, lastName, phone, email }, {
        shots, itemName: `${PLANS[b.plan]}${shots > 1 ? ` (${shots} shots)` : ''}${first ? ', progress check' : ''}${reward ? `, ${reward.n} points: ${reward.percent === 100 ? 'free' : `${reward.percent}% off`}` : ''}`, amount: deal.price, payLink: deal.link,
        ...(first ? { followOf: first.ref } : {}), ...(reward ? { reward: { n: reward.n, percent: reward.percent } } : {}),
        payment: 'new', site: ['en', 'es', 'lt'].includes(b.site) ? b.site : 'en',
      });
      return json({ uploadId: u.uploadId, ref: u.ref });
    } catch (err) {
      console.error(`Upload start failed: ${err.message}`);
      return json({ error: 'Uploads are not available right now. Please send your video to Navid on WhatsApp.', code: 'drive' }, 503);
    }
  }

  const u = await findUpload(String(b.uploadId ?? ''));
  const paying = /\/(order|paid)$/.test(pathname) && u?.status === 'uploaded'; // the video is in: two weeks to pay
  if (!u || Date.now() - Date.parse(u.createdAt) > (paying ? 14 * 864e5 : 864e5)) return json({ error: 'This upload has expired. Please start again.' }, 404);

  // ---------- student: one resumable session per file ----------
  if (pathname.endsWith('/session')) {
    const size = Number(b.size);
    if (!(size > 0) || size > MAX_BYTES) return json({ error: 'Files can be up to 8 GB each.', code: 'size' }, 400);
    if (!/^video\//.test(String(b.type ?? ''))) return json({ error: 'Please upload a video file.', code: 'type' }, 400);
    if (u.status !== 'started') return json({ error: 'This order already has its video.' }, 400);
    if (u.plan === 'quick' && u.files.length >= (u.shots ?? 1)) return json({ error: 'Shot Improvement: 1 video per shot.' }, 400);
    if (u.files.length >= 10) return json({ error: 'Up to 10 files per upload.' }, 400);
    const origin = req.headers.get('origin') || new URL(req.url).origin;
    const url = await startResumableUpload({ name: clean(b.name, 120) || 'video', parent: u.folderId, mimeType: b.type, size, origin });
    await updateJSON(KEY, (list) => { list.find((x) => x.id === u.id)?.files.push({ name: clean(b.name, 120), size }); }, []);
    return json({ url });
  }

  // ---------- student: the video is in, next is the payment ----------
  if (pathname.endsWith('/done')) {
    if (u.status === 'started') {
      const { files } = await listFolder(u.folderId);
      if (!files?.length) return json({ error: 'No video arrived yet — please try uploading again.' }, 400);
      const total = files.reduce((s, f) => s + Number(f.size || 0), 0);
      const fresh = await updateJSON(KEY, (list) => {
        const x = list.find((y) => y.id === u.id);
        if (x.status !== 'started') return null;
        keepOrDropDeal(x, list);
        Object.assign(x, { status: 'uploaded', ...(x.inhouse ? {} : { payment: 'waiting' }), uploadedAt: new Date().toISOString(), fileCount: files.length, totalBytes: total });
        return { ...x };
      }, []);
      if (u.inhouse) return json({ ref: u.ref }); // no payment, no order emails
      if (fresh?.amount === 0) await setPayment(u.id, 'paid'); // a free video: no payment step
      else if (fresh && !canPay(fresh)) await setPayment(u.id, 'later'); // nothing to pay online: the order is complete
      else if (fresh) await tell(fresh, { 'email to Navid (not paid yet)': () => mailCoach(fresh, `Not paid yet ${fresh.ref}: ${fresh.itemName}, AED ${fresh.amount}`, `The video is in, but the customer has not paid yet. You get a second email when they do.\n\n${orderText(fresh)}`) });
    }
    return json(await orderView(u.uploadId));
  }

  if (u.status !== 'uploaded' || !u.payment) return json({ error: 'Not found' }, 404);

  // ---------- student: back from the payment page ----------
  if (pathname.endsWith('/order')) {
    await checkPayment(u).catch((err) => console.error(`${u.ref}: ${err.message}`));
    return json(await orderView(u.uploadId));
  }

  // ---------- student: "I have paid" (fixed payment links, Navid checks it) ----------
  if (pathname.endsWith('/paid')) {
    const ok = await checkPayment(u).catch(() => false);
    if (!ok && u.payment === 'waiting') {
      await updateJSON(KEY, (list) => { const x = list.find((y) => y.id === u.id); if (x) x.claimedAt = new Date().toISOString(); }, []);
      await setPayment(u.id, 'claimed');
    }
    return json(await orderView(u.uploadId));
  }

  return json({ error: 'Not found' }, 404);
};

export const config = { path: ['/api/uploads/start', '/api/uploads/offer', '/api/uploads/session', '/api/uploads/done', '/api/uploads/order', '/api/uploads/paid', '/api/ziina/webhook', '/api/admin/uploads'] };
