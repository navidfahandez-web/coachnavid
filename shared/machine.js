// Ball machine version of the drills (Tenniix first; the numbers work as a start for any machine).
// The speeds and heights are calculated for a padel ball and a machine on the service line of the other side,
// 55 cm high. They are starting values: where the ball lands decides. Change a ball here and every drill
// and every report that uses it changes too.
// speed km/h · up = height angle · spin rpm (minus = backspin) · side = degrees to the left or right · land = where it must land
export const BALLS = {
  front:   { speed: 59, up: 14, spin: 0, side: 8 },
  deep:    { speed: 60, up: 17, spin: 0, side: 8 },
  side:    { speed: 62, up: 16, spin: 0, side: 16 },
  high:    { speed: 49, up: 50, spin: 0, side: 8 },
  low:     { speed: 54, up: 12, spin: -800, side: 6 },
  volley:  { speed: 67, up: 13, spin: 0, side: 6 },
  lowvol:  { speed: 63, up: 11, spin: 0, side: 6 },
  fast:    { speed: 85, up: 10, spin: 0, side: 4 },
  line:    { speed: 85, up: 9, spin: 0, side: 4 },
  lob:     { speed: 49, up: 40, spin: 0, side: 6 },
  short:   { speed: 46, up: 42, spin: 0, side: 6 },
  deeplob: { speed: 48, up: 45, spin: 0, side: 6 },
};

// drill: [balls in one sequence (ball + f forehand, b backhand, m middle), seconds between balls, sequences per round, rounds]
const PLANS = {
  'Back-wall exits': ['deep-f deep-b', 6, 8, 3],
  'Side-wall double': ['side-f', 7, 10, 3],
  'Lob to the corner': ['front-f deep-b', 6, 5, 3],
  'Chiquita to the feet': ['front-f front-b', 5, 6, 3],
  'Two contact points': ['front-f', 5, 10, 2],
  'Catch, then hit': ['deep-f', 7, 15, 2],
  'High ball off the glass': ['high-f', 8, 8, 3],
  'Three directions': ['front-f', 5, 9, 3],
  'Before or after the glass': ['front-f deep-f deep-f front-f deep-f', 6, 2, 3],
  'Two hands back': ['front-b', 5, 10, 3],
  'Glass, lob and go': ['deep-f volley-f', 8, 6, 4],
  'Semi open, then hit': ['side-f', 7, 10, 2],
  'Space from the side glass': ['side-f', 8, 8, 3],
  'Side glass: easy or difficult': ['side-f deep-f side-f front-f', 8, 2, 3],
  'Bajada or lob': ['high-f deep-f deep-f high-f deep-f', 8, 2, 3],
  'Bajada, then the net': ['high-f volley-f', 8, 5, 4],
  'High window': ['front-f front-b', 6, 5, 3],
  'Lob: line or cross': ['front-f', 6, 10, 2],
  'Heavy or light lob': ['front-f deep-b', 7, 4, 3],
  'Block volley wall': ['fast-m', 4, 12, 4],
  'Volley to the glass': ['volley-f volley-b', 4, 8, 3],
  'Low volley ladder': ['lowvol-f lowvol-b', 4, 5, 3],
  'Ball at the feet': ['low-m', 5, 12, 3],
  'Soft hand': ['volley-m', 5, 10, 3],
  'Squeeze the floor': ['volley-f', 4, 12, 3],
  'Volley: cross or line': ['volley-f', 4, 10, 3],
  'Other hand on the racket': ['volley-b', 5, 12, 3],
  'Volley with a choice': ['lowvol-f volley-f short-f', 5, 4, 3],
  'Block from the line': ['line-m', 5, 10, 3],
  'Volley or half-volley': ['low-m lowvol-m', 5, 5, 3],
  'Deep, deep, short': ['volley-f volley-f volley-f', 4, 8, 2],
  'High five': ['volley-m', 5, 10, 2],
  'Bandeja shadow + feed': ['lob-f', 8, 10, 3],
  'Víbora to the side wall': ['lob-f', 8, 10, 3],
  'Smash decision drill': ['short-f deeplob-f short-f deeplob-f deeplob-f', 8, 2, 3],
  'Brush the clock': ['lob-f', 8, 10, 3],
  'Gancho on the wrong side': ['lob-b', 8, 8, 3],
  'From gancho to rulo': ['lob-b', 8, 8, 4],
  'Go up to the ball': ['short-f', 8, 6, 4],
  'High off the back glass': ['short-f', 8, 6, 3],
  'Fast and low': ['short-f', 8, 8, 3],
  'Bandeja with two targets': ['lob-f volley-f', 8, 8, 3],
  'Both feet, then brush': ['lob-f', 8, 8, 3],
  'Víbora or bandeja': ['lob-f deeplob-f lob-f', 8, 3, 3],
  'Gancho or rulo': ['lob-b', 8, 8, 3],
  'Hand up, then smash': ['short-f', 8, 6, 3],
  'Smash and ready': ['short-f volley-f', 6, 5, 4],
  'Bow and brush': ['short-f', 8, 5, 4],
  'Por 4 or keep the net': ['short-f deeplob-f deeplob-f short-f', 8, 2, 3],
  'Let it go or take it': ['lob-f deeplob-f lob-f deeplob-f deeplob-f', 8, 2, 3],
  'Turn, run, wait': ['deeplob-f', 8, 5, 4],
  'Step up to the weak ball': ['deep-f low-m deep-b low-m', 7, 2, 3],
  'Punish the high one': ['line-m short-f line-m', 6, 3, 3],
  'Volley and lob': ['lowvol-m lob-f', 6, 4, 4],
  'Easy or difficult': ['front-f deep-b front-b deep-f deep-b', 7, 2, 3],
};
// The ball machine option is hidden everywhere until Navid has tested the balls on court. Then: true.
export const MACHINE_ON = false;
export const MACHINE_DRILLS = Object.keys(PLANS);
export const hasMachine = (name) => MACHINE_ON && Object.hasOwn(PLANS, name ?? '');
export const MACHINES = { no: 'No ball machine', tenniix: 'Tenniix', other: 'Another ball machine' };

const WORDS = {
  en: {
    how: 'How do you practise?', partner: 'With a partner', machine: 'With a ball machine', title: 'Ball machine settings',
    place: 'Machine: on the service line of the other side, in the middle, facing you.',
    speed: 'speed {n} km/h', up: 'height {n}°', flat: 'no spin', back: 'backspin {n} rpm', top: 'topspin {n} rpm',
    f: '{n}° to your forehand side', b: '{n}° to your backhand side', m: 'straight to you',
    plan: '{every} seconds between balls. Play the sequence {times} times, rest 1 minute. {rounds} rounds.',
    plan1: '{every} seconds between balls. {times} balls, rest 1 minute. {rounds} rounds.',
    tenniix: 'In the Tenniix app: switch to Padel and open Custom. Add one ball for each line and save it.',
    check: 'These are starting settings. Where the ball lands is what counts: change the speed a little until it is right.',
    alone: 'Nobody there to call? Decide before the machine shoots and say it out loud. Without a partner, skip what needs one.',
    safe: 'Stay out of the line of the machine, and switch it off before you pick up balls in front of it.',
    balls: {
      front: ['Ball before the glass', 'lands about 4 m before the back glass'], deep: ['Ball to the back glass', 'lands 2 to 3 m before the back glass'],
      side: ['Ball to the side glass', 'lands about 1 m before the side glass, 3 m before the back glass'], high: ['High ball off the glass', 'lands 2 m before the back glass and comes off high'],
      low: ['Low, slow ball', 'lands 4 m behind the net'], volley: ['Normal volley ball', 'reaches you at chest height, 2 to 3 m from the net'],
      lowvol: ['Low volley ball', 'reaches you at knee height, 3 m from the net'], fast: ['Fast ball at the net', 'reaches you at chest height, 2 to 3 m from the net'],
      line: ['Fast ball on the line', 'reaches you between knee and chest in the transition area'], lob: ['Lob', 'above your head 5 to 6 m from the net'],
      short: ['Short, high lob', 'above your head 3 to 4 m from the net'], deeplob: ['Deep lob', 'lands 2 m before the back glass'],
    },
  },
  es: {
    how: '¿Cómo entrenas?', partner: 'Con un compañero', machine: 'Con máquina lanzapelotas', title: 'Ajustes de la máquina',
    place: 'Máquina: en la línea de saque del otro lado, en el centro, mirando hacia ti.',
    speed: 'velocidad {n} km/h', up: 'altura {n}°', flat: 'sin efecto', back: 'cortado {n} rpm', top: 'liftado {n} rpm',
    f: '{n}° hacia tu lado de drive', b: '{n}° hacia tu lado de revés', m: 'directa hacia ti',
    plan: '{every} segundos entre bolas. Haz la secuencia {times} veces y descansa 1 minuto. {rounds} series.',
    plan1: '{every} segundos entre bolas. {times} bolas y descansa 1 minuto. {rounds} series.',
    tenniix: 'En la app de Tenniix: cambia a Padel y abre Custom. Añade una bola por cada línea y guárdalo.',
    check: 'Son ajustes para empezar. Lo importante es dónde bota la bola: cambia un poco la velocidad hasta que sea correcto.',
    alone: '¿No hay nadie que te avise? Decide antes de que la máquina lance y dilo en voz alta. Sin compañero, salta lo que lo necesite.',
    safe: 'No te pongas en la línea de tiro de la máquina y apágala antes de recoger bolas delante de ella.',
    balls: {
      front: ['Bola antes del cristal', 'bota a unos 4 m del cristal de fondo'], deep: ['Bola al cristal de fondo', 'bota a 2 o 3 m del cristal de fondo'],
      side: ['Bola al cristal lateral', 'bota a 1 m del cristal lateral y a 3 m del cristal de fondo'], high: ['Bola alta de cristal', 'bota a 2 m del cristal de fondo y sale alta'],
      low: ['Bola baja y lenta', 'bota a 4 m de la red'], volley: ['Bola de volea normal', 'te llega a la altura del pecho, a 2 o 3 m de la red'],
      lowvol: ['Bola de volea baja', 'te llega a la altura de la rodilla, a 3 m de la red'], fast: ['Bola rápida en la red', 'te llega a la altura del pecho, a 2 o 3 m de la red'],
      line: ['Bola rápida en la línea', 'te llega entre la rodilla y el pecho en la zona de transición'], lob: ['Globo', 'por encima de tu cabeza, a 5 o 6 m de la red'],
      short: ['Globo corto y alto', 'por encima de tu cabeza, a 3 o 4 m de la red'], deeplob: ['Globo profundo', 'bota a 2 m del cristal de fondo'],
    },
  },
  lt: {
    how: 'Kaip treniruojatės?', partner: 'Su partneriu', machine: 'Su kamuoliukų mašina', title: 'Kamuoliukų mašinos nustatymai',
    place: 'Mašina: kitos pusės padavimo linijos viduryje, nukreipta į jus.',
    speed: 'greitis {n} km/h', up: 'aukštis {n}°', flat: 'be sukimo', back: 'apatinis sukimas {n} aps./min.', top: 'viršutinis sukimas {n} aps./min.',
    f: '{n}° į jūsų dešinio smūgio (forehand) pusę', b: '{n}° į jūsų kairio smūgio (backhand) pusę', m: 'tiesiai į jus',
    plan: 'Tarp kamuoliukų {every} sek. Seką kartokite {times} k., tada 1 min. poilsio. Serijų: {rounds}.',
    plan1: 'Tarp kamuoliukų {every} sek. Kamuoliukų: {times}, tada 1 min. poilsio. Serijų: {rounds}.',
    tenniix: '„Tenniix“ programėlėje įjunkite Padel ir atidarykite Custom. Kiekvienai eilutei pridėkite po kamuoliuką ir išsaugokite.',
    check: 'Tai pradiniai nustatymai. Svarbiausia, kur nukrenta kamuoliukas: po truputį keiskite greitį, kol bus tinkamai.',
    alone: 'Nėra kas pasako? Nuspręskite prieš mašinai iššaunant ir pasakykite garsiai. Jei treniruojatės be partnerio, praleiskite tai, kam jo reikia.',
    safe: 'Nestovėkite mašinos šaudymo linijoje ir išjunkite ją prieš rinkdami kamuoliukus priešais ją.',
    balls: {
      front: ['Kamuoliukas prieš stiklą', 'nukrenta apie 4 m iki galinio stiklo'], deep: ['Kamuoliukas į galinį stiklą', 'nukrenta 2–3 m iki galinio stiklo'],
      side: ['Kamuoliukas į šoninį stiklą', 'nukrenta apie 1 m iki šoninio ir 3 m iki galinio stiklo'], high: ['Aukštas kamuoliukas nuo stiklo', 'nukrenta 2 m iki galinio stiklo ir atšoka aukštai'],
      low: ['Žemas, lėtas kamuoliukas', 'nukrenta 4 m už tinklo'], volley: ['Įprastas kamuoliukas volėjai', 'atskrieja krūtinės aukštyje, 2–3 m nuo tinklo'],
      lowvol: ['Žemas kamuoliukas volėjai', 'atskrieja kelių aukštyje, 3 m nuo tinklo'], fast: ['Greitas kamuoliukas prie tinklo', 'atskrieja krūtinės aukštyje, 2–3 m nuo tinklo'],
      line: ['Greitas kamuoliukas ties linija', 'atskrieja tarp kelių ir krūtinės pereinamojoje zonoje'], lob: ['Lobas', 'virš galvos, 5–6 m nuo tinklo'],
      short: ['Trumpas aukštas lobas', 'virš galvos, 3–4 m nuo tinklo'], deeplob: ['Gilus lobas', 'nukrenta 2 m iki galinio stiklo'],
    },
  },
};
export const machineWords = (lang) => WORDS[lang] ?? WORDS.en;
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

// { balls: [{ name, settings, land }], plan } for one drill, in the player's words; null when it needs a partner
export function machinePlan(name, lang) {
  if (!hasMachine(name)) return null;
  const w = machineWords(lang);
  const [seq, every, times, rounds] = PLANS[name];
  const balls = seq.split(' ').map((x) => {
    const [id, dir] = x.split('-');
    const b = BALLS[id];
    const spin = b.spin ? fill(b.spin < 0 ? w.back : w.top, { n: Math.abs(b.spin) }) : w.flat;
    return { name: w.balls[id][0], land: w.balls[id][1], settings: [fill(w.speed, { n: b.speed }), fill(w.up, { n: b.up }), spin, fill(w[dir], { n: b.side })].join(' · ') };
  });
  return { balls, plan: fill(balls.length > 1 ? w.plan : w.plan1, { every, times, rounds }) };
}
// The drill whose machine version a report's fix shows ('' = none; older reports: by the drill's name)
export const machineOf = (i) => i?.machine ?? (hasMachine(i?.drillName) ? i.drillName : '');
