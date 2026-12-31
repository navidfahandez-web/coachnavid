// Emails the website sends by itself, from the Google account connected on the admin page
// (the same connection as the Drive uploads, with permission to send email).
import { gmailSend } from './google.mjs';

const COACH_EMAIL = 'navid@thepadelbeast.com';
const HELP = '+971 56 167 7227';

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
// Names and emoji in a subject have to be sent as short encoded pieces
const header = (s) => ([...String(s).replace(/\s+/g, ' ').trim()].slice(0, 180).join('').match(/.{1,12}/gsu) ?? [])
  .map((part) => `=?UTF-8?B?${b64(part)}?=`).join('\r\n ');

async function send({ to, subject, text, replyTo }) {
  if ([to, replyTo].some((a) => /[\s,;<>"]/.test(a))) throw new Error('that email address can’t be used');
  await gmailSend([
    `To: ${to}`, `Reply-To: ${replyTo}`, `Subject: ${header(subject)}`,
    'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    b64(text.replace(/\n/g, '\r\n')).replace(/.{76}/g, '$&\r\n'),
  ].join('\r\n'));
}

export const mailCoach = (u, subject, text) => send({ to: COACH_EMAIL, subject, text, replyTo: u.email });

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
    next: 'Kas toliau: Navid peržiūrės jūsų video ir atsiųs analizę šiuo el. paštu.',
    quick: 'Kas toliau: Navid peržiūrės jūsų video ir atsiųs analizę šiuo el. paštu per 24 valandas nuo video ir mokėjimo gavimo.',
    help: 'Turite klausimų? Atsakykite į šį laišką arba parašykite Navid per WhatsApp: {phone}',
  },
};
export function confirmation(u) {
  const w = WORDS[u.site] ?? WORDS.en;
  // Only letters in the name: this goes to an address a visitor typed in, so no links can be slipped in
  const name = u.firstName.replace(/[^\p{L}\p{M}' -]/gu, '').trim().slice(0, 40);
  const text = [
    w.hi.replace('{name}', name), '', w[u.payment], '',
    `${w.order}: ${u.itemName}`, `${w.total}: AED ${u.amount}`, `${w.ref}: ${u.ref}`, '',
    u.plan === 'quick' ? w.quick : w.next, '', w.help.replace('{phone}', HELP), '', 'Coach Navid', 'https://coachnavid.com',
  ].join('\n');
  return { subject: `Coach Navid · ${w.subject[u.payment]} · ${u.ref}`, text };
}
export const mailCustomer = (u) => send({ to: u.email, ...confirmation(u), replyTo: COACH_EMAIL });
