// Homepage: video analysis first, then the coach and lessons on request.
// The booking calendar (app.js) is kept for when it comes back.
import { renderContacts } from './contact.js';
import { applyStatic, setLang } from './i18n.js';
import { renderPlans } from './plans.js';
import './motion.js';

function render() {
  applyStatic();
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
