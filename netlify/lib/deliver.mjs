// Ready-made messages that bring a finished analysis to the student.
// Email is the normal way; WhatsApp is for uploads from before we asked for an email address.
import { reportLabels } from '../../shared/languages.js';

const HELP = 'WhatsApp: +971 56 167 7227';
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const mailTo = (email, subject, text) => (email
  ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${text}\n${HELP}`.replace(/\n/g, '\r\n'))}` : '');
export const waTo = (phone, text) => `https://wa.me/${String(phone).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

// The "your analysis is ready" message, in the language of the report.
export function reportMessage(u, { lang, kindName, url }) {
  const say = { '{name}': u.firstName, '{kind}': kindName, '{url}': url };
  const text = reportLabels(lang).ready.replace(/\{(name|kind|url)\}/g, (m) => say[m]);
  const subject = `Coach Navid · ${kindName} · ${u.ref}`;
  return { whatsapp: waTo(u.phone, text), email: mailTo(u.email, subject, text), subject, text, lang, url };
}
