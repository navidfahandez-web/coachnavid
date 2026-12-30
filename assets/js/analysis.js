// Video analysis page: language switch, plans, WhatsApp and email links.
import { renderContacts } from './contact.js';
import { applyStatic, setLang, t } from './i18n.js';
import { renderPlans } from './plans.js';
import './motion.js';

function render() {
  applyStatic();
  document.title = t('va.meta');
  renderContacts();
  renderPlans();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  setLang(b.dataset.lang);
  render();
});

render();
