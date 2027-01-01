// Loyalty: every analysed shot that was really paid for is one video on the path. Video 5 is 50% off, video 10 is free,
// 15 is 50% off, 20 is free, and then it starts again. The server works out the count and the price, never the browser.
import { LOYALTY, rewardDeal } from '../assets/js/config.js';

// Navid's own tests from before the launch: never counted, never mailed
export const TEST_ORDERS = ['VA0001', 'VA0002', 'VA0003'];
const DAY = 864e5;

export const rewardAt = (n) => (n > 0 && n % 10 === 0 ? 100 : n > 0 && n % 5 === 0 ? 50 : 0);
const videos = (u) => (u.plan === 'quick' ? u.shots ?? 1 : 1); // a pack of 3 shots = 3 videos
const counts = (u) => !u.inhouse && u.status === 'uploaded' && !TEST_ORDERS.includes(u.ref);
const sum = (list) => list.reduce((n, u) => n + videos(u), 0);

// Is this reward already in an order? An order left unpaid for two weeks gives it back.
export const rewardTaken = (list, n, now = Date.now()) =>
  list.some((u) => u.reward?.n === n && u.status === 'uploaded' && !(u.payment === 'waiting' && now - Date.parse(u.createdAt) > 14 * DAY));

// `mine`: the orders that belong to this player's profile. `all`: every order with this phone number.
export function loyaltyState(mine, all = mine, now = Date.now()) {
  const count = sum(mine.filter((u) => counts(u) && u.payment === 'paid'));
  const checking = sum(mine.filter((u) => counts(u) && ['claimed', 'later'].includes(u.payment)));
  const ready = [], used = [];
  let n = 5;
  for (; n - 1 <= count; n += 5) { // a reward opens when the videos before it are paid, and waits until it is used
    if (rewardTaken(all, n, now)) used.push(n); else ready.push({ n, percent: rewardAt(n), ...rewardDeal(rewardAt(n)) });
  }
  return { count, checking, used, ready: ready.map(({ link, ...r }) => r), next: { n, percent: rewardAt(n), left: n - 1 - count } };
}
export const nextReward = (mine, all) => (LOYALTY.active ? loyaltyState(mine, all).ready[0] ?? null : null);
