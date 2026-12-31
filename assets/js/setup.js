// The player's three choices: dominant eye, who their shots are compared with, and the language of the analysis.
// Picked on the homepage or in the upload form, kept in this browser tab only, and
// filled in for them in the upload form and in the WhatsApp and email messages.
import { t } from './i18n.js';
import { LANGUAGES } from '../../shared/languages.js';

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
  language: LANGUAGES[setup.language]?.own ?? '',
  model: !setup.model ? '' : setup.model === 'navid' ? t('setup.navid') : t(`up.model.${setup.model}`).split(' · ')[0],
});

// Homepage buttons: <button data-eye="right">, <button data-model="coello">
export function renderSetup() {
  const box = document.querySelector('[data-languages]');
  if (box && !box.children.length) {
    box.append(...Object.entries(LANGUAGES).map(([id, l]) => {
      const b = document.createElement('button');
      Object.assign(b, { type: 'button', textContent: l.own, lang: id });
      b.dataset.language = id;
      return b;
    }));
  }
  document.querySelectorAll('[data-language]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.language === setup.language)));
  document.querySelectorAll('[data-eye]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.eye === setup.eye)));
  const w = setupWords(); // the choice stays visible when a card is closed
  document.querySelectorAll('[data-now]').forEach((el) => { el.textContent = w[el.dataset.now] || (el.dataset.now === 'model' ? t('setup.navid') : ''); });
  document.querySelectorAll('[data-model]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.model === (setup.model || 'navid')));
    const [name, hand] = b.textContent.split(' · '); // name on one line, playing hand below
    if (!hand) return;
    const small = document.createElement('small');
    small.textContent = hand;
    b.replaceChildren(`${name} `, small);
  });
}
