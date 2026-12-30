// Plan cards (homepage and video analysis page): today's prices, payment or request links.
import { ANALYSIS, LAUNCH_OFFER, currentPlan } from './config.js';
import { mailLink, waLink } from './contact.js';
import { t } from './i18n.js';

let shots = 1; // Shot Improvement: 1, 2 or 3 shots in one order
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pack]');
  if (!b) return;
  shots = Number(b.dataset.pack);
  renderPlans();
});

export function renderPlans() {
  document.querySelectorAll('[data-plan]').forEach((card) => {
    if (!ANALYSIS[card.dataset.plan]) return;
    let plan = currentPlan(card.dataset.plan);
    const pack = plan.packs?.[shots];
    const saves = pack ? plan.price * shots - pack.price : 0;
    if (pack) plan = { ...plan, ...pack, name: t('va.pack.name', { plan: plan.name, n: shots }) };
    card.querySelectorAll('[data-pack]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.pack) === shots)));
    card.querySelector('[data-price]').textContent = plan.price;
    const regular = card.querySelector('[data-regular]');
    regular.hidden = !plan.regular && !pack;
    if (pack) regular.textContent = t('va.pack.save', { price: saves });
    else if (plan.regular) regular.textContent = t('va.offer.regular', { price: plan.regular });
    const btn = card.querySelector('[data-buy]');
    const label = btn.querySelector('span');
    const ask = t(plan.regular ? 'va.offer.askText' : 'va.askText', { plan: plan.name, price: plan.price });
    card.querySelector('[data-buy-mail]').href = mailLink(t('va.askSubject', { plan: plan.name }), ask);
    if (plan.link) {
      btn.href = plan.link;
      label.textContent = t('va.pay');
    } else {
      btn.href = waLink(ask);
      label.textContent = t('va.ask');
    }
  });

  document.querySelectorAll('[data-offer]').forEach((el) => { el.hidden = !LAUNCH_OFFER.active; });
  document.querySelectorAll('[data-from]').forEach((el) => {
    el.textContent = t('va.from', { price: Math.min(...Object.keys(ANALYSIS).map((k) => currentPlan(k).price)) });
  });

  // No online payment yet: the first step is a WhatsApp or email request.
  if (Object.keys(ANALYSIS).every((key) => !currentPlan(key).link)) {
    document.querySelector('[data-i18n="va.t1"]').textContent = t('va.ask.t1');
    document.querySelector('[data-i18n="va.p1"]').textContent = t('va.ask.p1');
  }
}
