// Player progress: coachnavid.com/player/<token> — the player's rating, reports and orders. No videos here: they go to the player by email.
import { AREAS, KINDS } from '../../shared/report.js';
import { SHOT_GROUPS, isShot, shotName } from '../../shared/shots.js';
import { rewardAt } from '../../shared/loyalty.js';
import { demoPlayer } from '../../shared/demo.js';
import { FITNESS_ON, fitnessSoon } from '../../shared/soon.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const token = location.pathname.split('/').filter(Boolean).pop();
const round1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => (n === null || n === undefined ? '—' : Number.isInteger(n) ? String(n) : n.toFixed(1));
const mean = (v) => (v.length ? round1(v.reduce((s, n) => s + n, 0) / v.length) : null);

const T = {
  en: {
    last: 'Your last order', lastReport: 'Your last analysis', big: 'Biggest mistake', fix: 'The fix', drill: 'Your drill', good: 'What you do well', numbers: 'Your numbers', also: 'Also in this report', shotScore: 'Shot score', average: 'Average', noScore: 'Navid has not rated this shot yet',
    my: 'My shots', myNote: 'Send a shot and it opens here with Navid’s score. Send it again after a few weeks to see the change.',
    opened: '{n} of {m} shots open', unlock: 'Unlock: send your video', onIt: 'Navid is on it', rated: 'rated {n} times', once: 'First score. Send it again to see your progress.', sendAgain: 'Send it again', from: 'from {a} to {b}', same: 'same as before',
    loyal: 'Your rewards', pts: '{a} of {b} points', more: ['{n} more points to {goal}', '1 more point to {goal}'], goal: { 50: '50% off', 100: 'a free video' }, gift: '+1 welcome point', welcomeSoon: '+1 welcome point with your first order', what: { 50: '50% off', 100: 'free' }, tag: { 50: '50%<small>off</small>', 100: 'FREE' },
    nextIs: 'Your next video is {what}', now50: 'AED {price} instead of AED {full}', now100: 'Nothing to pay. Send your shot.', use: 'Use my reward', done: 'used', open: 'ready', checking: '+{n} when your payment is confirmed',
    loyalRules: 'Every video is 1 point, also inside a pack. Your first order gives you 1 point extra. A reward is for 1 shot in Shot Improvement. It waits for you until you use it.', pointsWord: 'points',
    orders: 'My orders', state: { pay: 'Payment open', checking: 'Checking your payment', analysis: 'Navid is on it', ready: 'Ready' }, stateNote: { analysis: 'You get an email when it is ready.', checking: 'Navid checks it and then starts.' },
    openReport: 'Open report', payNow: 'Finish payment', again: 'Send your next shot', welcome: 'Your first report will appear here.', welcomeText: 'You get an email when it is ready. Then you see your report and your rating on this page.',
    title: 'Your progress', now: 'Current average', change: 'Since first report',
    timeline: 'All your reports', fixes: 'Fixes',
    profile: 'Player profile', parts: 'Technique, tactics and more', keyNow: 'Now', keyFirst: 'First report',
    nowLabel: 'NOW',
    pillars: { technique: 'Technique', tactics: 'Tactics', movement: 'Movement', team: 'Teamwork', physical: 'Physical' },
    eye: { right: 'Right eye dominant', left: 'Left eye dominant', unclear: 'Dominant eye not clear' }, model: 'Compared with', plan: 'Progress Plan',
    rule: 'A good shot is a shot you can <em>repeat every time.</em>',
    first: 'First', latest: 'Latest', lesson: 'Lesson with Navid', nextFocus: 'Next focus',
    gwEntry: 'GlassWall AI analysis',
  },
  es: {
    last: 'Tu último pedido', lastReport: 'Tu último análisis', big: 'El error más grande', fix: 'La corrección', drill: 'Tu ejercicio', good: 'Lo que haces bien', numbers: 'Tus datos', also: 'También en este informe', shotScore: 'Nota del golpe', average: 'Media', noScore: 'Navid todavía no ha puntuado este golpe',
    my: 'Mis golpes', myNote: 'Envía un golpe y se abre aquí con la nota de Navid. Envíalo otra vez unas semanas después y mira cómo cambia.',
    opened: '{n} de {m} golpes abiertos', unlock: 'Desbloquear: envía tu video', onIt: 'Navid está en ello', rated: 'puntuado {n} veces', once: 'Primera nota. Envíalo otra vez para ver tu progreso.', sendAgain: 'Enviarlo otra vez', from: 'de {a} a {b}', same: 'igual que antes',
    loyal: 'Tus premios', pts: '{a} de {b} puntos', more: ['{n} puntos más para {goal}', '1 punto más para {goal}'], goal: { 50: 'un 50% de descuento', 100: 'un video gratis' }, gift: '+1 punto de bienvenida', welcomeSoon: '+1 punto de bienvenida con tu primer pedido', what: { 50: 'a mitad de precio', 100: 'gratis' }, tag: { 50: '50%<small>dto.</small>', 100: 'GRATIS' },
    nextIs: 'Tu próximo video es {what}', now50: 'AED {price} en lugar de AED {full}', now100: 'No pagas nada. Envía tu golpe.', use: 'Usar mi premio', done: 'usado', open: 'listo', checking: '+{n} cuando se confirme tu pago',
    loyalRules: 'Cada video es 1 punto, también dentro de un pack. Tu primer pedido te da 1 punto extra. El premio es para 1 golpe en Shot Improvement. Te espera hasta que lo uses.', pointsWord: 'puntos',
    orders: 'Mis pedidos', state: { pay: 'Pago pendiente', checking: 'Comprobando tu pago', analysis: 'Navid está en ello', ready: 'Listo' }, stateNote: { analysis: 'Recibirás un email cuando esté listo.', checking: 'Navid lo comprueba y empieza.' },
    openReport: 'Abrir informe', payNow: 'Terminar el pago', again: 'Envía tu próximo golpe', welcome: 'Tu primer informe aparecerá aquí.', welcomeText: 'Recibirás un email cuando esté listo. Entonces verás aquí tu informe y tu nota.',
    title: 'Tu progreso', now: 'Media actual', change: 'Desde el primer informe',
    timeline: 'Todos tus informes', fixes: 'Correcciones',
    profile: 'Perfil de jugador', parts: 'Técnica, táctica y más', keyNow: 'Ahora', keyFirst: 'Primer informe',
    nowLabel: 'AHORA',
    pillars: { technique: 'Técnica', tactics: 'Táctica', movement: 'Movimiento', team: 'Juego en pareja', physical: 'Físico' },
    eye: { right: 'Ojo dominante: derecho', left: 'Ojo dominante: izquierdo', unclear: 'Ojo dominante sin definir' }, model: 'Comparado con', plan: 'Progress Plan',
    rule: 'Un buen golpe es el que puedes <em>repetir siempre.</em>',
    first: 'Primero', latest: 'Último', lesson: 'Clase con Navid', nextFocus: 'Próximo objetivo',
    gwEntry: 'Análisis de GlassWall AI',
  },
  lt: {
    last: 'Paskutinis užsakymas', lastReport: 'Paskutinė analizė', big: 'Didžiausia klaida', fix: 'Kaip taisyti', drill: 'Jūsų pratimas', good: 'Ką darote gerai', numbers: 'Jūsų skaičiai', also: 'Taip pat šioje ataskaitoje', shotScore: 'Smūgio įvertinimas', average: 'Vidurkis', noScore: 'Navid dar neįvertino šio smūgio',
    my: 'Mano smūgiai', myNote: 'Atsiųskite smūgį ir jis čia atsirakins su Navid įvertinimu. Po kelių savaičių atsiųskite dar kartą ir pamatysite pokytį.',
    opened: 'Atrakinta smūgių: {n} iš {m}', unlock: 'Atrakinti: siųsti video', onIt: 'Navid analizuoja', rated: 'įvertinimų: {n}', once: 'Pirmas įvertinimas. Atsiųskite dar kartą ir pamatysite pažangą.', sendAgain: 'Siųsti dar kartą', from: 'nuo {a} iki {b}', same: 'kaip anksčiau',
    loyal: 'Jūsų dovanos', pts: 'Taškai: {a} iš {b}', more: ['Iki {goal} liko taškų: {n}', 'Iki {goal} liko 1 taškas'], goal: { 50: '50 % nuolaidos', 100: 'nemokamo video' }, gift: '+1 taškas dovanų', welcomeSoon: '+1 taškas dovanų su pirmu užsakymu', what: { 50: 'su 50 % nuolaida', 100: 'nemokamas' }, tag: { 50: '50%<small>nuolaida</small>', 100: '0 AED' },
    nextIs: 'Kitas jūsų video {what}', now50: 'AED {price} vietoj AED {full}', now100: 'Mokėti nereikia. Siųskite smūgį.', use: 'Naudoti dovaną', done: 'panaudota', open: 'paruošta', checking: '+{n}, kai bus patvirtintas mokėjimas',
    loyalRules: 'Kiekvienas video yra 1 taškas, taip pat ir pakete. Už pirmą užsakymą gaunate 1 tašką papildomai. Dovana skirta 1 smūgiui su Shot Improvement. Ji laukia, kol ją panaudosite.', pointsWord: 'taškai',
    orders: 'Mano užsakymai', state: { pay: 'Neapmokėta', checking: 'Tikrinamas mokėjimas', analysis: 'Navid analizuoja', ready: 'Paruošta' }, stateNote: { analysis: 'Kai bus paruošta, gausite el. laišką.', checking: 'Navid patikrins ir pradės.' },
    openReport: 'Atidaryti ataskaitą', payNow: 'Užbaigti mokėjimą', again: 'Siųsti kitą smūgį', welcome: 'Čia atsiras jūsų pirmoji ataskaita.', welcomeText: 'Kai ji bus paruošta, gausite el. laišką. Tada čia matysite ataskaitą ir įvertinimą.',
    title: 'Jūsų pažanga', now: 'Dabartinis vidurkis', change: 'Nuo pirmos ataskaitos',
    timeline: 'Visos jūsų ataskaitos', fixes: 'Pataisymai',
    profile: 'Žaidėjo profilis', parts: 'Technika, taktika ir kita', keyNow: 'Dabar', keyFirst: 'Pirma ataskaita',
    nowLabel: 'DABAR',
    pillars: { technique: 'Technika', tactics: 'Taktika', movement: 'Judėjimas', team: 'Komandinis žaidimas', physical: 'Fizinė forma' },
    eye: { right: 'Dominuoja dešinė akis', left: 'Dominuoja kairė akis', unclear: 'Dominuojanti akis neaiški' }, model: 'Lyginama su', plan: 'Progress Plan',
    rule: 'Geras smūgis – tai smūgis, kurį galite <em>pakartoti kiekvieną kartą.</em>',
    first: 'Pirmas', latest: 'Naujausias', lesson: 'Treniruotė su Navid', nextFocus: 'Kitas tikslas',
    gwEntry: 'GlassWall AI analizė',
  },
};

const day = (iso, lang) => new Date(iso).toLocaleDateString({ lt: 'lt-LT', es: 'es-ES' }[lang] ?? 'en-GB', { day: 'numeric', month: 'short' });

// Scorecard areas grouped the way Navid follows a player
const PILLARS = [['technique', ['ground', 'volley', 'overhead']], ['tactics', ['tactics', 'transition']], ['movement', ['position']], ['team', ['partner']], ['physical', ['physical']]];
const MODELS = { navid: 'Navid', coello: 'Coello', tapia: 'Tapia', galan: 'Galán', chingotto: 'Chingotto', lebron: 'Lebrón', augsburger: 'Augsburger' };

// Race gauge, 0–10: orange arc = now, white mark = first Match Report
function gauge(now, first, L) {
  const at = (v, r) => { const a = ((135 + (Math.min(v, 10) / 10) * 270) * Math.PI) / 180; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)].map((n) => n.toFixed(1)); };
  const arc = (v, r = 118) => `M${at(0, r)} A${r},${r} 0 ${v > 6.66 ? 1 : 0} 1 ${at(v, r)}`;
  const mark = (v, r1, r2, cls) => { const [a, b] = [at(v, r1), at(v, r2)]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${cls}" />`; };
  const change = first === null ? null : round1(now - first);
  const fl = at(first ?? 0, 88);
  return `<svg class="pf-gauge" viewBox="0 0 300 278" role="img" aria-label="${L.now}: ${fmt(now)}/10${change === null ? '' : `, ${L.change}: ${change > 0 ? '+' : ''}${fmt(change)}`}">
    ${[...Array(11).keys()].map((n) => mark(n, 134, 140, 'tick')).join('')}
    <path d="${arc(10)}" class="track" />${now > 0 ? `<path d="${arc(now)}" class="now" />` : ''}
    ${first === null ? '' : `${mark(first, 102, 133, 'first')}<text x="${fl[0]}" y="${Number(fl[1]) + 4}" class="t-first">${fmt(first)}</text>`}
    <text x="150" y="112">${L.nowLabel}</text><text x="150" y="176" class="num">${fmt(now)}</text>
    ${change ? `<text x="150" y="206" class="delta${change < 0 ? ' is-down' : ''}">${change > 0 ? '▲ +' : '▼ '}${fmt(change)}</text>` : ''}
    <text x="62" y="262">0</text><text x="238" y="262">10</text>
  </svg>`;
}

// One bar: first report (white tick) → now (fill)
const raceRow = (name, first, now, n, L) => {
  const d = n > 1 ? round1(now - first) : 0;
  return `<div class="pf-row" data-tip="${esc(`${name} · ${n > 1 ? `${L.first} ${fmt(first)} → ` : ''}${L.latest} ${fmt(now)}/10`)}"><b>${esc(name)}</b><span>${fmt(now)}${d ? `<em class="${d < 0 ? 'is-down' : ''}">${d > 0 ? '▲ +' : '▼ '}${fmt(d)}</em>` : ''}</span>
    <div class="pf-bar"><i style="width:${now * 10}%"></i>${n > 1 ? `<u style="left:${first * 10}%"></u>` : ''}</div></div>`;
};

const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const title = (id, lang) => shotName(id, lang)[0];

// Everything we know about each shot: Navid's scores (oldest first), and whether it was analysed or is with Navid now
function shotState(d) {
  const by = new Map();
  const at = (id) => by.get(id) ?? by.set(id, { scores: [], seen: false, busy: false }).get(id);
  for (const r of d.reports) {
    for (const x of r.shotRatings ?? []) if (Number.isFinite(x.score)) at(x.shot).scores.push(x.score);
    if (r.kind === 'match') {
      for (const a of AREAS) for (const s of a.shots) { const v = r.scores?.[a.id]?.shots?.[s.id]?.score; if (Number.isFinite(v)) at(s.id).scores.push(v); }
    } else for (const i of r.items ?? []) if (i.shot) at(i.shot).seen = true;
  }
  for (const o of d.orders ?? []) if (o.shot && ['analysis', 'checking'].includes(o.state)) at(o.shot).busy = true;
  return by;
}
// Where the order page opens: this shot chosen, and the reward when there is one (after #, so it stays in the browser)
const sendUrl = (d, shot = '') => `/upload${shot ? `?shot=${encodeURIComponent(shot)}` : ''}${d.loyalty?.ready.length && !d.example ? `#reward=${encodeURIComponent(token)}` : ''}`;

const delta = (v, L) => { const c = round1(v.at(-1) - v[0]); return v.length < 2 ? '' : `<em class="${c < 0 ? 'is-down' : c ? '' : 'is-same'}">${c > 0 ? '▲ +' : c < 0 ? '▼ ' : ''}${c ? fmt(c) : L.same}</em>`; };
// Score as a ring, 0–10
const ring = (n, label) => `<div class="lo__ring" style="--n:${n * 10}" role="img" aria-label="${esc(label)}: ${fmt(n)}/10"><b>${fmt(n)}</b><small>/10</small></div>`;

// ---------- the last order ----------
function lastOrder(d, lang, L, shots) {
  const o = d.orders?.[0];
  const r = (o?.reportToken && d.reports.find((x) => x.token === o.reportToken)) || d.reports.at(-1);
  const open = o && o.state !== 'ready' ? `<div class="lo__open is-${esc(o.state)}">
      <span class="po__state">${L.state[o.state]}</span>
      <div><b>${esc(o.shot ? title(o.shot, lang) : o.item)}</b><small>${esc(o.ref)} · ${esc(day(o.at, lang))}${L.stateNote[o.state] ? ` · ${L.stateNote[o.state]}` : ''}</small></div>
      ${o.pay ? `<a class="btn btn--lime" href="${esc(o.pay)}">${L.payNow}</a>` : ''}</div>` : '';
  if (!r) return open ? `<section class="lo"><p class="pf-label">${L.last}</p>${open}</section>` : '';
  const main = r.items?.[0], more = (r.items ?? []).slice(1);
  const rated = (r.shotRatings ?? []).filter((x) => Number.isFinite(x.score));
  const shot = main?.shot || rated[0]?.shot || o?.shot || '';
  const own = r.kind === 'match' ? r.average : rated.find((x) => x.shot === shot)?.score ?? null;
  const history = shots.get(shot)?.scores ?? [];
  const box = (cls, label, head, text) => (head || text ? `<div class="lo__box ${cls}"><h3>${label}</h3>${head ? `<b>${esc(head)}</b>` : ''}${text ? `<p>${esc(text)}</p>` : ''}</div>` : '');
  return `<section class="lo">
    ${open}
    <div class="lo__top">
      <div>
        <p class="pf-label">${open ? L.lastReport : L.last} · ${esc(day(r.publishedAt, lang))} · ${esc(r.ref)}</p>
        <h2>${esc(r.kind !== 'match' && shot ? title(shot, lang) : KINDS[r.kind]?.name ?? '')}</h2>
        ${r.headline ? `<p class="lo__head">${esc(r.headline)}</p>` : ''}
      </div>
      <div class="lo__score">${Number.isFinite(own) ? `${ring(own, r.kind === 'match' ? L.average : L.shotScore)}<span>${r.kind === 'match' ? L.average : L.shotScore}${r.kind !== 'match' ? delta(history, L) : ''}</span>` : `<div class="lo__ring is-empty" aria-hidden="true"><b>?</b></div><span>${L.noScore}</span>`}</div>
    </div>
    <div class="lo__grid">
      ${box('is-bad', L.big, main?.title, main?.detail)}
      ${box('is-fix', L.fix, '', main?.fix)}
      ${box('', L.drill, main?.drillName, main?.drillHow)}
      ${box('is-good', L.good, '', r.strengths)}
    </div>
    ${more.length ? `<p class="lo__more"><b>${L.also}:</b> ${more.map((i) => esc(i.title)).join(' · ')}</p>` : ''}
    ${FITNESS_ON ? '' : `<p class="lo__more"><b>${fitnessSoon(lang).title}:</b> ${fitnessSoon(lang).text}</p>`}
    ${rated.length > 1 ? `<ul class="pf-chips">${rated.map((x) => `<li>${esc(title(x.shot, lang))} <b>${fmt(x.score)}/10</b></li>`).join('')}</ul>` : ''}
    ${r.stats?.length ? `<h3 class="lo__h">${L.numbers}</h3><dl class="lo__stats">${r.stats.map((x) => `<div><dd>${esc(x.value)}</dd><dt>${esc(x.label)}</dt></div>`).join('')}</dl>` : ''}
    <div class="lo__links"><a class="btn btn--lime" href="/report/${esc(r.token)}">${L.openReport} →</a>${r.pdfFileId ? `<a class="btn btn--ghost" href="https://drive.google.com/uc?export=download&id=${encodeURIComponent(r.pdfFileId)}">PDF ↓</a>` : ''}</div>
  </section>`;
}

// ---------- rewards: a bar to the next one, and a path of 20 points with a gift at every 5 ----------
function loyalty(d, L) {
  const l = d.loyalty;
  if (!l) return '';
  const base = Math.floor(l.count / 20) * 20, ready = l.ready[0];
  const goal = [...l.ready, l.next].find((x) => x.n > l.count); // the bar runs to this one
  const left = fill(L.more[goal.n - l.count === 1 ? 1 : 0], { n: goal.n - l.count, goal: L.goal[goal.percent] }), now = fill(L.pts, { a: l.count, b: goal.n });
  const cells = [...Array(20).keys()].map((i) => {
    const n = base + i + 1, gift = rewardAt(n), done = n <= l.count;
    if (n === 1) return `<li class="ly__ball is-welcome${done ? ' is-done' : ''}" title="${L.gift}"><span>+1</span></li>`;
    if (!gift) return `<li class="ly__ball${done ? ' is-done' : n === l.count + 1 ? ' is-next' : ''}"><span>${n}</span></li>`;
    const isReady = l.ready.some((x) => x.n === n), used = l.used.includes(n);
    return `<li class="ly__gift${used ? ' is-used' : isReady ? ' is-ready' : ''}${gift === 100 ? ' is-free' : ''}"><small>${n}</small><b>${L.tag[gift]}</b>${used ? `<i>✓ ${L.done}</i>` : isReady ? `<i>${L.open}</i>` : ''}</li>`;
  }).join('');
  return `<section class="rp__sec ly${ready ? ' has-reward' : ''}" id="rewards">
    <div class="ly__top">
      <div><p class="pf-label">${L.loyal}</p>
        <h2>${ready ? fill(L.nextIs, { what: L.what[ready.percent] }) : left}</h2>
        ${ready ? `<p>${fill(L[`now${ready.percent}`], ready)}</p>` : ''}</div>
      <p class="ly__count"><b>${l.count}</b><span>${L.pointsWord}</span></p>
    </div>
    <div class="ly__bar" role="progressbar" aria-valuemin="0" aria-valuemax="${goal.n}" aria-valuenow="${l.count}" aria-label="${esc(now)}"><i style="width:${(l.count / goal.n) * 100}%"></i></div>
    <p class="ly__legend"><b>${now}</b>${ready && goal !== ready ? `<span>${left}</span>` : ''}</p>
    ${base === 0 ? `<p class="ly__welcome"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5.5-4-3-4 2 0 3 4 3 4s1-4 3-4c2.5 0 2 4-3 4" /></svg>${l.count ? L.gift : L.welcomeSoon}</p>` : ''}
    ${l.checking ? `<p class="ly__check">${fill(L.checking, { n: l.checking })}</p>` : ''}
    <ol class="ly__path" aria-hidden="true">${cells}</ol>
    <a class="btn ${ready ? 'ly__use' : 'btn--lime'}" href="${sendUrl(d)}">${ready ? L.use : L.again} →</a>
    <p class="note">${L.loyalRules}</p>
  </section>`;
}

// ---------- my shots: open ones with Navid's score, the rest locked ----------
function myShots(d, lang, L, shots) {
  const isOpen = (id) => { const s = shots.get(id); return Boolean(s && (s.scores.length || s.seen)); };
  const card = (id) => {
    const s = shots.get(id), v = s.scores, [name, rest] = shotName(id, lang);
    return `<article class="sc is-open">
      <h3>${esc(name)}${rest ? ` <small>${esc(rest)}</small>` : ''}</h3>
      ${v.length ? `<p class="sc__num"><b>${fmt(v.at(-1))}</b><small>/10</small>${delta(v, L)}</p>
        ${v.length > 1 ? `<div class="sc__bars" aria-hidden="true">${v.slice(-8).map((n) => `<i style="height:${n * 10}%"></i>`).join('')}</div><p class="sc__note">${fill(L.from, { a: fmt(v[0]), b: fmt(v.at(-1)) })} · ${fill(L.rated, { n: v.length })}</p>`
          : `<div class="pf-bar"><i style="width:${v[0] * 10}%"></i></div><p class="sc__note">${L.once}</p>`}` : `<p class="sc__none">${L.noScore}</p>`}
      ${s.busy ? `<p class="sc__busy">${L.onIt}</p>` : isShot(id) ? `<a href="${sendUrl(d, id)}">${L.sendAgain} →</a>` : ''}
    </article>`;
  };
  const locked = (id) => {
    const [name, rest] = shotName(id, lang);
    return shots.get(id)?.busy ? `<div class="sc is-busy"><h3>${esc(name)}</h3><p class="sc__busy">${L.onIt}</p></div>`
      : `<a class="sc is-locked" href="${sendUrl(d, id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /></svg><h3>${esc(name)}${rest ? ` <small>${esc(rest)}</small>` : ''}</h3><span>${L.unlock}</span></a>`;
  };
  const all = SHOT_GROUPS.flatMap((a) => a.shots.map((s) => s.id));
  const open = [...shots.keys()].filter(isOpen).sort((a, b) => shots.get(b).scores.length - shots.get(a).scores.length);
  const n = all.filter(isOpen).length;
  return `<section class="rp__sec">
    <h2 class="rp__h">${L.my}</h2>
    <p class="sc__total"><b>${fill(L.opened, { n, m: all.length })}</b><span class="pf-bar"><i style="width:${(n / all.length) * 100}%"></i></span></p>
    <p class="note">${L.myNote}</p>
    ${open.length ? `<div class="sc__open">${open.map(card).join('')}</div>` : ''}
    ${SHOT_GROUPS.map((a, i) => {
      const rest = a.shots.map((s) => s.id).filter((id) => !isOpen(id));
      return rest.length ? `<details class="pf-fold sc__group"${i === 0 ? ' open' : ''}><summary>${esc((a[lang] ?? a.en).replace(/\s*\(.*/, ''))} <small>${a.shots.length - rest.length}/${a.shots.length}</small></summary><div class="sc__locked">${rest.map(locked).join('')}</div></details>` : '';
    }).join('')}
  </section>`;
}

// ---------- my orders ----------
function orders(d, lang, L) {
  if (!d.orders?.length) return '';
  const open = d.orders.filter((o) => o.state !== 'ready'), done = d.orders.filter((o) => o.state === 'ready');
  return `<section class="rp__sec">
    <h2 class="rp__h">${L.orders}</h2>
    <ul class="po">${[...open, ...done].map((o) => `<li class="po__row is-${esc(o.state)}">
      <span class="po__state">${L.state[o.state]}</span>
      <div><b>${esc(o.item)}</b><small>${esc(o.ref)} · ${esc(day(o.at, lang))}${o.amount ? ` · AED ${esc(o.amount)}` : ''}</small>${L.stateNote[o.state] ? `<small>${L.stateNote[o.state]}</small>` : ''}</div>
      ${o.reportToken ? `<a class="pill" href="/report/${esc(o.reportToken)}">${L.openReport}</a>` : o.pay ? `<a class="pill pill--lime" href="${esc(o.pay)}">${L.payNow}</a>` : ''}
    </li>`).join('')}</ul>
  </section>`;
}

function render(d) {
  const lang = [d.reports.at(-1)?.lang, d.lang].find((l) => T[l]) ?? 'en';
  const L = T[lang];
  document.documentElement.lang = lang;
  document.title = `${L.title} · ${d.firstName} · Coach Navid`;

  const matches = d.reports.filter((r) => r.kind === 'match' && r.average !== null);
  const first = matches[0], last = matches.at(-1);
  // every area Navid has scored
  const areas = AREAS.map((a) => ({ ...a, vals: matches.map((r) => r.scores?.[a.id]?.score).filter(Number.isFinite) })).filter((a) => a.vals.length);

  // technique / tactics / movement…: every scored area, first → now
  const pillars = matches.length ? `
    <section class="rp__sec">
      <h2 class="rp__h">${L.parts}</h2>
      <p class="pf-key"><span class="k-now">${L.keyNow}</span>${matches.length > 1 ? `<span class="k-first">${L.keyFirst}</span>` : ''}</p>
      <div class="pf-pillars">${PILLARS.map(([id, ids]) => {
        const list = areas.filter((a) => ids.includes(a.id)).map((a) => ({ a, v: a.vals }));
        return list.length ? `<div><h3>${L.pillars[id]}<span>${fmt(mean(list.map((x) => x.v.at(-1))))}</span></h3>
          ${list.map(({ a, v }) => raceRow(a[lang] ?? a.en, v[0], v.at(-1), v.length, L)).join('')}</div>` : '';
      }).join('')}</div>
    </section>` : '';

  const shots = shotState(d);
  const ext = d.external ?? [];
  const unitText = (m) => (m.unit === '%' ? '%' : m.unit ? ` ${m.unit}` : '');
  const timeline = !(d.reports.length + ext.length + (d.lessons ?? []).length) ? '' : `
    <section class="rp__sec">
      <h2 class="rp__h">${L.timeline}</h2>
      <ol class="pl__timeline">${[
        ...d.reports.map((r) => ({ at: r.publishedAt, r })),
        ...ext.map((e) => ({ at: `${e.date}T${e.time || '12:00'}:00Z`, e })),
        ...(d.lessons ?? []).map((l) => ({ at: `${l.date}T13:00:00Z`, l })),
      ].sort((a, b) => b.at.localeCompare(a.at)).map(({ r, e, l }) => (l ? `
        <li class="pl__lesson">
          <div class="pl__when">${esc(day(l.date, lang))}<small>${L.lesson}</small></div>
          <div>
            <b>${esc(l.summary?.title)}</b>
            ${l.pdfFileId ? `<a class="pl__pdf" href="https://drive.google.com/uc?export=download&id=${encodeURIComponent(l.pdfFileId)}">PDF ↓</a>` : ''}
            ${l.summary?.next_focus ? `<p>${L.nextFocus}: ${esc(l.summary.next_focus)}</p>` : ''}
          </div>
        </li>` : e ? `
        <li class="pl__ext">
          <div class="pl__when">${esc(day(e.date, lang))}<small>${L.gwEntry}</small></div>
          <div>
            <b>${esc(e.focus.map((f) => f.title).join(' · ') || L.gwEntry)}</b>
            ${e.pdfFileId ? `<a class="pl__pdf" href="https://drive.google.com/file/d/${encodeURIComponent(e.pdfFileId)}/view" target="_blank" rel="noopener">PDF ↗</a>` : ''}
            ${e.metrics.length ? `<p>${e.metrics.map((m) => `${esc(m.name)}: ${fmt(m.value)}${esc(unitText(m))}`).join(' · ')}</p>` : ''}
          </div>
        </li>` : `
        <li>
          <div class="pl__when">${esc(day(r.publishedAt, lang))}<small>${esc(KINDS[r.kind]?.name)}${r.average !== null ? ` · ${fmt(r.average)}/10` : ''}</small></div>
          <div>
            <a href="/report/${esc(r.token)}"><b>${esc(r.headline || KINDS[r.kind]?.name)}</b> ↗</a>
            ${r.pdfFileId ? `<a class="pl__pdf" href="https://drive.google.com/uc?export=download&id=${encodeURIComponent(r.pdfFileId)}">PDF ↓</a>` : ''}
            ${r.fixes.length ? `<p>${L.fixes}: ${r.fixes.map(esc).join(' · ')}</p>` : ''}
          </div>
        </li>`)).join('')}
      </ol>
    </section>`;

  if (!d.example) { // remember it, so coachnavid.com/me opens straight to this page next time
    try { localStorage.setItem('cn-player', JSON.stringify({ playerToken: token, firstName: d.firstName })); } catch { /* ignore */ }
  }
  $('[data-player]').innerHTML = `
    ${d.example ? '<p class="rp__draft">📋 Example — this is what a player’s progress page looks like after 10 reports. <a href="/analysis#plans">Get your own analysis →</a></p>' : ''}
    <section class="pf-top">
      <div>
        <p class="pf-label">${L.profile}</p>
        <h1>${esc(d.firstName)} ${esc(d.lastName)}</h1>
        <ul class="pf-chips">
          ${d.plan === 'progress' ? `<li class="is-plan">${L.plan}</li>` : ''}
          ${L.eye[d.dominantEye] ? `<li>${L.eye[d.dominantEye]}</li>` : ''}
          ${MODELS[d.model] ? `<li>${L.model}: ${MODELS[d.model]}</li>` : ''}
        </ul>
      </div>
      ${last ? gauge(last.average, first !== last ? first.average : null, L) : ''}
    </section>
    ${lastOrder(d, lang, L, shots)}${d.reports.length ? '' : `<section class="pf-focus"><h2>${L.welcome}</h2><p>${L.welcomeText}</p></section>`}${loyalty(d, L)}${myShots(d, lang, L, shots)}${pillars}${timeline}${orders(d, lang, L)}
    <p class="pf-rule">${L.rule}</p>`;
}

// ---------- hover tooltip ----------
const tip = $('[data-tip]');
document.addEventListener('pointerover', (e) => {
  const t = e.target.closest('[data-tip]:not(.pl__tip)');
  if (!t) return;
  tip.textContent = t.dataset.tip;
  tip.hidden = false;
  const r = t.getBoundingClientRect();
  tip.style.left = `${r.left + r.width / 2 + scrollX}px`;
  tip.style.top = `${r.top + scrollY - 8}px`;
});
document.addEventListener('pointerout', (e) => { if (e.target.closest('[data-tip]')) tip.hidden = true; });

(token === 'demo' ? Promise.resolve(demoPlayer()) : fetch(`/api/player/${encodeURIComponent(token)}`)
  .then(async (res) => { if (!res.ok) throw new Error(); return res.json(); }))
  .then(render)
  .catch(() => { $('[data-player]').innerHTML = '<p class="note">This page isn’t available. Please check the link Coach Navid sent you.</p>'; });
