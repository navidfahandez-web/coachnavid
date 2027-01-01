// Student's video analysis report: coachnavid.com/report/<token>
import { AREAS, KINDS, SHOTS, itemVideo, statRows, toSeconds } from '../../shared/report.js';
import { dirOf, localeOf, reportLabels } from '../../shared/languages.js';
import { machineOf, machinePlan, machineWords } from '../../shared/machine.js';
import { coachMessage, coachWords } from '../../shared/coach-message.js';
import { demoReport } from '../../shared/demo.js';
import { FITNESS_ON, fitnessSoon, forPlayer, showsDrill } from '../../shared/soon.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const para = (s) => esc(s).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br />')}</p>`).join('');
const token = location.pathname.split('/').filter(Boolean).pop();
const drive = (id) => `https://drive.google.com/file/d/${encodeURIComponent(id)}`;

let adminKey = '';
try { adminKey = sessionStorage.getItem('navid-admin-key') || localStorage.getItem('navid-admin-key') || ''; } catch { /* blocked */ }

function scorecard(r, L) {
  const prev = [...r.history].reverse().find((h) => h.kind === 'match');
  return `
    <section class="rp__sec">
      <h2 class="rp__h">${L.scorecard}</h2>
      <div class="rp__scores">${AREAS.map((a) => {
        const s = r.scores?.[a.id] ?? {};
        if (!s.score) return '';
        const before = prev?.scores?.[a.id]?.score;
        const delta = before ? Math.round((s.score - before) * 10) / 10 : 0;
        const shots = a.shots.filter((x) => s.shots?.[x.id]?.score);
        const shotList = shots.length ? `<ul class="rp__shots">${shots.map((x) => {
          const v = s.shots[x.id].score;
          const was = prev?.scores?.[a.id]?.shots?.[x.id]?.score;
          const d = was ? v - was : 0;
          return `<li><span>${esc(x[r.lang] ?? x.en)}${s.shots[x.id].note ? ` — ${esc(s.shots[x.id].note)}` : ''}</span><span><b>${v}</b>${d ? ` <span class="rp__delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</span>` : ''}</span></li>`;
        }).join('')}</ul>` : '';
        return `<div class="rp__score">
          <div class="rp__score-top"><span>${esc(a[r.lang] ?? a.en)}</span><b>${s.score}<small>/10</small></b></div>
          <div class="rp__bar"><i style="width:${s.score * 10}%"></i>${before ? `<em style="left:${before * 10}%" title="${L.prev}"></em>` : ''}</div>
          ${s.note || before ? `<p>${esc(s.note)}${before ? ` <span class="rp__delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '='}${delta || ''} ${L.prev}</span>` : ''}</p>` : ''}
          ${shotList}
        </div>`;
      }).join('')}</div>
    </section>`;
}

const soonLang = (lang) => (['en', 'es', 'lt'].includes(lang) ? '' : ' lang="en" dir="ltr"'); // no translation yet

// The shot's name above its fixes, when the report covers more than one shot
function shotName(i, r) {
  const s = new Set(r.items.map((x) => x.shot).filter(Boolean)).size > 1 && SHOTS.find((x) => x.id === i.shot);
  return s ? `<span class="rp__shot">${esc(s[r.lang] ?? s.en)}</span>` : '';
}

function items(r, L) {
  const list = r.items.filter((i) => i.title);
  if (!list.length) return '';
  return `
    <section class="rp__sec">
      <h2 class="rp__h">${r.kind === 'match' ? L.fixes : L.errors}</h2>
      ${machineChoice(r, list)}
      <ol class="rp__items">${list.map((i, n) => {
        const sec = toSeconds(i.time);
        const time = i.time ? (itemVideo(r, i) && sec !== null
          ? `<a class="rp__time" href="${drive(itemVideo(r, i))}/view?t=${sec}" target="_blank" rel="noopener">▶ ${L.watch} ${esc(i.time)}</a>`
          : `<span class="rp__time">${esc(i.time)}</span>`) : '';
        return `<li class="rp__item">
          <div class="rp__num">${n + 1}</div>
          <div>
            ${shotName(i, r)}${time}
            <h3>${esc(i.title)}</h3>
            ${i.detail ? para(i.detail) : ''}
            ${i.fix ? `<div class="rp__fix"><b>${L.fix}</b>${para(i.fix)}</div>` : ''}
            ${i.drillName || i.drillHow ? `<div class="rp__drill"><b>${L.drill}: ${esc(i.drillName)}</b>${para(i.drillHow)}</div>` : ''}
            ${machineBox(r, i)}
            ${breakdown(r, i)}
          </div>
        </li>`;
      }).join('')}</ol>
      ${FITNESS_ON ? '' : `<div class="rp__drill"${soonLang(r.lang)}><b>${fitnessSoon(r.lang).title}</b><p>${fitnessSoon(r.lang).text}</p></div>`}
    </section>`;
}

// The same drill with a ball machine: shown when the player chooses it above the fixes
const ownWords = (lang) => (machineWords(lang) === machineWords('en') && lang !== 'en' ? ' lang="en" dir="ltr"' : ''); // no translation yet
function machineBox(r, i) {
  const m = machinePlan(machineOf(i), r.lang);
  if (!m) return '';
  const w = machineWords(r.lang);
  return `<div class="rp__drill rp__machine" data-machine${r.machine && r.machine !== 'no' ? '' : ' hidden'}${ownWords(r.lang)}><b>${esc(w.title)}</b>
    <p>${esc(w.place)}</p>
    <ol>${m.balls.map((b) => `<li><strong>${esc(b.name)}</strong>: ${esc(b.land)}<br /><span>${esc(b.settings)}</span></li>`).join('')}</ol>
    <p>${esc(m.plan)}</p>
    <p class="note">${[w.check, w.alone, r.machine === 'other' ? '' : w.tenniix, w.safe].filter(Boolean).map(esc).join(' ')}</p></div>`;
}
function machineChoice(r, list) {
  if (!list.some((i) => machinePlan(machineOf(i), r.lang))) return '';
  const w = machineWords(r.lang), on = Boolean(r.machine && r.machine !== 'no');
  return `<div class="rp__how rp__noprint"${ownWords(r.lang)}><span>${esc(w.how)}</span><div class="cm__size" role="group" aria-label="${esc(w.how)}">
    <button type="button" class="pill" data-how="partner" aria-pressed="${!on}">${esc(w.partner)}</button><button type="button" class="pill" data-how="machine" aria-pressed="${on}">${esc(w.machine)}</button></div></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-how]');
  if (!b) return;
  document.querySelectorAll('[data-how]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('[data-machine]').forEach((x) => { x.hidden = b.dataset.how !== 'machine'; });
});

// The shot in 3 marked pictures (preparation → contact → ending), when Navid chose to show it
function breakdown(r, item) {
  const s = (r.breakdown ?? []).find((x) => r.items[x.index] === item);
  if (!s) return '';
  return `<div class="rp__bd"><b>${reportLabels(r.lang).phases}</b>
    <div class="rp__bd-row">${s.phases.map((p) => `<figure><a href="${esc(p.img)}" target="_blank" rel="noopener"><img src="${esc(p.img)}" alt="${esc(p.name)} ${esc(p.time)}" loading="lazy" /></a><figcaption><b>${esc(p.name)}</b> · ${esc(p.time)}${p.caption ? `<br />${esc(p.caption)}` : ''}</figcaption></figure>`).join('')}</div>
  </div>`;
}

// The player's own coach: a ready message they can change, copy and send
function coachBox(r) {
  if (r.coachView || !r.items.some((i) => i.title)) return '';
  const w = coachWords(r.lang);
  return `
    <section class="rp__sec rp__coach rp__noprint" id="coach">
      <h2 class="rp__h">${w.title}</h2>
      <p class="note">${w.intro}</p>
      <div class="cm">
        ${w.own ? '' : `<label class="field cm__who">${w.who} <small class="field__opt">${w.whoHint}</small><input data-cm-who maxlength="40" autocomplete="off" /></label>`}
        <div class="cm__size" role="group" aria-label="${w.message}"${r.items.some(showsDrill) ? '' : ' hidden'}><button type="button" class="pill" data-cm-size="short" aria-pressed="true">${w.short}</button><button type="button" class="pill" data-cm-size="full" aria-pressed="false">${w.full}</button></div>
        <label class="field cm__text">${w.message}<textarea data-cm-text rows="14" dir="auto"></textarea></label>
        <div class="rp__share">
          <button class="btn btn--lime" type="button" data-cm-copy>${w.copy}</button>
          <a class="btn btn--ghost" data-cm-wa target="_blank" rel="noopener">${w.wa}</a>
          <a class="btn btn--ghost" data-cm-mail>${w.mail}</a>
        </div>
        <p class="form__fine">${w.note}</p>
      </div>
    </section>`;
}

function wireCoach(r) {
  const box = $('[data-cm-text]');
  if (!box) return;
  const w = coachWords(r.lang);
  const url = `${location.origin}/report/${r.coachToken ?? token}`;
  let full = false, typed = false;
  const links = () => {
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight + 4}px`; // the whole message is visible
    $('[data-cm-wa]').href = `https://wa.me/?text=${encodeURIComponent(box.value)}`;
    $('[data-cm-mail]').href = `mailto:?subject=${encodeURIComponent(w.subject)}&body=${encodeURIComponent(box.value.replace(/\n/g, '\r\n'))}`;
  };
  const write = () => {
    const coach = $('[data-cm-who]')?.value ?? '';
    // After the player changed the text, a new coach name only changes the first line
    if (typed) box.value = [coachMessage({ items: r.items, lang: r.lang, url, coach, full }).split('\n')[0], ...box.value.split('\n').slice(1)].join('\n');
    else box.value = coachMessage({ items: r.items, lang: r.lang, url, coach, full });
    links();
  };
  box.addEventListener('input', () => { typed = true; links(); });
  $('[data-cm-who]')?.addEventListener('input', write);
  document.querySelectorAll('[data-cm-size]').forEach((b) => b.addEventListener('click', () => {
    full = b.dataset.cmSize === 'full'; typed = false;
    document.querySelectorAll('[data-cm-size]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    write();
  }));
  const copy = $('[data-cm-copy]');
  let timer;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(box.value); } catch { box.select(); document.execCommand('copy'); }
    copy.textContent = w.copied;
    clearTimeout(timer);
    timer = setTimeout(() => { copy.textContent = w.copy; }, 2500);
  });
  write();
}

function render(data) {
  const r = forPlayer(data);
  const L = reportLabels(r.lang);
  document.documentElement.lang = r.lang;
  $('[data-report]').dir = dirOf(r.lang);
  document.title = `${L.report} · ${r.student.firstName} · Coach Navid`;
  const kindName = KINDS[r.kind]?.name ?? '';
  const date = new Date(r.publishedAt || r.updatedAt || r.createdAt).toLocaleDateString(localeOf(r.lang), { day: 'numeric', month: 'long', year: 'numeric' });
  const media = r.mediaFileId ? `
    <section class="rp__sec">
      <h2 class="rp__h">${r.kind === 'match' ? L.voiceover : L.voice}</h2>
      <div class="rp__embed ${r.kind === 'match' ? '' : 'rp__embed--audio'}"><iframe src="${drive(r.mediaFileId)}/preview" allow="autoplay" title="${esc(L.voice)}"></iframe></div>
      <a class="rp__print-link" href="${drive(r.mediaFileId)}/view">${drive(r.mediaFileId)}/view</a>
    </section>` : '';
  const weeks = r.weeks?.some((w) => w.focus || w.plan) ? `
    <section class="rp__sec">
      <h2 class="rp__h">${L.plan}</h2>
      <div class="rp__weeks">${r.weeks.map((w, i) => `<div class="rp__week"><span>${L.week} ${i + 1}</span><h3>${esc(w.focus)}</h3>${para(w.plan)}</div>`).join('')}</div>
    </section>` : '';
  const history = r.history.length ? `
    <section class="rp__sec rp__noprint">
      <h2 class="rp__h">${L.history}</h2>
      <ul class="rp__history">${r.history.map((h) => `<li><a href="/report/${esc(h.token)}">${esc(KINDS[h.kind]?.name)} · ${new Date(h.publishedAt).toLocaleDateString('en-GB')} — ${esc(h.headline)}</a></li>`).join('')}</ul>
    </section>` : '';

  // a pack: every shot's own video
  const videos = [...new Set([r.videoFileId, ...(r.items ?? []).filter((i) => i.title).map((i) => i.videoFileId)].filter(Boolean))];
  $('[data-report]').innerHTML = `
    ${r.status !== 'published' ? `<p class="rp__draft">${L.draft}</p>` : ''}
    ${r.coachView ? `<p class="rp__draft">${esc(coachWords(r.lang).seen.replace('{name}', () => r.student.firstName))} <a href="/analysis">${esc(coachWords(r.lang).seenCta)} →</a></p>` : ''}
    ${r.example ? '<p class="rp__draft">📋 Example report — this is what you receive. <a href="/analysis#plans">Get your own analysis →</a></p>' : ''}
    <section class="rp__hero">
      <p class="kicker">${L.report} · ${esc(kindName)} · ${esc(r.ref)}</p>
      <h1 class="rp__title">${esc(r.headline || kindName)}</h1>
      <p class="rp__for">${L.for ? `${L.for} ` : ''}<b>${esc(r.student.firstName)} ${esc(r.student.lastName)}</b> · ${esc(date)}</p>
      <p class="rp__by">${L.by}</p>
    </section>
    ${videos.length ? `<section class="rp__sec rp__noprint"><h2 class="rp__h">${L.video}</h2>${videos.map((id, n) => `<div class="rp__embed"><iframe src="${drive(id)}/preview" allow="autoplay" allowfullscreen loading="${n ? 'lazy' : 'eager'}" title="${esc(L.video)}${videos.length > 1 ? ` ${n + 1}` : ''}"></iframe></div>`).join('')}</section>` : ''}
    ${r.summary ? `<section class="rp__sec"><h2 class="rp__h">${L.summary}</h2>${para(r.summary)}</section>` : ''}
    ${r.strengths ? `<section class="rp__sec rp__good"><h2 class="rp__h">${L.strengths}</h2>${para(r.strengths)}</section>` : ''}
    ${statRows(r).length ? `<section class="rp__sec"><h2 class="rp__h">${L.stats}</h2><dl class="rp__stats">${statRows(r).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>` : ''}
    ${KINDS[r.kind]?.scores ? scorecard(r, L) : ''}
    ${items(r, L)}
    ${media}
    ${weeks}
    ${coachBox(r)}
    ${r.closing ? `<section class="rp__sec rp__closing"><h2 class="rp__h">${L.closing}</h2>${para(r.closing)}<p class="rp__sign">— Coach Navid</p></section>` : ''}
    ${r.playerToken ? `<div class="rp__progress rp__noprint"><p>📈 ${L.progress}</p><a class="btn btn--lime" href="/player/${esc(r.playerToken)}">${L.progressCta}</a></div>` : ''}
    <div class="rp__cta rp__noprint">
      <button class="btn btn--lime" type="button" data-pdf>${L.pdf}</button>
      ${r.coachView ? '' : `<a class="btn btn--ghost" href="/#book">${L.book}</a>`}
    </div>
    ${history}`;
  wireCoach(r);
  if (location.hash === '#coach') $('#coach')?.scrollIntoView({ behavior: 'instant' });
  pdfUrl = r.pdfFileId ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(r.pdfFileId)}` : null;
  document.querySelectorAll('[data-pdf]').forEach((b) => { b.hidden = false; b.textContent = b.closest('nav') ? 'PDF' : r.coachView ? coachWords(r.lang).print : L.pdf; });
}

// Real PDF file when the site made one (published reports); otherwise the browser's Save as PDF.
let pdfUrl = null;
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-pdf]')) return;
  if (pdfUrl) location.href = pdfUrl; else window.print();
});

(token.startsWith('demo-') ? Promise.resolve(demoReport(token)).then((r) => { if (!r) throw new Error(); return r; }) : fetch(`/api/report/${encodeURIComponent(token)}`, { headers: adminKey ? { 'x-admin-key': adminKey } : {} })
  .then(async (res) => { if (!res.ok) throw new Error(); return res.json(); }))
  .then(render)
  .catch(() => { $('[data-report]').innerHTML = '<p class="note">This report isn’t available. Please check the link Coach Navid sent you.</p>'; });
