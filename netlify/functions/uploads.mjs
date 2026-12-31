// Video analysis uploads into Navid's Google Drive — one folder per upload.
// The customer fills in the form and uploads first, and pays last.
//   POST /api/uploads/start    { firstName, lastName, phone, email, plan, shots, dominantEye, model, language, site, notes } → { uploadId, ref }
//   POST /api/uploads/session  { uploadId, name, size, type } → { url } (browser uploads straight to Google)
//   POST /api/uploads/done     { uploadId } → the video is in: { ref, amount, payment, pay } (pay = where to pay)
//   POST /api/uploads/order    { uploadId } → the same, after asking Ziina if it was paid
//   POST /api/uploads/paid     { uploadId } → "I have paid" (only for the fixed payment links)
//   POST /api/ziina/webhook    Ziina: a payment changed
//   Once paid: email + WhatsApp to Navid, confirmation email to the customer.
//   GET  /api/admin/uploads                  (admin) list
//   POST /api/admin/uploads    { id, action: 'paid' } (admin) → Navid saw the money in Ziina
//   POST /api/admin/uploads    { id, action: 'link' } (admin) → same person: this email may open the profile of that phone number
//   POST /api/admin/uploads    { id, action: 'share' } (admin) → view link + email and WhatsApp message for the student
import { randomBytes } from 'node:crypto';
import { json, requireAdmin } from '../lib/auth.mjs';
import { logActivity, nextUploadRef, readJSON, updateJSON } from '../lib/store.mjs';
import { SITE_URL, createFolder, folderUrl, listFolder, rootFolder, shareFolder, startResumableUpload } from '../lib/google.mjs';
import { alertCoach } from '../lib/whatsapp.mjs';
import { EMAIL, mailTo, reportMessage, waTo } from '../lib/deliver.mjs';
import { mailCoach, mailCustomer } from '../lib/mail.mjs';
import { linkEmail } from '../lib/players.mjs';
import { createPayment, paymentState, ziinaOn } from '../lib/ziina.mjs';
import { currentPlan } from '../../assets/js/config.js';
import { isLanguage, languageName } from '../../shared/languages.js';

const KEY = 'uploads/list';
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
    `Payment: ${PAYMENT[u.payment]}`,
    `Dominant eye: ${EYES[u.dominantEye] ?? '(not given)'}`,
    `Compare with: ${MODELS[u.model] ?? MODELS.navid}`,
    `Language of the analysis: ${languageName(u.language)}`,
    `Files: ${u.fileCount} · ${gb(u.totalBytes)}`,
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
    'WhatsApp to Navid': () => alertCoach(`New order ${u.ref} from ${u.firstName} ${u.lastName} (${u.itemName}, AED ${u.amount}, ${u.payment === 'paid' ? 'paid' : 'check the payment'})`, `🎾 New order ${u.ref}\n\n${orderText(u)}`),
    'confirmation to the customer': () => mailCustomer(u, profile),
  });
}

// Where the customer pays: a payment made for this order, or the fixed link from config.js.
async function payUrl(u) {
  if (!u.payLink) return '';
  if (!ziinaOn()) return u.payLink;
  try {
    const p = await createPayment({ amount: u.amount, message: `${u.itemName} · ${u.ref}`, back: `${SITE_URL}/upload?order=${u.uploadId}` });
    await updateJSON(KEY, (list) => { const x = list.find((y) => y.id === u.id); if (x) x.intents = [...(x.intents ?? []), p.id].slice(-10); }, []);
    return p.url;
  } catch (err) {
    console.error(`${u.ref}: ${err.message}`);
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
  const u = await findUpload(uploadId);
  const pay = u.payment === 'waiting' ? await payUrl(u) : '';
  return { ref: u.ref, plan: u.plan, item: u.itemName, amount: u.amount, payment: u.payment, pay, checked: Boolean(pay) && pay !== u.payLink };
}

export default async (req) => {
  const { pathname } = new URL(req.url);

  // ---------- admin ----------
  if (pathname === '/api/admin/uploads') {
    const denied = await requireAdmin(req);
    if (denied) return denied;
    if (req.method === 'POST') {
      const b = await body(req);
      const u = (await readJSON(KEY, [])).find((x) => x.id === b?.id);
      if (!u) return json({ error: 'Upload not found.' }, 404);
      if (b.action === 'paid') { // Navid saw the money in Ziina
        if (u.status === 'uploaded' && u.payment) await setPayment(u.id, 'paid', true);
        return json({ ok: true });
      }
      if (b.action === 'link') { // Navid knows this is the same person
        if (u.email) await openProfile(u, true);
        return json({ ok: true });
      }
      if (b.action !== 'share') return json({ error: 'Unknown action.' }, 400);
      await shareFolder(u.folderId);
      await updateJSON(KEY, (list) => { const x = list.find((y) => y.id === u.id); if (x) x.sharedAt = new Date().toISOString(); }, []);
      const text = `Hi ${u.firstName}! 🎥 Your ${u.planName} video analysis is ready. Everything is in your folder: ${folderUrl(u.folderId)}\n\nAny questions, just reply here. Coach Navid`;
      return json({ ok: true, link: folderUrl(u.folderId), whatsapp: waTo(u.phone, text), email: mailTo(u.email, `Coach Navid · ${u.planName} · ${u.ref}`, text) });
    }
    const list = (await readJSON(KEY, [])).filter((u) => u.status !== 'started' || Date.now() - Date.parse(u.createdAt) < 864e5);
    return json({ uploads: list.reverse().map(({ uploadId, intents, ...u }) => ({ ...u, modelName: MODELS[u.model], languageName: u.language ? languageName(u.language) : '', folderUrl: folderUrl(u.folderId),
      reportMail: u.reportToken && u.email ? reportMessage(u, { lang: u.language, kindName: u.planName, url: `${SITE_URL}/report/${u.reportToken}` }).email : '' })) });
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
    const plan = currentPlan(b.plan);
    const shots = b.plan === 'quick' && plan.packs?.[b.shots] ? Number(b.shots) : 1;
    const deal = shots > 1 ? plan.packs[shots] : plan;
    let folderId, ref;
    try {
      ref = await nextUploadRef();
      folderId = await createFolder(`${ref} · ${firstName} ${lastName} (${phone})`, await rootFolder());
    } catch (err) {
      console.error(`Upload start failed: ${err.message}`);
      return json({ error: 'Uploads are not available right now. Please send your video to Navid on WhatsApp.', code: 'drive' }, 503);
    }
    const u = {
      id: ref, uploadId: randomBytes(18).toString('hex'), ref, folderId,
      firstName, lastName, phone, email, plan: b.plan, planName: PLANS[b.plan],
      shots, itemName: `${PLANS[b.plan]}${shots > 1 ? ` (${shots} shots)` : ''}`, amount: deal.price, payLink: deal.link,
      payment: 'new', site: ['en', 'es', 'lt'].includes(b.site) ? b.site : 'en',
      dominantEye: Object.hasOwn(EYES, b.dominantEye) ? b.dominantEye : '',
      model: Object.hasOwn(MODELS, b.model) ? b.model : 'navid',
      language: isLanguage(b.language) ? b.language : 'en',
      notes: clean(b.notes, 400),
      consentAI: true, consentPromo: b.consentPromo === true, consentAt: new Date().toISOString(),
      files: [], status: 'started', createdAt: new Date().toISOString(),
    };
    await updateJSON(KEY, (list) => { list.push(u); }, []);
    return json({ uploadId: u.uploadId, ref });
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
        Object.assign(x, { status: 'uploaded', payment: 'waiting', uploadedAt: new Date().toISOString(), fileCount: files.length, totalBytes: total });
        return { ...x };
      }, []);
      if (fresh && !fresh.payLink) await setPayment(u.id, 'later'); // nothing to pay online: the order is complete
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

export const config = { path: ['/api/uploads/start', '/api/uploads/session', '/api/uploads/done', '/api/uploads/order', '/api/uploads/paid', '/api/ziina/webhook', '/api/admin/uploads'] };
