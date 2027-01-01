// The look of the emails to customers: dark header with the logo, where the order is now, one clear button
// and Navid's signature. Tables and inline styles only, because email apps ignore style sheets.
import { dirOf, reportLabels } from '../../shared/languages.js';

const SITE = 'https://coachnavid.com';
const PHONE = '+971 56 167 7227';
const FONT = "'Plus Jakarta Sans', -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const INK = '#17171a', GREY = '#5d5c5a', LINE = '#e4e2dd', ACCENT = '#ff5b1f';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const WORDS = {
  en: {
    steps: ['Video received', 'Payment', 'Your analysis'], done: 'Done', checking: 'Navid is checking it', later: 'Navid will contact you', soon: 'Within 24 hours',
    profile: 'Open my profile', report: 'Open my report', ready: 'Your analysis is ready', whatsapp: 'WhatsApp', role: 'Padel coach',
  },
  es: {
    steps: ['Video recibido', 'Pago', 'Tu análisis'], done: 'Listo', checking: 'Navid lo está comprobando', later: 'Navid te escribirá', soon: 'En 24 horas',
    profile: 'Abrir mi perfil', report: 'Abrir mi informe', ready: 'Tu análisis está listo', whatsapp: 'WhatsApp', role: 'Entrenador de pádel',
  },
  lt: {
    steps: ['Video gautas', 'Mokėjimas', 'Jūsų analizė'], done: 'Atlikta', checking: 'Navid tikrina', later: 'Navid susisieks', soon: 'Per 24 valandas',
    profile: 'Atidaryti mano profilį', report: 'Atidaryti ataskaitą', ready: 'Jūsų analizė paruošta', whatsapp: 'WhatsApp', role: 'Padelio treneris',
  },
};
export const mailWords = (lang) => WORDS[lang] ?? { ...WORDS.en, report: reportLabels(lang).report, ready: reportLabels(lang).report };

const p = (html, style = '') => `<p style="margin:0 0 16px;font:400 16px/1.55 ${FONT};color:${INK};${style}">${html}</p>`;
export const para = (text) => p(esc(text).replace(/\n/g, '<br>'));
// "What happens next: …" → the part before the colon in bold
export const lead = (text) => { const i = text.indexOf(': '); return i > 0 ? p(`<b>${esc(text.slice(0, i + 1))}</b> ${esc(text.slice(i + 2))}`) : para(text); };
export const button = (label, url) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px"><tr>
<td bgcolor="${ACCENT}" style="border-radius:999px"><a href="${esc(url)}" style="display:inline-block;padding:15px 28px;font:700 16px/1.2 ${FONT};color:${INK};text-decoration:none;border-radius:999px">${esc(label)}</a></td>
</tr></table>`;
export const link = (label, url) => p(`<a href="${esc(url)}" style="color:#b8380c;font-weight:700">${esc(label)}</a>`);
// Label and value, one line each
export const details = (rows) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;border-top:1px solid ${LINE}">${rows.map(([k, v]) => `<tr>
<td style="padding:12px 12px 12px 0;border-bottom:1px solid ${LINE};font:400 15px/1.4 ${FONT};color:${GREY}">${esc(k)}</td>
<td align="right" style="padding:12px 0;border-bottom:1px solid ${LINE};font:700 15px/1.4 ${FONT};color:${INK}">${esc(v)}</td></tr>`).join('')}</table>`;

// Where the order is now. state: 'done' | 'now' | ''
function tracker(names, steps) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px"><tr>${steps.map(([state, note], i) => `
<td width="33%" valign="top" style="padding-${i < 2 ? 'right' : 'left'}:${i < 2 ? 8 : 0}px">
<div style="height:4px;font-size:0;line-height:0;border-radius:4px;background:${state ? ACCENT : '#3a3a3d'}">&nbsp;</div>
<div style="padding-top:10px;font:700 13px/1.35 ${FONT};color:${state ? '#f3f2ea' : '#a3a29b'}">${state === 'done' ? '✓&nbsp;' : ''}${esc(names[i])}</div>
<div style="padding-top:2px;font:400 12px/1.35 ${FONT};color:#a3a29b">${esc(note)}</div></td>`).join('')}</tr></table>`;
}
export function orderSteps(lang, payment, quick) {
  const w = mailWords(lang);
  const pay = { paid: ['done', w.done], claimed: ['now', w.checking], later: ['now', w.later] }[payment];
  return tracker(w.steps, [['done', w.done], pay, [payment === 'paid' ? 'now' : '', payment === 'paid' && quick ? w.soon : '']]);
}

export function page({ lang, title, preview, top = '', body, help }) {
  const w = mailWords(lang);
  const wa = `https://wa.me/${PHONE.replace(/\D/g, '')}`;
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${dirOf(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#ecebe8">
<div style="display:none;max-height:0;overflow:hidden">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ecebe8"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td bgcolor="#0d0d0e" style="padding:24px 24px 28px;border-radius:20px 20px 0 0">
<a href="${SITE}"><img src="${SITE}/assets/img/padel-beast-logo-sm.png" width="36" height="48" alt="Padel Beast" style="display:block;border:0;font:700 14px ${FONT};color:#f3f2ea"></a>
<h1 style="margin:24px 0 0;font:800 30px/1.15 ${FONT};color:#f3f2ea">${esc(title)}</h1>
${top}</td></tr>
<tr><td bgcolor="#ffffff" style="padding:28px 24px 12px">${body}</td></tr>
<tr><td bgcolor="#ffffff" style="padding:0 24px 28px;border-radius:0 0 20px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${LINE}"><tr>
<td width="56" valign="top" style="padding-top:20px"><img src="${SITE}/assets/img/navid-avatar.jpg" width="56" height="56" alt="" style="display:block;border-radius:50%"></td>
<td valign="top" style="padding:20px 14px 0">
<div style="font:700 16px/1.4 ${FONT};color:${INK}">Coach Navid</div>
<div style="font:400 14px/1.5 ${FONT};color:${GREY}">${esc(w.role)} · <a href="${SITE}" style="color:#b8380c">coachnavid.com</a></div>
${help ? `<div style="padding-top:10px;font:400 14px/1.5 ${FONT};color:${GREY}">${esc(help).replace(PHONE, () => `<a href="${wa}" style="color:#b8380c;white-space:nowrap" dir="ltr">${PHONE}</a>`)}</div>` : ''}
</td></tr></table></td></tr>
</table></td></tr></table></body></html>`;
}
