// The player's two choices: dominant eye, and who their shots are compared with.
// Picked on the homepage or in the upload form, kept in this browser tab only, and
// filled in for them in the upload form and in the WhatsApp and email messages.
import { t } from './i18n.js';

const KEY = 'navid-setup';
let setup = {};
try { setup = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { /* storage is off: keep it on this page */ }

export const getSetup = () => ({ ...setup });
export function setSetup(change) {
  setup = { ...setup, ...change };
  try { sessionStorage.setItem(KEY, JSON.stringify(setup)); } catch { /* fine */ }
}

// Words for the ready-made messages; empty when nothing is chosen, so the player can type it.
export const setupWords = () => ({
  eye: setup.eye ? t(`up.eye.${setup.eye}`) : '',
  model: !setup.model ? '' : setup.model === 'navid' ? t('setup.navid') : t(`up.model.${setup.model}`).split(' · ')[0],
});

// Homepage buttons: <button data-eye="right">, <button data-model="coello">
export function renderSetup() {
  document.querySelectorAll('[data-eye]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.eye === setup.eye)));
  document.querySelectorAll('[data-model]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.model === (setup.model || 'navid')));
    const [name, hand] = b.textContent.split(' · '); // name on one line, playing hand below
    if (!hand) return;
    const small = document.createElement('small');
    small.textContent = hand;
    b.replaceChildren(`${name} `, small);
  });
}
