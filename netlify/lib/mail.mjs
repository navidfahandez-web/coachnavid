// Emails the website sends by itself, from the Google account connected on the admin page
// (the same connection as the Drive uploads, with permission to send email).
import { gmailSend } from './google.mjs';
import { button, details, lead, mailWords, orderSteps, page, para } from './mail-html.mjs';

const COACH_EMAIL = 'navid@thepadelbeast.com';
const HELP = '+971 56 167 7227';

const SPLIT = 'coachnavid-mail-part'; // can't appear inside: the parts are base64
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
// Names and emoji in a subject have to be sent as short encoded pieces
const header = (s) => ([...String(s).replace(/\s+/g, ' ').trim()].slice(0, 180).join('').match(/.{1,12}/gsu) ?? [])
  .map((part) => `=?UTF-8?B?${b64(part)}?=`).join('\r\n ');

const part = (type, body) => [`Content-Type: text/${type}; charset=UTF-8`, 'Content-Transfer-Encoding: base64', '', b64(body.replace(/\n/g, '\r\n')).replace(/.{76}/g, '$&\r\n')];

// With `html`, the email has both versions: the designed one, and plain text for apps that can't show it.
async function send({ to, subject, text, html, replyTo }) {
  if ([to, replyTo].some((a) => /[\s,;<>"]/.test(a))) throw new Error('that email address can’t be used');
  await gmailSend([
    `To: ${to}`, ...(replyTo ? [`Reply-To: ${replyTo}`] : []), `Subject: ${header(subject)}`,
    'MIME-Version: 1.0',
    ...(html ? [`Content-Type: multipart/alternative; boundary="${SPLIT}"`, '', `--${SPLIT}`, ...part('plain', text), `--${SPLIT}`, ...part('html', html), `--${SPLIT}--`] : part('plain', text)),
  ].join('\r\n'));
}

export const mailCoach = (u, subject, text) => send({ to: COACH_EMAIL, subject, text, replyTo: u.email });
// Lessons: no email address is asked for there, so there is nobody to reply to.
export const mailCoachNote = (subject, text) => send({ to: COACH_EMAIL, subject, text });

// Order confirmation for the customer. `state`: paid (Ziina confirmed it), claimed (they say they paid,
// Navid checks it) or later (Navid sends the payment details).
const WORDS = {
  en: {
    subject: { paid: 'Payment confirmed', claimed: 'Order received', later: 'Order received' },
    hi: 'Hi {name},',
    paid: 'Thank you! Your payment is confirmed and your video has arrived.',
    claimed: 'Thank you! Your order and your video have arrived. Navid checks your payment and then starts your analysis.',
    later: 'Thank you! Your order and your video have arrived. Navid will contact you about the payment.',
    order: 'Your order', ref: 'Reference', total: 'Total',
    profile: 'Follow your order and your progress on your private page (keep this link for yourself):',
    link: { subject: 'Your player profile', text: 'Here is your private link. It opens your orders, your reports and your progress:', keep: 'Keep this link for yourself: anyone who has it can open your profile. You didn’t ask for it? Then just ignore this email.' },
    next: 'What happens next: Navid watches your video and sends your analysis to this email address.',
    quick: 'What happens next: Navid watches your video and sends your analysis to this email address within 24 hours of receiving your video and payment.',
    help: 'Questions? Reply to this email or message Navid on WhatsApp: {phone}',
  },
  es: {
    subject: { paid: 'Pago confirmado', claimed: 'Pedido recibido', later: 'Pedido recibido' },
    hi: 'Hola, {name}:',
    paid: '¡Gracias! Tu pago está confirmado y ya tenemos tu video.',
    claimed: '¡Gracias! Ya tenemos tu pedido y tu video. Navid comprueba tu pago y empieza tu análisis.',
    later: '¡Gracias! Ya tenemos tu pedido y tu video. Navid te escribirá para el pago.',
    order: 'Tu pedido', ref: 'Referencia', total: 'Total',
    profile: 'Sigue tu pedido y tu progreso en tu página privada (guarda este enlace para ti):',
    link: { subject: 'Tu perfil de jugador', text: 'Aquí tienes tu enlace privado. Abre tus pedidos, tus informes y tu progreso:', keep: 'Guarda este enlace para ti: cualquiera que lo tenga puede abrir tu perfil. ¿No lo has pedido? Ignora este email.' },
    next: 'Qué pasa ahora: Navid mira tu video y envía tu análisis a este email.',
    quick: 'Qué pasa ahora: Navid mira tu video y envía tu análisis a este email en 24 horas desde que recibe tu video y tu pago.',
    help: '¿Preguntas? Responde a este email o escribe a Navid por WhatsApp: {phone}',
  },
  lt: {
    subject: { paid: 'Mokėjimas patvirtintas', claimed: 'Užsakymas gautas', later: 'Užsakymas gautas' },
    hi: 'Sveiki, {name},',
    paid: 'Ačiū! Jūsų mokėjimas patvirtintas, o video gautas.',
    claimed: 'Ačiū! Gavome jūsų užsakymą ir video. Navid patikrins mokėjimą ir pradės analizę.',
    later: 'Ačiū! Gavome jūsų užsakymą ir video. Navid susisieks su jumis dėl mokėjimo.',
    order: 'Jūsų užsakymas', ref: 'Numeris', total: 'Iš viso',
    profile: 'Užsakymą ir savo pažangą sekite savo privačiame puslapyje (nuoroda skirta tik jums):',
    link: { subject: 'Jūsų žaidėjo profilis', text: 'Štai jūsų privati nuoroda. Joje rasite savo užsakymus, ataskaitas ir pažangą:', keep: 'Nuoroda skirta tik jums: ją turintis žmogus gali atidaryti jūsų profilį. Neprašėte? Tiesiog nekreipkite dėmesio į šį laišką.' },
    next: 'Kas toliau: Navid peržiūrės jūsų video ir atsiųs analizę šiuo el. paštu.',
    quick: 'Kas toliau: Navid peržiūrės jūsų video ir atsiųs analizę šiuo el. paštu per 24 valandas nuo video ir mokėjimo gavimo.',
    help: 'Turite klausimų? Atsakykite į šį laišką arba parašykite Navid per WhatsApp: {phone}',
  },
};
// Only letters in the name: this goes to an address a visitor typed in, so no links can be slipped in
const plainName = (s) => String(s ?? '').replace(/[^\p{L}\p{M}' -]/gu, '').trim().slice(0, 40);
export function confirmation(u, profile = '') {
  const w = WORDS[u.site] ?? WORDS.en;
  const name = plainName(u.firstName);
  const text = [
    w.hi.replace('{name}', name), '', w[u.payment], '',
    `${w.order}: ${u.itemName}`, `${w.total}: AED ${u.amount}`, `${w.ref}: ${u.ref}`, '',
    u.plan === 'quick' ? w.quick : w.next, '', ...(profile ? [w.profile, profile, ''] : []), w.help.replace('{phone}', HELP), '', 'Coach Navid', 'https://coachnavid.com',
  ].join('\n');
  const lang = WORDS[u.site] ? u.site : 'en';
  const html = page({
    lang, title: w.subject[u.payment], preview: w[u.payment], top: orderSteps(lang, u.payment, u.plan === 'quick'), help: w.help.replace('{phone}', HELP),
    body: [
      para(w.hi.replace('{name}', name)), para(w[u.payment]),
      details([[w.order, u.itemName], [w.total, `AED ${u.amount}`], [w.ref, u.ref]]),
      lead(u.plan === 'quick' ? w.quick : w.next), ...(profile ? [para(w.profile), button(mailWords(lang).profile, profile)] : []),
    ].join(''),
  });
  return { subject: `Coach Navid · ${w.subject[u.payment]} · ${u.ref}`, text, html };
}
export const mailCustomer = (u, profile) => send({ to: u.email, ...confirmation(u, profile), replyTo: COACH_EMAIL });

// "My profile": the private link, only to the email that belongs to the profile.
export function profileMail(links, site) {
  const w = WORDS[site] ?? WORDS.en;
  const text = [w.link.text, '', ...links.flatMap((l) => [...(links.length > 1 ? [plainName(l.name)] : []), l.url, '']), w.link.keep, '', w.help.replace('{phone}', HELP), '', 'Coach Navid'].join('\n');
  const lang = WORDS[site] ? site : 'en';
  const html = page({
    lang, title: w.link.subject, preview: w.link.text, help: w.help.replace('{phone}', HELP),
    body: [para(w.link.text), ...links.map((l) => button(`${mailWords(lang).profile}${links.length > 1 ? ` · ${plainName(l.name)}` : ''}`, l.url)), para(w.link.keep)].join(''),
  });
  return { subject: `Coach Navid · ${w.link.subject}`, text, html };
}
export const mailProfile = (to, links, site) => send({ to, ...profileMail(links, site), replyTo: COACH_EMAIL });

// "Your analysis is ready", the first time Navid publishes the report.
export function reportMail({ subject, text, lang, url }) {
  const w = mailWords(lang);
  const [before, after = ''] = text.split(url).map((s) => s.trim());
  const html = page({
    lang, title: w.ready, preview: before, help: `WhatsApp: ${HELP}`,
    body: [para(before.replace(/\s*:$/, '.')), button(w.report, url), para(after.replace(/\s*(Coach|Treneris) Navid$/, ''))].join(''),
  });
  return { subject, text: `${text}\n${HELP}`, html };
}
export const mailReport = (u, message) => send({ to: u.email, ...reportMail(message), replyTo: COACH_EMAIL });
