// The message a player sends to their own coach, written from the report.
// English, Spanish and Lithuanian are complete; other languages use the report's own words.
import { reportLabels } from './languages.js';

const WORDS = {
  en: {
    title: 'Message for your coach', intro: 'Do you train with a coach? This message is ready to send. Change what you want, then copy it.',
    who: 'Your coach’s name', whoHint: 'optional', short: 'Short', full: 'With the drills explained', message: 'Your message',
    copy: 'Copy message', copied: 'Copied ✓', wa: 'Send on WhatsApp', mail: 'Send by email', subject: 'My padel video analysis',
    note: 'Your coach sees this report only. Your profile, orders and older reports stay private.',
    hi: 'Hi {coach}!', hiNo: 'Hi coach!', open: 'Coach Navid analysed my padel video. This is what I need to work on:',
    fix: 'Fix', drill: 'Drill', how: 'How', ask: 'Can we work on this in our next training?', url: 'Full analysis with the video:',
    seen: '{name} shared this analysis with you, their coach.', seenCta: 'Video analysis for your players', print: 'Save as PDF',
  },
  es: {
    title: 'Mensaje para tu entrenador', intro: '¿Entrenas con alguien? Este mensaje está listo para enviar. Cambia lo que quieras y cópialo.',
    who: 'Nombre de tu entrenador', whoHint: 'opcional', short: 'Corto', full: 'Con los ejercicios explicados', message: 'Tu mensaje',
    copy: 'Copiar mensaje', copied: 'Copiado ✓', wa: 'Enviar por WhatsApp', mail: 'Enviar por email', subject: 'Mi análisis de video de pádel',
    note: 'Tu entrenador solo ve este informe. Tu perfil, tus pedidos y tus informes anteriores siguen siendo privados.',
    hi: '¡Hola, {coach}!', hiNo: '¡Hola, coach!', open: 'Coach Navid ha analizado mi video de pádel. Esto es lo que tengo que trabajar:',
    fix: 'Corrección', drill: 'Ejercicio', how: 'Cómo', ask: '¿Lo trabajamos en el próximo entrenamiento?', url: 'El análisis completo con el video:',
    seen: '{name} comparte este análisis contigo, su entrenador.', seenCta: 'Análisis de video para tus jugadores', print: 'Guardar como PDF',
  },
  lt: {
    title: 'Žinutė jūsų treneriui', intro: 'Treniruojatės su treneriu? Ši žinutė paruošta siųsti. Pakeiskite, ką norite, ir nukopijuokite.',
    who: 'Trenerio vardas', whoHint: 'nebūtina', short: 'Trumpa', full: 'Su pratimų paaiškinimais', message: 'Jūsų žinutė',
    copy: 'Kopijuoti žinutę', copied: 'Nukopijuota ✓', wa: 'Siųsti per WhatsApp', mail: 'Siųsti el. paštu', subject: 'Mano padelio video analizė',
    note: 'Treneris matys tik šią ataskaitą. Jūsų profilis, užsakymai ir ankstesnės ataskaitos lieka privatūs.',
    hi: 'Sveiki, {coach}!', hiNo: 'Sveiki, treneri!', open: 'Treneris Navid išanalizavo mano padelio video. Štai ką turiu tobulinti:',
    fix: 'Pataisymas', drill: 'Pratimas', how: 'Kaip', ask: 'Ar galime prie to padirbėti per kitą treniruotę?', url: 'Visa analizė su video:',
    seen: '{name} dalijasi šia analize su jumis, savo treneriu.', seenCta: 'Video analizė jūsų žaidėjams', print: 'Išsaugoti PDF',
  },
};
export const coachWords = (lang) => {
  if (WORDS[lang]) return WORDS[lang];
  const L = reportLabels(lang);
  return { ...WORDS.en, title: L.coach, intro: L.coachIntro, wa: L.send, fix: L.fix, drill: L.drill, own: L.coachMsg };
};

const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
export function coachMessage({ items, lang, url, coach = '', full = false }) {
  const w = coachWords(lang);
  const list = items.filter((i) => i.title).map((i, n) => [
    `${n + 1}. ${oneLine(i.title)}`,
    ...(i.fix ? [`   ${w.fix}: ${oneLine(i.fix)}`] : []),
    ...(i.drillName ? [`   ${w.drill}: ${oneLine(i.drillName)}`] : []),
    ...(full && i.drillHow ? [`   ${w.own ? '' : `${w.how}: `}${oneLine(i.drillHow)}`] : []),
  ].join('\n')).join('\n\n');
  if (w.own) return w.own.replace('{url}', () => url).replace('{list}', () => `\n\n${list}`);
  const name = oneLine(coach).slice(0, 40);
  return [name ? w.hi.replace('{coach}', () => name) : w.hiNo, '', w.open, '', list, '', w.ask, '', w.url, url].join('\n');
}
