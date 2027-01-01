import { TEST_ORDERS } from '../../shared/loyalty.js';

// "How is the shot going?": who gets the one email two weeks after the first analysis. 
const DAY = 864e5;
const digits = (p) => String(p ?? '').replace(/\D/g, '');
const mail = (e) => String(e ?? '').trim().toLowerCase();

// Orders that count: the video is in and it was not left unpaid
const real = (u) => !u.inhouse && u.status === 'uploaded' && u.payment !== 'waiting';
const same = (a, b) => digits(a.phone) === digits(b.phone) || (mail(a.email) && mail(a.email) === mail(b.email));

// Paid Shot Improvement orders, analysis sent `days` ago (and not much longer: no surprise emails about old orders),
// of customers who have ordered only this once.
export const dueFollowups = (list, now, days) => list.filter((u) => {
  const age = (now - Date.parse(u.sharedAt ?? '')) / DAY;
  return real(u) && !TEST_ORDERS.includes(u.ref) && u.plan === 'quick' && u.payment === 'paid' && u.email && u.reportToken && !u.again && age >= days && age < days + 14 &&
    !list.some((x) => x !== u && real(x) && same(x, u));
});
