// Plan cards (homepage and video analysis page): today's prices and the links that start an order.
import { ANALYSIS, LAUNCH_OFFER, currentPlan } from './config.js';
import { mailLink, waLink } from './contact.js';
import { t } from './i18n.js';
import { setupWords } from './setup.js';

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
    const price = card.querySelector('[data-price]');
    price.textContent = plan.price ?? '';
    price.parentElement.hidden = plan.price == null;
    const regular = card.querySelector('[data-regular]');
    regular.hidden = !plan.regular && !pack;
    if (pack) regular.textContent = t('va.pack.save', { price: saves });
    else if (plan.regular) regular.textContent = t('va.offer.regular', { price: plan.regular });
    const btn = card.querySelector('[data-buy]');
    const label = btn.querySelector('span');
    const soon = plan.status === 'soon';
    const pre = plan.status === 'preorder';
    const words = { ...setupWords(), plan: plan.name, price: plan.price };
    const ask = t(soon ? 'va.soon.askText' : pre ? 'va.pre.askText' : plan.regular ? 'va.offer.askText' : 'va.askText', words);
    const mail = card.querySelector('[data-buy-mail]');
    mail.href = mailLink(t(soon ? 'va.soon.subject' : pre ? 'va.pre.subject' : 'va.askSubject', words), ask);
    mail.textContent = t(soon ? 'va.soon.mail' : pre ? 'va.pre.mail' : 'va.askMail');
    card.classList.toggle('place--soon', soon);
    const tag = card.querySelector('[data-status]');
    tag.hidden = !soon && !pre;
    tag.textContent = soon ? t('va.soon.tag') : pre ? t('va.pre.tag') : '';
    // The order starts with the upload form; the payment comes last, on that page
    btn.href = soon ? waLink(ask) : `/upload?plan=${card.dataset.plan}${pack ? `&shots=${shots}` : ''}`;
    btn.target = soon ? '_blank' : '';
    label.textContent = t(soon ? 'va.soon.btn' : pre ? 'va.pre.btn' : 'va.start');
  });

  document.querySelectorAll('[data-offer]').forEach((el) => { el.hidden = !LAUNCH_OFFER.active; });
  document.querySelectorAll('[data-from]').forEach((el) => {
    const onSale = Object.keys(ANALYSIS).map(currentPlan).filter((p) => p.status !== 'soon');
    el.textContent = t(onSale.some((p) => p.status === 'open') ? 'va.from' : 'va.pre.from', { price: Math.min(...onSale.map((p) => p.price)) });
  });
}
