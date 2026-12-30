// Public details shown on the page. Private settings (API tokens, the number
// that receives requests) live in Netlify environment variables instead.
export const COACH = {
  // Public WhatsApp for questions, e.g. '+370 612 34567'. Leave empty to hide the links.
  whatsapp: '+971 56 167 7227',
  // Public email for questions, lessons and videos.
  email: 'navid@thepadelbeast.com',
};

// Video analysis: paste your Stripe payment links for the regular prices here (one per plan).
// Leave a link empty and that plan's button becomes "Request on WhatsApp" instead.
export const ANALYSIS = {
  quick:    { name: 'Shot Improvement', price: 149, link: '' },
  match:    { name: 'Match Report',     price: 349, link: '' },
  progress: { name: 'Progress Plan',    price: 599, link: '' },
};

// Launch offer for the first orders. Set active to false when it ends: the regular
// prices and payment links above come back everywhere.
// Paste the Stripe links made for the launch amounts here, never the regular-price ones.
// While a link is empty, that button becomes "Request on WhatsApp".
export const LAUNCH_OFFER = {
  active: true,
  orders: 30,
  plans: {
    quick:    { price: 99,  link: '' },
    match:    { price: 199, link: '' },
    progress: { price: 449, link: '' },
  },
};

// What a customer pays today, and where the button goes.
export function currentPlan(key) {
  const plan = ANALYSIS[key];
  const deal = LAUNCH_OFFER.active ? LAUNCH_OFFER.plans[key] : null;
  return deal ? { ...plan, ...deal, regular: plan.price } : plan;
}
