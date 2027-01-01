// Loyalty: every analysed shot that was really paid for is 1 point (a pack of 3 = 3 points), and the first paid order gives
// 1 welcome point extra, once. The video that makes point 5 is 50% off, point 10 is free, 15 is 50% off, 20 is free, and then
// it starts again. A pack can jump over a reward: it is kept for the next order. The server works out the count and the price, never the browser.
import { LOYALTY, rewardDeal } from '../assets/js/config.js';

// Navid's own tests from before the launch: never counted, never mailed
export const TEST_ORDERS = ['VA0001', 'VA0002', 'VA0003'];
const WELCOME = 1;
const DAY = 864e5;

export const rewardAt = (n) => (n > 0 && n % 10 === 0 ? 100 : n > 0 && n % 5 === 0 ? 50 : 0);
const points = (u) => (u.plan === 'quick' ? u.shots ?? 1 : 1); 
const counts = (u) => !u.inhouse && u.status === 'uploaded' && !TEST_ORDERS.includes(u.ref);
const sum = (list) => list.reduce((n, u) => n + points(u), 0);

// Is this reward already in an order? An order left unpaid for two weeks gives it back.
export const rewardTaken = (list, n, now = Date.now()) =>
  list.some((u) => u.reward?.n === n && u.status === 'uploaded' && !(u.payment === 'waiting' && now - Date.parse(u.createdAt) > 14 * DAY));

// `mine`: the orders that belong to this player's profile. `all`: every order with this phone number.
export function loyaltyState(mine, all = mine, now = Date.now()) {
  const paid = sum(mine.filter((u) => counts(u) && u.payment === 'paid'));
  const open = sum(mine.filter((u) => counts(u) && ['claimed', 'later'].includes(u.payment)));
  const count = paid && paid + WELCOME, checking = open && open + (paid ? 0 : WELCOME);
  const ready = [], used = [];
  let n = 5;
  for (; n - 1 <= count; n += 5) { // the next video makes point n: the reward opens, and waits until it is used
    if (rewardTaken(all, n, now)) used.push(n); else ready.push({ n, percent: rewardAt(n), ...rewardDeal(rewardAt(n)) });
  }
  return { count, checking, used, ready: ready.map(({ link, ...r }) => r), next: { n, percent: rewardAt(n), left: n - count } };
}
export const nextReward = (mine, all) => (LOYALTY.active ? loyaltyState(mine, all).ready[0] ?? null : null);
