// WhatsApp and email links with a ready-made message for each service.
// The message starts with the service name, so Navid sees at a glance what it is about.
//   <a data-wa="msg.match">   opens WhatsApp with that text
//   <a data-mail="msg.match"> opens an email with that text; the subject is "msg.match.s"
import { COACH } from './config.js';
import { t } from './i18n.js';
import { setupWords } from './setup.js';

const number = (COACH.whatsapp || '').replace(/\D/g, '');

export const waLink = (text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
export const mailLink = (subject, body) =>
  `mailto:${COACH.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;

export function renderContacts(root = document) {
  root.querySelectorAll('[data-wa]').forEach((a) => {
    a.href = waLink(t(a.dataset.wa, setupWords()));
    a.hidden = !number;
  });
  root.querySelectorAll('[data-mail]').forEach((a) => {
    // Big videos don't fit in an email, so those messages also ask for a link.
    const extra = a.dataset.mail.startsWith('msg.send.') ? `\n${t('msg.mailVideo')}` : '';
    a.href = mailLink(t(`${a.dataset.mail}.s`), t(a.dataset.mail, setupWords()) + extra);
  });
}
