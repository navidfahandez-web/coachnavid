// Video analysis reports — what each plan's report contains, the scorecard areas,
// the drill library Navid picks from, and the labels for the student's report page.

// Match Report scorecard (1–10 each)
export const AREAS = [
  { id: 'ground', es: 'Golpes de fondo y paredes', en: 'Groundstrokes & walls', lt: 'Smūgiai nuo žemės ir sienos', shots: [
    { id: 'fh_before', es: 'Derecha antes del cristal', en: 'Forehand before the glass', lt: 'Forhendas prieš sieną' },
    { id: 'bh_before', es: 'Revés antes del cristal', en: 'Backhand before the glass', lt: 'Bekhendas prieš sieną' },
    { id: 'fh_after', es: 'Derecha con salida de cristal', en: 'Forehand after the back glass', lt: 'Forhendas po galinės sienos' },
    { id: 'bh_after', es: 'Revés con salida de cristal', en: 'Backhand after the back glass', lt: 'Bekhendas po galinės sienos' },
    { id: 'side_wall', es: 'Salida de pared lateral y doble pared', en: 'Side-wall & double-wall exits', lt: 'Šoninė ir dviguba siena' },
    { id: 'contrapared', es: 'Contrapared', en: 'Back-wall shot (contrapared)', lt: 'Contrapared' },
    { id: 'bajada', es: 'Bajada de pared', en: 'Attacking off the back wall (bajada)', lt: 'Bajada (puolimas nuo sienos)' },
    { id: 'chiquita', es: 'Chiquita', en: 'Chiquita', lt: 'Chiquita' },
    { id: 'lob', es: 'Globo defensivo (general)', en: 'Defensive lob (general)', lt: 'Gynybinis lobas (bendrai)' },
    { id: 'lob_before', es: 'Globo antes del cristal', en: 'Lob before the glass', lt: 'Lobas prieš sieną' },
    { id: 'lob_after', es: 'Globo después del cristal', en: 'Lob after the glass', lt: 'Lobas po sienos' },
    { id: 'back_block_volley', es: 'Volea de bloqueo desde el fondo (transición)', en: 'Block volley from the back (transition)', lt: 'Blokuojantis voledžas iš galo (perėjimas)' },
    { id: 'approach_volley', es: 'Volea de aproximación (subiendo a la red)', en: 'Approach volley (moving to the net)', lt: 'Artėjimo voledžas (einant prie tinklo)' },
    { id: 'serve', es: 'Saque', en: 'Serve', lt: 'Padavimas' },
    { id: 'return', es: 'Resto', en: 'Return of serve', lt: 'Padavimo priėmimas' },
  ] },
  { id: 'volley', es: 'Voleas y juego en la red', en: 'Volleys & net play', lt: 'Voledžiai ir žaidimas prie tinklo', shots: [
    { id: 'fh_volley', es: 'Volea de derecha', en: 'Forehand volley', lt: 'Forhendo voledžas' },
    { id: 'bh_volley', es: 'Volea de revés', en: 'Backhand volley', lt: 'Bekhendo voledžas' },
    { id: 'low_volley', es: 'Volea baja', en: 'Low volley', lt: 'Žemas voledžas' },
    { id: 'block_volley', es: 'Volea de bloqueo a bolas rápidas', en: 'Block volley vs hard balls', lt: 'Blokuojantis voledžas' },
    { id: 'half_volley', es: 'Bote pronto', en: 'Half-volley (bote pronto)', lt: 'Pusvoledis (bote pronto)' },
    { id: 'drop_volley', es: 'Dejada de volea', en: 'Drop volley (dejada)', lt: 'Trumpas voledžas (dejada)' },
    { id: 'lob_volley', es: 'Globo de volea', en: 'Lob from the volley (globo de volea)', lt: 'Lobas iš voledžo' },
  ] },
  { id: 'overhead', es: 'Golpes por encima de la cabeza (bandeja, víbora, remate)', en: 'Overheads (bandeja, víbora, smash)', lt: 'Smūgiai virš galvos (bandeja, víbora, smash)', shots: [
    { id: 'bandeja', es: 'Bandeja', en: 'Bandeja', lt: 'Bandeja' },
    { id: 'vibora', es: 'Víbora', en: 'Víbora', lt: 'Víbora' },
    { id: 'rulo', es: 'Rulo', en: 'Rulo (topspin overhead)', lt: 'Rulo (smūgis su sukimu)' },
    { id: 'gancho', es: 'Gancho', en: 'Hook (gancho)', lt: 'Gancho' },
    { id: 'flat_smash', es: 'Remate plano', en: 'Flat smash', lt: 'Plokščias smūgis' },
    { id: 'por3', es: 'Remate por 3', en: 'Kick smash out over the side (por 3)', lt: 'Smash per šoną (por 3)' },
    { id: 'por4', es: 'Remate por 4', en: 'Smash out over the back (por 4)', lt: 'Smash per galą (por 4)' },
    { id: 'winner_smash', es: 'Remate rápido, con rebote rápido y no alto', en: 'Winter smash: fast smash for a fast rebound, not a high one', lt: 'Greitas smash (greitas atšokimas, ne aukštas)' },
  ] },
  // Navid: "padel is about transitions". Forced = the opponent makes us change zone; wanted = we choose to.
  { id: 'transition', es: 'Transiciones', en: 'Transitions', lt: 'Perėjimai', shots: [
    { id: 'forced_overhead', es: 'Forzada: te hacen un globo en la red y mantienes la red con bandeja o víbora', en: 'Forced: lobbed at the net → overhead (bandeja / víbora) to keep the net', lt: 'Priverstinis: lobas prie tinklo → smūgis virš galvos' },
    { id: 'forced_glass', es: 'Forzada: te hacen un globo en la red y juegas después del cristal', en: 'Forced: lobbed at the net → back to play it after the glass', lt: 'Priverstinis: lobas → atgal, smūgis po sienos' },
    { id: 'forced_pushed', es: 'Forzada: una bola fuerte o profunda te echa atrás', en: 'Forced: pushed back by a hard / deep ball', lt: 'Priverstinis: atstumtas stipriu ar giliu kamuoliu' },
    { id: 'wanted_lob', es: 'Buscada: globo para subir a la red', en: 'Wanted: lob to take the net', lt: 'Norimas: lobas, kad užimtum tinklą' },
    { id: 'wanted_chiquita', es: 'Buscada: chiquita para subir a la red', en: 'Wanted: chiquita to take the net', lt: 'Norimas: chiquita, kad užimtum tinklą' },
    { id: 'wanted_approach', es: 'Buscada: subir después de una bola floja', en: 'Wanted: moving in after a weak ball', lt: 'Norimas: ėjimas į priekį po silpno kamuolio' },
    { id: 'transition_area', es: 'Estar en la zona de transición (en la línea) cuando la bola anterior lo permite', en: 'Standing in the transition area (on the line) when the previous ball allows it', lt: 'Stovėjimas perėjimo zonoje (ant linijos), kai leidžia ankstesnis kamuolys' },
    { id: 'transition_shot', es: 'Golpe de transición: castigar desde la zona de transición', en: 'Transition shot: punishing from the transition area', lt: 'Perėjimo smūgis: baudimas iš perėjimo zonos' },
  ] },
  { id: 'position', es: 'Posición y movimiento', en: 'Positioning & movement', lt: 'Pozicija ir judėjimas', shots: [
    { id: 'split_step', es: 'Split step', en: 'Split step', lt: 'Split step' },
    { id: 'wall_footwork', es: 'Giro y juego de pies hacia la pared', en: 'Turning & footwork to the wall', lt: 'Pasisukimas ir kojų darbas prie sienos' },
    { id: 'net_recovery', es: 'Recuperar la red después de un globo', en: 'Recovering to the net after a lob', lt: 'Grįžimas prie tinklo po lobo' },
    { id: 'pair_movement', es: 'Moverse juntos como pareja', en: 'Moving together as a pair', lt: 'Judėjimas kartu su partneriu' },
    { id: 'net_position', es: 'Posición y equilibrio en la red', en: 'Court position & balance at the net', lt: 'Pozicija ir pusiausvyra prie tinklo' },
  ] },
  { id: 'tactics', es: 'Táctica y decisiones', en: 'Tactics & decisions', lt: 'Taktika ir sprendimai', shots: [
    { id: 'shot_selection', es: 'Elección del golpe', en: 'Shot selection', lt: 'Smūgių pasirinkimas' },
    { id: 'time_earn', es: 'Ganar tiempo (globo alto, bola lenta si estás fuera de sitio)', en: 'Earning time (high lob, slow ball when out of position)', lt: 'Laiko laimėjimas (aukštas lobas, lėtas kamuolys)' },
    { id: 'time_remove', es: 'Quitar tiempo (globo rápido, globo paralelo, jugar más cerca)', en: 'Removing time (fast lob, lob down the line, playing closer)', lt: 'Laiko atėmimas (greitas lobas, lobas lygiagrečiai, žaidimas arčiau)' },
    { id: 'lob_or_chiquita', es: 'Globo o chiquita: la elección correcta', en: 'Lob or chiquita — the right choice', lt: 'Lobas ar chiquita – teisingas pasirinkimas' },
    { id: 'middle', es: 'Jugar por el medio', en: 'Playing through the middle', lt: 'Žaidimas per vidurį' },
    { id: 'patience', es: 'Paciencia y construcción del punto', en: 'Patience & building the point', lt: 'Kantrybė ir taško kūrimas' },
    { id: 'high_ball', es: 'Definir la bola alta', en: 'Finishing the high ball', lt: 'Aukšto kamuolio užbaigimas' },
    { id: 'big_points', es: 'Puntos importantes (30-30, iguales)', en: 'Big points (30–30, deuce)', lt: 'Svarbūs taškai (30–30, lygu)' },
  ] },
  { id: 'partner', es: 'Juego en pareja y comunicación', en: 'Partner play & communication', lt: 'Žaidimas su partneriu ir komunikacija', shots: [
    { id: 'calling', es: 'Cantar las bolas', en: 'Calling balls', lt: 'Kamuolių šaukimas' },
    { id: 'cover_middle', es: 'Cubrir el medio', en: 'Covering the middle', lt: 'Vidurio dengimas' },
    { id: 'switches', es: 'Cambios', en: 'Switches (cambios)', lt: 'Pasikeitimai (cambios)' },
    { id: 'support', es: 'Apoyo y lenguaje corporal', en: 'Support & body language', lt: 'Palaikymas ir kūno kalba' },
  ] },
  { id: 'physical', es: 'Condición física', en: 'Physical condition', lt: 'Fizinė forma', shots: [
    { id: 'speed', es: 'Velocidad y reacción', en: 'Speed & reaction', lt: 'Greitis ir reakcija' },
    { id: 'first_step', es: 'Explosividad en el primer paso', en: 'First-step explosiveness', lt: 'Pirmo žingsnio sprogstamumas' },
    { id: 'endurance', es: 'Resistencia (puntos largos, tercer set)', en: 'Endurance (long rallies, 3rd set)', lt: 'Ištvermė (ilgi taškai, 3 setas)' },
    { id: 'agility', es: 'Agilidad y cambios de dirección', en: 'Agility & change of direction', lt: 'Vikrumas ir krypties keitimas' },
    { id: 'low_positions', es: 'Posiciones bajas y flexibilidad', en: 'Low positions & flexibility', lt: 'Žemos pozicijos ir lankstumas' },
    { id: 'recovery', es: 'Recuperación entre puntos', en: 'Recovery between points', lt: 'Atsigavimas tarp taškų' },
  ] },
];
// Navid's methodology levels (amateur → high competition; professionals are out of scope)
// desc = DRAFT descriptions for the AI to sort tips by level — Navid to correct them.
export const LEVELS = [
  { n: 1, label: 'D-', desc: 'First months (Navid): stays behind the line, the net is not mandatory and the serve is played like a normal forehand. To move up: plays normal rallies, comfortable with balls before the glass; consistent sweet-spot contact (technique not good yet; a longer preparation is fine if the timing is good); first volleys from the back of the court, to avoid the glass when using it is still too hard.' },
  { n: 2, label: 'D', desc: 'Keeps short rallies; lets easy balls come off the back wall; volleys are mostly blocks; positions by instinct.' },
  { n: 3, label: 'D+', desc: 'Plays regular matches. The chiquita, the gancho, the flat smash on easy balls and the slice bandeja start. The lob gets deeper, before and after the glass, and the pair moves up behind a good one. Starts to follow the serve to the net when ready.' },
  { n: 4, label: 'C-', desc: 'The same shots as D+ with more quality: deeper lobs and bandejas, firm volleys with a split step, better distance from the glass. Knows why to earn time, and wins more points at the net than before.' },
  { n: 5, label: 'C', desc: 'Starts to choose where to play: middle, feet, corner or line. The bajada, the contrapared off the back glass, the rulo, the winter smash and the drop volley start. Reads both double-wall exits and follows the chiquita into the transition area.' },
  { n: 6, label: 'C+', desc: 'Accuracy becomes reliable in most shots. The víbora, por 3, por 4 and the lob-volley start on comfortable balls. Knows when to smash and when to play a bandeja, and uses the transition area when the previous ball allows it.' },
  { n: 7, label: 'B-', desc: 'Varies overheads (bandeja, víbora, first por 3); attacking bajadas; game plans; solid defence under pressure.' },
  { n: 8, label: 'B', desc: 'League/tournament player: finishes high balls (por 3 / por 4), dominates the net, few unforced errors.' },
  { n: 9, label: 'B+', desc: 'High regional competition: complete game, tactical and physical consistency under pressure.' },
  { n: 10, label: 'A', desc: 'Top amateur / national competition level (below professional).' },
];
export const levelsText = () => LEVELS.map((l) => `${l.n} ${l.label}: ${l.desc}`).join('\n');
export const levelLabel = (n) => LEVELS.find((l) => l.n === Math.round(Number(n)))?.label ?? '';

export const SHOTS = AREAS.flatMap((a) => a.shots.map((s) => ({ ...s, area: a.id })));

// Area score = what Navid typed, else the average of the shots he scored.
export function areaScore(s) {
  if (Number.isFinite(s?.score)) return s.score;
  const v = Object.values(s?.shots ?? {}).map((x) => x?.score).filter(Number.isFinite);
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
}

// Report kinds. A Progress Plan is made of Shot Improvement and Match Report reports.
export const KINDS = {
  quick: { name: 'Shot Improvement', items: 3, scores: false, weeks: 0, media: 'voice' },
  match: { name: 'Match Report', items: 3, scores: true, weeks: 3, media: 'video' },
};
// Shot Improvement packs: 3 errors for each shot
export const maxItems = (kind, shots = 1) => KINDS[kind].items * (kind === 'quick' ? Math.min(3, Math.max(1, Number(shots) || 1)) : 1);
// A pack has one video per shot: each error box knows its own video (older reports: the report's video)
export const itemVideo = (r, i) => i?.videoFileId || r.videoFileId || null;
export const kindForPlan = (plan) => (plan === 'match' ? 'match' : 'quick');

export const DRILLS = [
  { area: 'ground', name: 'Back-wall exits', how: 'Partner feeds deep to the back wall. Let it bounce off the wall, turn your shoulders early and lift the ball cross-court. 3 × 15 balls each side.' },
  { area: 'ground', name: 'Side-wall double', how: 'Feeds into the side wall then back wall. Focus on staying low and letting the ball come to you. 3 × 10 balls.' },
  { area: 'ground', name: 'Lob to the corner', how: 'From the back of the court, defend every feed with a high lob to the opponent’s backhand corner. Target: 7/10 land in the last 2 metres.' },
  { area: 'ground', name: 'Chiquita to the feet', how: 'From the baseline, play soft low balls to the net player’s feet. Score a point every time the ball dips below the net tape. 3 × 12 balls.' },
  { area: 'volley', name: 'Block volley wall', how: 'Stand at the net, partner hits hard at your body. Short backswing, firm wrist, just block it deep. 4 × 12 balls.' },
  { area: 'volley', name: 'Volley to the glass', how: 'Volley every feed deep and down the middle so it reaches the back glass. Recover your split step after each ball. 3 × 15 balls.' },
  { area: 'volley', name: 'Low volley ladder', how: 'Feeds below the net height. Bend your knees (not your back), open the racket face, play deep. Count 10 in a row.' },
  { area: 'overhead', name: 'Bandeja shadow + feed', how: '10 shadow swings sideways-on, racket high, then 3 × 10 fed lobs. Aim deep cross-court with slice, and come back to the net after every ball.' },
  { area: 'overhead', name: 'Víbora to the side wall', how: 'Fed lobs to your forehand side. Hit with side spin so the ball hits the side wall low. 3 × 10 balls, rest 30 seconds between sets.' },
  { area: 'overhead', name: 'Smash decision drill', how: 'Partner feeds mixed lobs. Short ones: flat smash (x3) or por 3. Deep ones: bandeja and hold the net. Call your choice out loud before hitting.' },
  { area: 'position', name: 'Split-step timing', how: 'Play a rally at walking pace; split step every time the opponent touches the ball. Partner calls “late” when you miss it. 5 minutes.' },
  { area: 'position', name: 'Move as a pair (rope drill)', how: 'Hold an imaginary 3 m rope with your partner. Coach points left/right/forward/back and you both move together. 6 × 30 seconds.' },
  { area: 'position', name: 'Net recovery', how: 'After every lob you defend, move up to the net in 3 steps. Partner feeds the next ball as soon as you play. 4 × 8 balls.' },
  { area: 'tactics', name: 'Middle is king', how: 'Play points where every ball down the middle scores double. Learn to aim between the opponents to create confusion.' },
  { area: 'tactics', name: 'Lob and take the net', how: 'Play points from the back: you can only win the point by lobbing and taking the net. 10 points per game.' },
  { area: 'tactics', name: 'Patience game', how: 'Rally from the back: no attacking shot until the ball has crossed the net 6 times. Builds patience and better shot choice.' },
  { area: 'partner', name: 'Call every ball', how: 'Play 15 minutes where every ball must be called (“mine”, “yours”, “out”). Any silent ball = point lost.' },
  { area: 'partner', name: 'Cover the middle', how: 'On every ball down the middle, the player with the forehand in the middle takes it. Play 10 points and review who took each ball.' },
];

// Labels on the student's report page
export const REPORT_LABELS = {
  en: {
    report: 'Video analysis', for: 'for', by: 'by Coach Navid Fahandezh · Technical Director, Padel Beast',
    summary: 'Summary', strengths: 'What you do well', errors: 'Key errors', fixes: 'Top 3 fixes',
    fix: 'The fix', drill: 'Drill', watch: 'Watch', scorecard: 'Scorecard', prev: 'last time',
    plan: '3-week practice plan', week: 'Week', voice: 'Voice note from Navid', voiceover: 'Navid’s voice-over on your key moments',
    video: 'Your video', closing: 'Final word', pdf: 'Download PDF', history: 'Your earlier reports',
    book: 'Book a lesson with Navid', draft: 'Draft preview — the student can’t see this yet.',
    progress: 'Track your progress across all your reports', progressCta: 'See your progress →',
    coach: 'For your coach', coachIntro: 'Working with a coach? Send them this report — here are your priorities at a glance.',
    moment: 'Moment', mistake: 'What to fix', cue: 'The cue', send: 'Send to my coach on WhatsApp', share: 'Share report', copy: 'Copy link', copied: 'Link copied ✓',
    coachMsg: 'Hi coach! Here is my padel video analysis by Coach Navid (Padel Beast): {url}\nMy priorities: {list}',
  },
  lt: {
    report: 'Video analizė', for: '', by: 'treneris Navid Fahandezh · Padel Beast techninis direktorius',
    summary: 'Santrauka', strengths: 'Ką darote gerai', errors: 'Pagrindinės klaidos', fixes: '3 svarbiausi pataisymai',
    fix: 'Pataisymas', drill: 'Pratimas', watch: 'Žiūrėti', scorecard: 'Įvertinimas', prev: 'praėjusį kartą',
    plan: '3 savaičių treniruočių planas', week: 'Savaitė', voice: 'Navid balso žinutė', voiceover: 'Navid komentarai apie svarbiausius momentus',
    video: 'Jūsų video', closing: 'Paskutinis žodis', pdf: 'Atsisiųsti PDF', history: 'Ankstesnės ataskaitos',
    book: 'Užsisakyti treniruotę su Navid', draft: 'Juodraštis — mokinys jo dar nemato.',
    progress: 'Stebėkite savo pažangą per visas ataskaitas', progressCta: 'Mano pažanga →',
    coach: 'Jūsų treneriui', coachIntro: 'Treniruojatės su treneriu? Nusiųskite jam šią ataskaitą – čia jūsų prioritetai trumpai.',
    moment: 'Momentas', mistake: 'Ką taisyti', cue: 'Patarimas', send: 'Nusiųsti treneriui per WhatsApp', share: 'Dalintis ataskaita', copy: 'Kopijuoti nuorodą', copied: 'Nuoroda nukopijuota ✓',
    coachMsg: 'Sveiki, treneri! Štai mano padelio video analizė, kurią parengė treneris Navid (Padel Beast): {url}\nMano prioritetai: {list}',
  },
};

// "3:12" / "1:03:12" → seconds (null if not a time)
export function toSeconds(t) {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(String(t ?? '').trim());
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

// The numbers of a report as [label, value]: the rating of each shot, then what was counted in the video
export const statRows = (r) => [
  ...(r.shotRatings ?? []).map((x) => { const s = SHOTS.find((y) => y.id === x.shot); return [s?.[r.lang] ?? s?.en ?? x.shot, `${x.score}/10`]; }),
  ...(r.stats ?? []).map((x) => [x.label, x.value]),
];

// The finished video goes to the player as a file in the email. Gmail stops at 18 MB; above 14 MB some mailboxes refuse it.
export const MAX_MAIL_VIDEO = 18e6;
export const SAFE_MAIL_VIDEO = 14e6;
