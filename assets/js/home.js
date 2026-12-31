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
