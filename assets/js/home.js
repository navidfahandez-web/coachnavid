// Homepage: language switch, contact links and the launch offer badge.
// Lessons are on request. The booking calendar (app.js) is kept for when it comes back.
import { COACH, LAUNCH_OFFER } from './config.js';
import { applyStatic, setLang, t } from './i18n.js';

const waNumber = COACH.whatsapp.replace(/\D/g, '');
const wa = (text) => `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
const $ = (s) => document.querySelector(s);

function render() {
  applyStatic();
  $('[data-hire-mail]').href = `mailto:navid@thepadelbeast.com?subject=${encodeURIComponent(t('hire.subject'))}`;
  $('[data-offer]').hidden = !LAUNCH_OFFER.active;
  if (!waNumber) return;
  $('[data-request-wa]').href = wa(t('req.waText'));
  $('[data-soon-wa]').href = wa(t('soon.waText'));
  $('[data-soon-wa]').hidden = false;
  $('[data-coach-wa]').href = `https://wa.me/${waNumber}`;
  $('[data-coach-wa]').hidden = false;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  setLang(b.dataset.lang);
  render();
});

render();
