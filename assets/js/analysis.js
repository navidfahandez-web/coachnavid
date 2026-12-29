// Video analysis page: language switch, Stripe payment buttons and WhatsApp links.
import { applyStatic, setLang, t } from './i18n.js';
import { ANALYSIS, COACH, LAUNCH_OFFER, currentPlan } from './config.js';

const waNumber = (COACH.whatsapp || '').replace(/\D/g, '');
const wa = (text) => `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;

function render() {
  applyStatic();
  document.title = t('va.meta');

  document.querySelectorAll('[data-plan]').forEach((card) => {
    if (!ANALYSIS[card.dataset.plan]) return;
    const plan = currentPlan(card.dataset.plan);
    card.querySelector('[data-price]').textContent = plan.price;
    const regular = card.querySelector('[data-regular]');
    regular.hidden = !plan.regular;
    if (plan.regular) regular.textContent = t('va.offer.regular', { price: plan.regular });
    const btn = card.querySelector('[data-buy]');
    const label = btn.querySelector('span');
    if (plan.link) {
      btn.href = plan.link;
      label.textContent = t('va.pay');
    } else {
      btn.href = wa(t(plan.regular ? 'va.offer.askText' : 'va.askText', { plan: plan.name, price: plan.price }));
      label.textContent = t('va.ask');
    }
  });

  document.querySelector('[data-offer]').hidden = !LAUNCH_OFFER.active;

  // No online payment yet: the first step is a WhatsApp request.
  if (Object.keys(ANALYSIS).every((key) => !currentPlan(key).link)) {
    document.querySelector('[data-i18n="va.t1"]').textContent = t('va.ask.t1');
    document.querySelector('[data-i18n="va.p1"]').textContent = t('va.ask.p1');
  }

  document.querySelectorAll('[data-send-wa]').forEach((a) => {
    a.href = wa(t('va.waText'));
    a.hidden = !waNumber;
  });
  const foot = document.querySelector('[data-coach-wa]');
  if (foot && waNumber) { foot.href = `https://wa.me/${waNumber}`; foot.hidden = false; }
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  setLang(b.dataset.lang);
  render();
});

render();

// Direct links such as /analysis#eye-test: jump once the texts are in place
const linked = document.getElementById(location.hash.slice(1));
linked?.scrollIntoView?.({ behavior: 'instant' });
