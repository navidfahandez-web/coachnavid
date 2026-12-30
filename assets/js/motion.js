// Motion on the video analysis pages: the student víbora preview, the example clip and the energy chain.
// Videos only play while they are on screen. With "reduce motion" on, nothing starts by itself.
import { t } from './i18n.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function whenVisible(el, enter, leave) {
  new IntersectionObserver(([e]) => (e.isIntersecting ? enter() : leave()), { threshold: 0.25 }).observe(el);
}

// ---------- víbora preview: three parts, one after the other ----------
const player = document.querySelector('[data-shots]');
let relabel = () => {};
if (player) {
  const videos = [...player.querySelectorAll('video')];
  const tabs = [...player.querySelectorAll('[data-shot]')];
  const toggle = player.querySelector('[data-toggle]');
  let now = 0;
  let paused = calm;
  let visible = false;

  relabel = () => {
    toggle.setAttribute('aria-label', t(paused ? 'shots.play' : 'shots.pause'));
    toggle.classList.toggle('is-paused', paused);
  };
  const sync = () => {
    const v = videos[now];
    if (visible && !paused) v.play().catch(() => { paused = true; relabel(); }); // autoplay refused
    else v.pause();
  };
  const show = (i) => {
    videos[now].pause();
    now = i;
    videos.forEach((v, k) => v.classList.toggle('is-on', k === now));
    tabs.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === now)); b.style.setProperty('--p', 0); });
    videos[now].currentTime = 0;
    videos[(now + 1) % videos.length].preload = 'auto'; // the next part is ready in time
    sync();
  };

  videos.forEach((v, i) => {
    v.addEventListener('ended', () => show((i + 1) % videos.length));
    v.addEventListener('timeupdate', () => { if (i === now && v.duration) tabs[i].style.setProperty('--p', v.currentTime / v.duration); });
  });
  tabs.forEach((b, i) => b.addEventListener('click', () => { paused = false; show(i); relabel(); }));
  toggle.addEventListener('click', () => { paused = !paused; sync(); relabel(); });
  whenVisible(player, () => { visible = true; sync(); }, () => { visible = false; sync(); });
  relabel();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-lang]')) relabel(); });

// ---------- example clip: plays without sound when you reach it ----------
const clip = document.querySelector('[data-autoclip]');
if (clip && !calm) {
  let byHand = false; // once someone pauses it, leave it paused
  let mine = false;
  clip.addEventListener('pause', () => { if (!mine && !clip.ended) byHand = true; mine = false; });
  whenVisible(clip,
    () => { if (!byHand) { if (clip.currentTime === 0) clip.muted = true; clip.play().catch(() => {}); } },
    () => { if (!clip.paused) { mine = true; clip.pause(); } });
}

// ---------- energy chain: each word lights up as you scroll ----------
const chain = document.querySelector('[data-chain]');
if (chain && !calm) {
  const words = [...chain.children];
  let queued = false;
  chain.classList.add('is-live');
  const light = () => {
    queued = false;
    words.forEach((w) => w.classList.toggle('is-lit', w.getBoundingClientRect().top < innerHeight * 0.68));
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(light); } }, { passive: true });
  addEventListener('resize', light);
  light();
}
