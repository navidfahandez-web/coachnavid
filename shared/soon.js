// Navid, 1 Jan 2027: drills are live, one by one: the player sees a drill only when Navid ticked it for that report
// (drillOk). A drill filled in by the AI, by a mistake button or from a report file stays hidden until he ticks it.
export const showsDrill = (i) => i?.drillOk === true && Boolean(i.drillName || i.drillHow);

// Fitness exercises: not for players until Navid has checked all of them. When he says they are ready: true.
export const FITNESS_ON = false;

const SOON = {
  en: ['Fitness exercises', 'Coming soon'],
  es: ['Ejercicios de preparación física', 'Próximamente'],
  lt: ['Fizinio pasirengimo pratimai', 'Jau greitai'],
};
export const fitnessSoon = (lang) => { const [title, text] = SOON[lang] ?? SOON.en; return { title, text }; };

// What a player (or the player's coach) may see of a report. The 3-week plan names drills nobody ticked, and the
// ball machine is not tested on court: both stay out.
export const forPlayer = (r) => ({
  ...r, weeks: [], items: (r.items ?? []).map((i) => ({ ...i, machine: '', ...(showsDrill(i) ? {} : { drillName: '', drillHow: '' }) })),
});
