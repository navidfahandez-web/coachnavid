// Player progress: coachnavid.com/player/<token> — every report, averages and charts.
import { AREAS, KINDS, SHOTS } from '../../shared/report.js';
import { demoPlayer } from '../../shared/demo.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const token = location.pathname.split('/').filter(Boolean).pop();
const round1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => (n === null || n === undefined ? '—' : Number.isInteger(n) ? String(n) : n.toFixed(1));
const mean = (v) => (v.length ? round1(v.reduce((s, n) => s + n, 0) / v.length) : null);

const T = {
  en: {
    my: 'My shots', myNote: 'Navid rates your shot in every report. Send the same shot again after a few weeks to see it change.', rated: 'Your rating today', noRate: 'In analysis', workOn: 'Work on', drill: 'Drill',
    orders: 'My orders', state: { pay: 'Payment open', checking: 'Checking your payment', analysis: 'Navid is on it', ready: 'Ready' }, stateNote: { analysis: 'You get an email when it is ready.', checking: 'Navid checks it and then starts.' },
    openReport: 'Open report', openFolder: 'Open folder', payNow: 'Finish payment', again: 'Send your next shot', coach: 'Message for my coach', welcome: 'Your first report will appear here.', welcomeText: 'You get an email when it is ready. Then you see your fixes, your drills and your rating on this page.',
    title: 'Your progress', reports: 'Reports', now: 'Current average', change: 'Since first report',
    overall: 'Overall average (Match Reports)', areas: 'Progress by area',
    timeline: 'All your reports', fixes: 'Fixes', open: 'Open', table: 'Show the numbers', report: 'Report',
    grow: 'Your charts grow with every Match Report.', none: 'No Match Report scores yet — your charts start with your first Match Report.',
    best: 'Biggest improvement', avg: 'average',
    profile: 'Player profile', only: 'Only one thing', then: 'Then', parts: 'Technique, tactics and more', keyNow: 'Now', keyFirst: 'First report',
    log: 'Improvements recorded', logUp: 'more improved', nowLabel: 'NOW', firstLabel: 'FIRST', shotsUp: 'Shots improved',
    pillars: { technique: 'Technique', tactics: 'Tactics', movement: 'Movement', team: 'Teamwork', physical: 'Physical' },
    eye: { right: 'Right eye dominant', left: 'Left eye dominant', unclear: 'Dominant eye not clear' }, model: 'Compared with', plan: 'Progress Plan',
    rule: 'A good shot is a shot you can <em>repeat every time.</em>',
    shots: 'Shots', first: 'First', latest: 'Latest', lesson: 'Lesson with Navid', nextFocus: 'Next focus',
    gw: 'GlassWall AI — stats over time', gwNote: 'From GlassWall’s court-camera AI analysis of your matches.', gwFocus: 'Latest GlassWall focus areas', gwEntry: 'GlassWall AI analysis', gwCount: 'GlassWall analyses', since: 'since first',
  },
  es: {
    my: 'Mis golpes', myNote: 'Navid puntúa tu golpe en cada informe. Envía el mismo golpe unas semanas después y mira cómo cambia.', rated: 'Tu nota de hoy', noRate: 'En análisis', workOn: 'A trabajar', drill: 'Ejercicio',
    orders: 'Mis pedidos', state: { pay: 'Pago pendiente', checking: 'Comprobando tu pago', analysis: 'Navid está en ello', ready: 'Listo' }, stateNote: { analysis: 'Recibirás un email cuando esté listo.', checking: 'Navid lo comprueba y empieza.' },
    openReport: 'Abrir informe', openFolder: 'Abrir carpeta', payNow: 'Terminar el pago', again: 'Envía tu próximo golpe', coach: 'Mensaje para mi entrenador', welcome: 'Tu primer informe aparecerá aquí.', welcomeText: 'Recibirás un email cuando esté listo. Entonces verás aquí tus correcciones, tus ejercicios y tu nota.',
    title: 'Tu progreso', reports: 'Informes', now: 'Media actual', change: 'Desde el primer informe',
    overall: 'Media general (Match Report)', areas: 'Progreso por área',
    timeline: 'Todos tus informes', fixes: 'Correcciones', open: 'Abrir', table: 'Ver los números', report: 'Informe',
    grow: 'Tus gráficos crecen con cada Match Report.', none: 'Todavía no hay notas de Match Report. Tus gráficos empiezan con el primero.',
    best: 'Mayor mejora', avg: 'media',
    profile: 'Perfil de jugador', only: 'Solo una cosa', then: 'Después', parts: 'Técnica, táctica y más', keyNow: 'Ahora', keyFirst: 'Primer informe',
    log: 'Mejoras registradas', logUp: 'mejoras más', nowLabel: 'AHORA', firstLabel: 'PRIMERO', shotsUp: 'Golpes mejorados',
    pillars: { technique: 'Técnica', tactics: 'Táctica', movement: 'Movimiento', team: 'Juego en pareja', physical: 'Físico' },
    eye: { right: 'Ojo dominante: derecho', left: 'Ojo dominante: izquierdo', unclear: 'Ojo dominante sin definir' }, model: 'Comparado con', plan: 'Progress Plan',
    rule: 'Un buen golpe es el que puedes <em>repetir siempre.</em>',
    shots: 'Golpes', first: 'Primero', latest: 'Último', lesson: 'Clase con Navid', nextFocus: 'Próximo objetivo',
    gw: 'GlassWall AI: datos en el tiempo', gwNote: 'Del análisis con IA de las cámaras de pista de GlassWall.', gwFocus: 'Últimos puntos de GlassWall', gwEntry: 'Análisis de GlassWall AI', gwCount: 'Análisis de GlassWall', since: 'desde el primero',
  },
  lt: {
    my: 'Mano smūgiai', myNote: 'Navid įvertina jūsų smūgį kiekvienoje ataskaitoje. Po kelių savaičių atsiųskite tą patį smūgį ir pamatysite pokytį.', rated: 'Šiandienos įvertinimas', noRate: 'Analizuojama', workOn: 'Tobulinti', drill: 'Pratimas',
    orders: 'Mano užsakymai', state: { pay: 'Neapmokėta', checking: 'Tikrinamas mokėjimas', analysis: 'Navid analizuoja', ready: 'Paruošta' }, stateNote: { analysis: 'Kai bus paruošta, gausite el. laišką.', checking: 'Navid patikrins ir pradės.' },
    openReport: 'Atidaryti ataskaitą', openFolder: 'Atidaryti aplanką', payNow: 'Užbaigti mokėjimą', again: 'Siųsti kitą smūgį', coach: 'Žinutė treneriui', welcome: 'Čia atsiras jūsų pirmoji ataskaita.', welcomeText: 'Kai ji bus paruošta, gausite el. laišką. Tada čia matysite pataisymus, pratimus ir įvertinimą.',
    title: 'Jūsų pažanga', reports: 'Ataskaitos', now: 'Dabartinis vidurkis', change: 'Nuo pirmos ataskaitos',
    overall: 'Bendras vidurkis (Match Report)', areas: 'Pažanga pagal sritis',
    timeline: 'Visos jūsų ataskaitos', fixes: 'Pataisymai', open: 'Atidaryti', table: 'Rodyti skaičius', report: 'Ataskaita',
    grow: 'Grafikai pildosi su kiekviena Match Report.', none: 'Dar nėra Match Report įvertinimų — grafikai prasidės nuo pirmos Match Report.',
    best: 'Didžiausias pagerėjimas', avg: 'vidurkis',
    profile: 'Žaidėjo profilis', only: 'Tik vienas dalykas', then: 'Tada', parts: 'Technika, taktika ir kita', keyNow: 'Dabar', keyFirst: 'Pirma ataskaita',
    log: 'Užfiksuoti pagerėjimai', logUp: 'dar pagerėjo', nowLabel: 'DABAR', firstLabel: 'PIRMA', shotsUp: 'Pagerėję smūgiai',
    pillars: { technique: 'Technika', tactics: 'Taktika', movement: 'Judėjimas', team: 'Komandinis žaidimas', physical: 'Fizinė forma' },
    eye: { right: 'Dominuoja dešinė akis', left: 'Dominuoja kairė akis', unclear: 'Dominuojanti akis neaiški' }, model: 'Lyginama su', plan: 'Progress Plan',
    rule: 'Geras smūgis – tai smūgis, kurį galite <em>pakartoti kiekvieną kartą.</em>',
    shots: 'Smūgiai', first: 'Pirmas', latest: 'Naujausias', lesson: 'Treniruotė su Navid', nextFocus: 'Kitas tikslas',
    gw: 'GlassWall AI — statistika laike', gwNote: 'Iš GlassWall kortų kamerų AI analizės.', gwFocus: 'Naujausios GlassWall sritys', gwEntry: 'GlassWall AI analizė', gwCount: 'GlassWall analizės', since: 'nuo pirmos',
  },
};

const day = (iso, lang) => new Date(iso).toLocaleDateString({ lt: 'lt-LT', es: 'es-ES' }[lang] ?? 'en-GB', { day: 'numeric', month: 'short' });

// ---------- line chart (single series, fixed 0–10 scale, SVG) ----------
// points: [{ label, value, tip }]
function lineChart(points, { height = 200, compact = false, max = 10 } = {}) {
  const W = compact ? 300 : innerWidth < 600 ? 360 : 640, H = height;
  const pad = compact ? { l: 22, r: 16, t: 14, b: 22 } : { l: 30, r: 28, t: 18, b: 30 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const x = (i) => pad.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v) => pad.t + ih - (Math.min(v, max) / max) * ih;
  const grid = (compact ? [0, max / 2, max] : [0, 1, 2, 3, 4, 5].map((n) => (max * n) / 5)).map((v) => `
    <line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="pl__grid" />
    <text x="${pad.l - 8}" y="${y(v) + 4}" class="pl__axis" text-anchor="end">${v}</text>`).join('');
  const valid = points.map((p, i) => ({ ...p, i })).filter((p) => p.value !== null);
  const path = valid.map((p, n) => `${n ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const labels = compact ? '' : points.map((p, i) => `<text x="${x(i)}" y="${H - 8}" class="pl__axis" text-anchor="middle">${esc(p.label)}</text>`).join('');
  const last = valid.at(-1);
  return `<svg class="pl__chart" viewBox="0 0 ${W} ${H}" role="img">
    ${grid}${labels}
    ${valid.length > 1 ? `<path d="${path}" class="pl__line" />` : ''}
    ${valid.map((p) => `<circle cx="${x(p.i)}" cy="${y(p.value)}" r="${compact ? 4 : 5}" class="pl__dot" />`).join('')}
    ${last ? `<text x="${x(last.i) + (compact ? 0 : 10)}" y="${y(last.value) - 10}" class="pl__val" text-anchor="${compact ? 'middle' : 'start'}">${fmt(last.value)}</text>` : ''}
    ${valid.map((p) => `<circle cx="${x(p.i)}" cy="${y(p.value)}" r="16" class="pl__hit" data-tip="${esc(p.tip)}" />`).join('')}
  </svg>`;
}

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

// ---------- my shots: every shot from Shot Improvement (and its scores in Match Reports), first → now ----------
function myShots(d, lang, L) {
  const by = new Map();
  const add = (id) => { if (!by.has(id)) by.set(id, { id, pts: [], fixes: [], token: null }); return by.get(id); };
  for (const r of d.reports) {
    for (const x of r.shotRatings ?? []) add(x.shot).pts.push(x.score);
    if (r.kind === 'match') for (const a of AREAS) for (const s of a.shots) { const v = r.scores?.[a.id]?.shots?.[s.id]?.score; if (Number.isFinite(v)) add(s.id).pts.push(v); }
    for (const id of new Set((r.items ?? []).map((i) => i.shot).filter(Boolean))) {
      const s = add(id); s.fixes = r.items.filter((i) => i.shot === id); s.token = r.token; s.at = r.publishedAt;
    }
  }
  const list = [...by.values()].filter((s) => s.fixes.length).sort((a, b) => b.at.localeCompare(a.at));
  if (!list.length) return '';
  return `<section class="rp__sec">
    <h2 class="rp__h">${L.my}</h2>
    <p class="note">${L.myNote}</p>
    <div class="ps">${list.map((s, n) => {
      const info = SHOTS.find((x) => x.id === s.id); const name = info?.[lang] ?? info?.en ?? s.id;
      const first = s.pts[0], now = s.pts.at(-1), up = s.pts.length > 1 ? round1(now - first) : 0;
      return `<details class="ps__shot" ${n ? '' : 'open'}><summary>
          <b>${esc(name)}</b>
          ${s.pts.length ? `<span class="ps__score">${fmt(now)}<small>/10</small>${up ? `<em class="${up < 0 ? 'is-down' : ''}">${up > 0 ? '▲ +' : '▼ '}${fmt(up)}</em>` : ''}</span>` : ''}
          ${s.pts.length ? `<span class="ps__steps" aria-hidden="true">${s.pts.map((v) => `<i style="height:${v * 10}%"></i>`).join('')}</span>` : ''}
        </summary>
        <ol>${s.fixes.map((f) => `<li><b>${esc(f.title)}</b><p>${esc(f.fix)}</p>${f.drillName ? `<p class="ps__drill"><b>${L.drill}: ${esc(f.drillName)}</b> ${esc(f.drillHow)}</p>` : ''}</li>`).join('')}</ol>
        <p class="ps__links"><a class="pill" href="/report/${esc(s.token)}">${L.openReport}</a><a class="pill" href="/report/${esc(s.token)}#coach">${L.coach}</a></p>
      </details>`;
    }).join('')}</div>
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
      ${o.reportToken ? `<a class="pill" href="/report/${esc(o.reportToken)}">${L.openReport}</a>` : o.pay ? `<a class="pill pill--lime" href="${esc(o.pay)}">${L.payNow}</a>` : o.folder ? `<a class="pill" href="${esc(o.folder)}" target="_blank" rel="noopener">${L.openFolder}</a>` : ''}
    </li>`).join('')}</ul>
    <a class="btn btn--lime" href="/upload">${L.again} →</a>
  </section>`;
}

function render(d) {
  const lang = [d.reports.at(-1)?.lang, d.lang].find((l) => T[l]) ?? 'en';
  const L = T[lang];
  document.documentElement.lang = lang;
  document.title = `${L.title} · ${d.firstName} · Coach Navid`;

  const matches = d.reports.filter((r) => r.kind === 'match' && r.average !== null);
  const first = matches[0], last = matches.at(-1);
  const change = first && last && matches.length > 1 ? round1(last.average - first.average) : null;

  // per-area series + averages
  const areas = AREAS.map((a) => {
    const vals = matches.map((r) => r.scores?.[a.id]?.score ?? null);
    const known = vals.filter((v) => v !== null);
    return { ...a, vals, avg: mean(known), delta: known.length > 1 ? round1(known.at(-1) - known[0]) : null };
  }).filter((a) => a.vals.some((v) => v !== null)); // e.g. Physical condition only once it's been scored

  // every shot Navid has scored, first → latest
  const shots = AREAS.flatMap((a) => a.shots.map((x) => {
    const pts = matches.map((r) => r.scores?.[a.id]?.shots?.[x.id]?.score).filter(Number.isFinite);
    return pts.length ? { ...x, area: a, first: pts[0], last: pts.at(-1), n: pts.length } : null;
  })).filter(Boolean);
  const shotTable = shots.length ? `
    <section class="rp__sec">
      <h2 class="rp__h">${L.shots}</h2>
      ${AREAS.filter((a) => shots.some((x) => x.area.id === a.id)).map((a, i) => {
        const list = shots.filter((x) => x.area.id === a.id);
        return `<details class="pf-shots" ${i ? '' : 'open'}><summary>${esc(a[lang] ?? a.en)}<small>${list.length}</small></summary>
          <div>${list.map((x) => raceRow(x[lang] ?? x.en, x.first, x.last, x.n, L)).join('')}</div></details>`;
      }).join('')}
    </section>` : '';

  // technique / tactics / movement…: every scored area, first → now
  const pillars = matches.length ? `
    <section class="rp__sec">
      <h2 class="rp__h">${L.parts}</h2>
      <p class="pf-key"><span class="k-now">${L.keyNow}</span>${matches.length > 1 ? `<span class="k-first">${L.keyFirst}</span>` : ''}</p>
      <div class="pf-pillars">${PILLARS.map(([id, ids]) => {
        const list = areas.filter((a) => ids.includes(a.id)).map((a) => { const v = a.vals.filter((n) => n !== null); return { a, v }; });
        return list.length ? `<div><h3>${L.pillars[id]}<span>${fmt(mean(list.map((x) => x.v.at(-1))))}</span></h3>
          ${list.map(({ a, v }) => raceRow(a[lang] ?? a.en, v[0], v.at(-1), v.length, L)).join('')}</div>` : '';
      }).join('')}</div>
    </section>` : '';

  // what got better, report by report (from the scores Navid gave)
  const known = {};
  const log = matches.map((r) => {
    const ups = [];
    for (const a of AREAS) for (const x of [{ ...a, key: a.id, v: r.scores?.[a.id]?.score }, ...a.shots.map((q) => ({ ...q, key: `${a.id}/${q.id}`, v: r.scores?.[a.id]?.shots?.[q.id]?.score }))]) {
      if (!Number.isFinite(x.v)) continue;
      if (known[x.key] !== undefined && x.v > known[x.key]) ups.push({ name: x[lang] ?? x.en, from: known[x.key], to: x.v, shot: x.key.includes('/') });
      known[x.key] = x.v;
    }
    ups.sort((p, q) => (q.to - q.from) - (p.to - p.from) || q.shot - p.shot);
    return { r, ups };
  }).filter((x) => x.ups.length).reverse();
  const logItem = ({ r, ups }) => `<li><time datetime="${esc(r.publishedAt)}">${esc(day(r.publishedAt, lang))}</time><div>
    ${ups.slice(0, 3).map((u) => `<p>${esc(u.name)} <span>${fmt(u.from)} → <b>${fmt(u.to)}</b></span></p>`).join('')}
    ${ups.length > 3 ? `<small>+${ups.length - 3} ${L.logUp}</small>` : ''}</div></li>`;
  const improvements = log.length ? `
    <section class="rp__sec"><h2 class="rp__h">${L.log}</h2><ol class="pf-log">${log.map(logItem).join('')}</ol></section>` : '';

  // the one thing to work on now: the newest of the last report's first fix and the last lesson's focus
  const lastFix = d.reports.filter((r) => r.fixes.length).at(-1);
  const lastLesson = (d.lessons ?? []).filter((l) => l.summary?.next_focus).at(-1);
  const useLesson = lastLesson && (!lastFix || lastLesson.date > lastFix.publishedAt.slice(0, 10));
  const focus = useLesson || lastFix ? `
    <section class="pf-focus">
      <p class="pf-label">${L.only} · ${esc(day(useLesson ? `${lastLesson.date}T12:00:00Z` : lastFix.publishedAt, lang))}</p>
      <h2>${esc(useLesson ? lastLesson.summary.next_focus : lastFix.fixes[0])}</h2>
      ${!useLesson && lastFix.fixText ? `<p>${esc(lastFix.fixText)}</p>` : ''}
      ${!useLesson && lastFix.fixes.length > 1 ? `<p class="pf-then">${L.then}: ${lastFix.fixes.slice(1).map(esc).join(' · ')}</p>` : ''}
    </section>` : '';
  const best = areas.filter((a) => a.delta > 0).sort((a, b) => b.delta - a.delta)[0];

  const ext = d.external ?? [];
  const tiles = `
    <div class="pl__tiles">
      <div class="pl__tile"><span>${L.reports}</span><b>${d.reports.length}</b></div>
      ${shots.some((x) => x.last > x.first) ? `<div class="pl__tile"><span>${L.shotsUp}</span><b>${shots.filter((x) => x.last > x.first).length}<small>/${shots.length}</small></b></div>` : ''}
      ${change !== null ? `<div class="pl__tile"><span>${L.change}</span><b class="${change > 0 ? 'up' : change < 0 ? 'down' : ''}">${change > 0 ? '▲ +' : change < 0 ? '▼ ' : ''}${fmt(change)}</b></div>` : ''}
      ${ext.length ? `<div class="pl__tile"><span>${L.gwCount}</span><b>${ext.length}</b></div>` : ''}
      ${best ? `<div class="pl__tile"><span>${L.best}</span><b class="up">▲ +${best.delta}</b><small>${esc(best[lang] ?? best.en)}</small></div>` : ''}
    </div>`;

  const charts = matches.length ? `
    <section class="rp__sec">
      <h2 class="rp__h">${L.overall}</h2>
      <div class="pl__card">${lineChart(matches.map((r) => ({ label: day(r.publishedAt, lang), value: r.average, tip: `${day(r.publishedAt, lang)} · ${L.avg} ${fmt(r.average)}/10` })))}</div>
      ${matches.length === 1 ? `<p class="note">${L.grow}</p>` : ''}
    </section>
    <details class="pf-fold">
      <summary>${L.areas}</summary>
      <div class="pl__multiples">${areas.map((a) => `
        <div class="pl__card pl__mini">
          <div class="pl__mini-top"><b>${esc(a[lang] ?? a.en)}</b>${a.delta !== null ? `<span class="rp__delta ${a.delta > 0 ? 'up' : a.delta < 0 ? 'down' : ''}">${a.delta > 0 ? '▲ +' : a.delta < 0 ? '▼ ' : '= '}${a.delta || ''}</span>` : ''}</div>
          ${lineChart(a.vals.map((v, i) => ({ label: day(matches[i].publishedAt, lang), value: v, tip: `${day(matches[i].publishedAt, lang)} · ${v ?? '—'}/10` })), { height: 130, compact: true })}
        </div>`).join('')}
      </div>
    </details>
      <details class="pl__table">
        <summary>${L.table}</summary>
        <div class="pl__scroll"><table>
          <thead><tr><th></th>${matches.map((r) => `<th>${esc(day(r.publishedAt, lang))}</th>`).join('')}<th>Ø</th></tr></thead>
          <tbody>
            ${areas.map((a) => `<tr><th>${esc(a[lang] ?? a.en)}</th>${a.vals.map((v) => `<td>${v ?? '—'}</td>`).join('')}<td><b>${fmt(a.avg)}</b></td></tr>`).join('')}
            <tr class="pl__total"><th>${L.avg}</th>${matches.map((r) => `<td>${fmt(r.average)}</td>`).join('')}<td><b>${fmt(mean(matches.map((r) => r.average)))}</b></td></tr>
          </tbody>
        </table></div>
      </details>` : '';

  // GlassWall (external AI) — every stat charted over time, plus the latest focus areas
  const unitText = (m) => (m.unit === '%' ? '%' : m.unit ? ` ${m.unit}` : '');
  const series = [...new Set(ext.flatMap((e) => e.metrics.map((m) => m.name)))].map((name) => {
    const pts = ext.map((e) => ({ e, m: e.metrics.find((m) => m.name === name) })).filter((p) => p.m);
    const top = Math.max(...pts.map((p) => p.m.value));
    return { name, pts, max: pts[0].m.unit === '%' ? 100 : Math.max(10, Math.ceil((top * 1.25) / 5) * 5) };
  });
  const latest = ext.at(-1);
  const glasswall = ext.length ? `
    <section class="rp__sec">
      <h2 class="rp__h">${L.gw}</h2>
      <p class="note">${L.gwNote}</p>
      ${series.length ? `<div class="pl__multiples">${series.map((s) => {
        const first = s.pts[0].m, last = s.pts.at(-1).m;
        const delta = s.pts.length > 1 ? round1(last.value - first.value) : null;
        return `<div class="pl__card pl__mini">
          <div class="pl__mini-top"><b>${esc(s.name)}</b>${delta !== null ? `<span class="rp__delta">${delta > 0 ? '+' : ''}${fmt(delta)}${last.unit === '%' ? ' pts' : unitText(last)} ${L.since}</span>` : ''}</div>
          ${lineChart(s.pts.map((p) => ({ label: p.e.date, value: p.m.value, tip: `${day(p.e.date, lang)} · ${fmt(p.m.value)}${unitText(p.m)}` })), { height: 130, compact: true, max: s.max })}
        </div>`;
      }).join('')}</div>` : ''}
      ${latest.focus.length ? `<h3 class="pl__sub">${L.gwFocus} · ${esc(day(latest.date, lang))}</h3>
      <div class="pl__gwfocus">${latest.focus.map((f) => `
        <div class="pl__card"><span class="pl__cat">${esc(f.category)}</span><b>${esc(f.title)}</b><p>${esc(f.finding)}</p>
          ${f.drills.map((x) => `<p class="pl__drill">• ${esc(x)}</p>`).join('')}</div>`).join('')}</div>` : ''}
    </section>` : '';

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
    ${focus}${d.reports.length ? '' : `<section class="pf-focus"><h2>${L.welcome}</h2><p>${L.welcomeText}</p></section>`}
    ${myShots(d, lang, L)}${orders(d, lang, L)}
    ${d.reports.length > 1 ? tiles : ''}${pillars}${improvements}${charts}${shotTable}
    <p class="pf-rule">${L.rule}</p>
    ${glasswall}${timeline}`;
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
