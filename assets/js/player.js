// Player progress: coachnavid.com/player/<token> — the player's rating, reports and orders. No videos here: they go to the player by email.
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
    my: 'My shots', myNote: 'Navid rates your shot in every report. Send the same shot again after a few weeks to see it change.',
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
    gwEntry: 'GlassWall AI analysis', stats: 'Stats from your last video',
  },
  es: {
    my: 'Mis golpes', myNote: 'Navid puntúa tu golpe en cada informe. Envía el mismo golpe unas semanas después y mira cómo cambia.',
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
    gwEntry: 'Análisis de GlassWall AI', stats: 'Datos de tu último video',
  },
  lt: {
    my: 'Mano smūgiai', myNote: 'Navid įvertina jūsų smūgį kiekvienoje ataskaitoje. Po kelių savaičių atsiųskite tą patį smūgį ir pamatysite pokytį.',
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
    gwEntry: 'GlassWall AI analizė', stats: 'Paskutinio video statistika',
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

// ---------- my shots: the rating Navid gave each shot, first → now ----------
function myShots(d, lang, L) {
  const by = new Map();
  const add = (id, v) => { if (Number.isFinite(v)) by.set(id, [...(by.get(id) ?? []), v]); };
  for (const r of d.reports) {
    for (const x of r.shotRatings ?? []) add(x.shot, x.score);
    if (r.kind === 'match') for (const a of AREAS) for (const s of a.shots) add(s.id, r.scores?.[a.id]?.shots?.[s.id]?.score);
  }
  if (!by.size) return '';
  const name = (id) => { const s = SHOTS.find((x) => x.id === id) ?? AREAS.flatMap((a) => a.shots).find((x) => x.id === id); return s?.[lang] ?? s?.en ?? id; };
  return `<section class="rp__sec">
    <h2 class="rp__h">${L.my}</h2>
    <p class="note">${L.myNote}</p>
    <div class="pf-rates">${[...by].map(([id, v]) => raceRow(name(id), v[0], v.at(-1), v.length, L)).join('')}</div>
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

  // what was counted in the newest video that has numbers
  const counted = d.reports.filter((r) => r.stats?.length).at(-1);
  const stats = counted ? `
    <section class="rp__sec">
      <h2 class="rp__h">${L.stats}</h2>
      <dl class="rp__stats">${counted.stats.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join('')}</dl>
    </section>` : '';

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
    ${d.reports.length ? '' : `<section class="pf-focus"><h2>${L.welcome}</h2><p>${L.welcomeText}</p></section>`}
    ${pillars}${myShots(d, lang, L)}${stats}${timeline}${orders(d, lang, L)}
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
