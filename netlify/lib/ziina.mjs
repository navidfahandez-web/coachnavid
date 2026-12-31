// Ziina payments: the site creates one payment per order and asks Ziina whether it was really paid.
// Needs ZIINA_API_KEY in Netlify (Ziina → Business → API). Without it the fixed payment links in
// assets/js/config.js are used, and Navid checks the payment in the Ziina app himself.
// ZIINA_TEST=1 makes test payments: no money moves, use Ziina's test cards.
import { SITE_URL } from './google.mjs';
import { readJSON, updateJSON } from './store.mjs';

const env = (k) => (process.env[k] ?? '').trim();
export const ziinaOn = () => Boolean(env('ZIINA_API_KEY'));

async function call(path, body) {
  const res = await fetch(`https://api-v2.ziina.com/api/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${env('ZIINA_API_KEY')}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Ziina: ${out.message || out.error || `HTTP ${res.status}`}`);
  return out;
}

// Ziina tells us about payments of people who close the page after paying. Set up once, by itself.
const HOOK = `${SITE_URL}/api/ziina/webhook`;
async function ensureWebhook() {
  if ((await readJSON('ziina/webhook', {})).url === HOOK) return;
  const r = await call('webhook', { url: HOOK });
  if (r.success) await updateJSON('ziina/webhook', (w) => { w.url = HOOK; }, {});
}

export async function createPayment({ amount, message, back }) {
  await ensureWebhook().catch((err) => console.warn(`Ziina webhook not set up: ${err.message}`));
  const p = await call('payment_intent', {
    amount: Math.round(amount * 100), currency_code: 'AED', message,
    success_url: back, cancel_url: back, failure_url: back,
    ...(env('ZIINA_TEST') === '1' ? { test: true } : {}),
  });
  if (!p.id || !p.redirect_url) throw new Error('Ziina: no payment page came back');
  return { id: p.id, url: p.redirect_url };
}

// 'paid' only when Ziina says it is completed, for the full amount.
export async function paymentState(id, amount) {
  const p = await call(`payment_intent/${encodeURIComponent(id)}`);
  if (p.status === 'completed') return p.currency_code === 'AED' && p.amount >= Math.round(amount * 100) ? 'paid' : 'wrong';
  return ['failed', 'canceled'].includes(p.status) ? 'failed' : 'waiting';
}
