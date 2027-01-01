// Public details shown on the page. Private settings (API tokens, the number
// that receives requests) live in Netlify environment variables instead.
export const COACH = {
  // Public WhatsApp for questions, e.g. '+370 612 34567'. Leave empty to hide the links.
  whatsapp: '+971 56 167 7227',
  // Public email for questions, lessons and videos.
  email: 'navid@thepadelbeast.com',
};

// Video analysis: paste your Ziina payment links for the regular prices here (one per plan).
// Leave a link empty and that plan's button becomes "Request on WhatsApp" instead.
export const ANALYSIS = {
  quick:    { name: 'Shot Improvement', price: 149, link: '',
              packs: { 2: { price: 269, link: '' }, 3: { price: 379, link: '' } } }, // 2 or 3 shots, paid together
  situations: { name: 'Match Situations', price: null, link: '' }, // up to 5 points, 1 min each; no price yet: the card shows none
  match:    { name: 'Match Report',     price: 349, link: 'https://pay.ziina.com/thepadelbeast/DO64tYVhRa' },
  progress: { name: 'Progress Plan',    price: 599, link: 'https://pay.ziina.com/thepadelbeast/vr4O8tt8bH' },
};

// Launch offer for the first orders. Set active to false when it ends: the regular
// prices and payment links above come back everywhere.
// Paste the Ziina links made for the launch amounts here, never the regular-price ones.
// While a link is empty, that button becomes "Request on WhatsApp".
export const LAUNCH_OFFER = {
  active: true,
  orders: 30,
  plans: {
    quick:    { price: 99,  link: 'https://pay.ziina.com/thepadelbeast/_L3Q7t-_8',
                packs: { 2: { price: 179, link: 'https://pay.ziina.com/thepadelbeast/TLmMyRko0' }, 3: { price: 249, link: 'https://pay.ziina.com/thepadelbeast/SiPlviAQuB' } } },
    match:    { price: 199, link: 'https://pay.ziina.com/thepadelbeast/z9Atunw4T' },
    progress: { price: 449, link: 'https://pay.ziina.com/thepadelbeast/V-40weSPm' },
  },
};

// "The same shot again": two weeks after the first Shot Improvement analysis the customer gets one email
// (followup-daily.mjs) with a private link for this discount. Same number of shots as the first order.
export const AGAIN = { active: true, percent: 25, days: 14 };

// Loyalty (shared/loyalty.js): at 5, 15, 25… points 50% off, at 10, 20, 30… points free. For one shot in Shot Improvement.
export const LOYALTY = { active: true };

// Ziina links for the discount prices, one per amount. An empty one: the payment page is made with the Ziina key
// when that is set, else the order says that Navid sends the payment details.
export const DEAL_LINKS = {
  49: 'https://pay.ziina.com/thepadelbeast/bstqmrTQer',
  74: 'https://pay.ziina.com/thepadelbeast/ZKbFEQRA3a',
  134: 'https://pay.ziina.com/thepadelbeast/PWFHGUTFJ',
  186: 'https://pay.ziina.com/thepadelbeast/j_D8x-s0Ch',
};
export function rewardDeal(percent) {
  const full = currentPlan('quick').price;
  const price = Math.floor(full * (1 - percent / 100));
  return { price, full, link: DEAL_LINKS[price] ?? '' };
}

export function againDeal(shots) {
  const plan = currentPlan('quick');
  const full = plan.packs?.[shots]?.price ?? plan.price;
  const price = Math.floor(full * (1 - AGAIN.percent / 100));
  return { price, full, link: DEAL_LINKS[price] ?? '' };
}

// What can be bought today, by plan:
//   'open'     normal order
//   'preorder' can be ordered now, the analysis starts when it opens
//   'soon'     not for sale yet: the button becomes "Tell me when it opens" (payment links are ignored)
export const STATUS = { quick: 'open', situations: 'soon', match: 'soon', progress: 'soon' };

// What a customer pays today, and where the button goes.
export function currentPlan(key) {
  const plan = ANALYSIS[key];
  const deal = LAUNCH_OFFER.active ? LAUNCH_OFFER.plans[key] : null;
  const status = STATUS[key] ?? 'open';
  const now = { ...plan, ...(deal ? { ...deal, regular: plan.price } : {}), status };
  return status === 'soon' ? { ...now, link: '' } : now;
}
