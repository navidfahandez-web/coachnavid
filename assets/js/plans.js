// Plan cards (homepage and video analysis page): today's prices, payment or request links.
import { ANALYSIS, LAUNCH_OFFER, currentPlan } from './config.js';
import { mailLink, waLink } from './contact.js';
import { t } from './i18n.js';

export function renderPlans() {
  document.querySelectorAll('[data-plan]').forEach((card) => {
    if (!ANALYSIS[card.dataset.plan]) return;
    const plan = currentPlan(card.dataset.plan);
    card.querySelector('[data-price]').textContent = plan.price;
    const regular = card.querySelector('[data-regular]');
    regular.hidden = !plan.regular;
    if (plan.regular) regular.textContent = t('va.offer.regular', { price: plan.regular });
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
