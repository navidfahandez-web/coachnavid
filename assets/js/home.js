// Homepage: video analysis first, then the coach and lessons on request.
// The booking calendar (app.js) is kept for when it comes back.
import { renderContacts } from './contact.js';
import { applyStatic, setLang } from './i18n.js';
import { renderPlans } from './plans.js';
import { renderSetup, setSetup } from './setup.js';
import './motion.js';

function render() {
  applyStatic();
  renderContacts();
  renderPlans();
  renderSetup();
}

document.addEventListener('click', (e) => {
  const pick = e.target.closest('[data-eye], [data-model], [data-language]');
  if (pick) {
    const { eye, model, language } = pick.dataset;
    setSetup(eye ? { eye } : model ? { model } : { language });
    renderSetup();
    renderContacts(); // the messages carry the choice
    renderPlans();
    return;
  }
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  setLang(b.dataset.lang);
  render();
});

render();

// The lessons moved to their own page: old links to them still work.
if (document.querySelector('#plans') && ['#book', '#hire', '#where', '#soon'].includes(location.hash)) location.replace(`/lessons${location.hash}`);

// Phones: the order bar shows between the first button and the plans, and after them, never next to another order button.
const bar = document.querySelector('[data-orderbar]');
if (bar) {
  const busy = new Set();
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((e) => busy[e.isIntersecting ? 'add' : 'delete'](e.target));
    bar.classList.toggle('is-on', !busy.size);
  });
  document.querySelectorAll('.va-hero .hero__cta, #plans, #contact, .va-upload-cta, .foot').forEach((el) => watch.observe(el));
}

// Computers have the room: the later plans show their full list.
if (matchMedia('(min-width: 961px)').matches) document.querySelectorAll('.plan__more').forEach((d) => { d.open = true; });
