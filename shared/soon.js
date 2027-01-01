// Navid, 1 Jan 2027: no drills and no fitness exercises for players until he has checked all of them.
// Players get the video analysis and the shot report. Everything stays visible for Navid in the report builder.
// When he says they are ready: true.
export const DRILLS_ON = false;

const SOON = {
  en: ['Drills and fitness exercises', 'Coming soon'],
  es: ['Ejercicios de pádel y de preparación física', 'Próximamente'],
  lt: ['Padelio ir fizinio pasirengimo pratimai', 'Jau greitai'],
};
export const drillsSoon = (lang) => { const [title, text] = SOON[lang] ?? SOON.en; return { title, text }; };

// What a player (or the player's coach) may see of a report: the drills and the training plan built on them are left out
export const forPlayer = (r) => (DRILLS_ON ? r : {
  ...r, weeks: [], items: (r.items ?? []).map((i) => ({ ...i, drillName: '', drillHow: '', machine: '' })),
});
