// Every day at 08:00 UTC (noon in Dubai): one email to customers whose first Shot Improvement analysis was sent
// two weeks ago. How is the shot going, and the same shot again for 25% less. Once per customer.
import { randomBytes } from 'node:crypto';
import { logActivity, readJSON, updateJSON } from '../lib/store.mjs';
import { SITE_URL } from '../lib/google.mjs';
import { dueFollowups } from '../lib/followup.mjs';
import { mailFollowup } from '../lib/mail.mjs';
import { AGAIN, STATUS, againDeal } from '../../assets/js/config.js';

const KEY = 'uploads/list';
export default async () => {
  if (!AGAIN.active || STATUS.quick !== 'open') return new Response('off');
  const due = dueFollowups(await readJSON(KEY, []), Date.now(), AGAIN.days);
  for (const { id } of due) {
    // Taken first, so the same email can never go out twice
    const u = await updateJSON(KEY, (list) => {
      const x = dueFollowups(list, Date.now(), AGAIN.days).find((y) => y.id === id);
      if (!x) return null;
      x.again = { code: randomBytes(16).toString('hex'), status: 'sending', at: new Date().toISOString() };
      return structuredClone(x);
    }, []);
    if (!u) continue;
    try {
      const r = await readJSON(`reports/by-ref/${u.ref}`);
      await mailFollowup(u, { url: `${SITE_URL}/upload?again=${u.again.code}`, deal: againDeal(u.shots ?? 1), percent: AGAIN.percent, report: r });
      await updateJSON(KEY, (list) => { const x = list.find((y) => y.id === id); if (x?.again) x.again.status = 'sent'; }, []);
      await logActivity({ kind: 'sent', text: `Order ${u.ref}: two-week email sent to ${u.firstName} (same shot again, ${AGAIN.percent}% off).` });
    } catch (err) {
      console.error(`${u.ref} two-week email: ${err.message}`);
      await updateJSON(KEY, (list) => { const x = list.find((y) => y.id === id); if (x?.again?.status === 'sending') delete x.again; }, []); // tried again tomorrow
      await logActivity({ kind: 'failed', text: `Order ${u.ref}: two-week email not sent — ${err.message}` });
    }
  }
  return new Response(`${due.length} due`);
};
export const config = { schedule: '0 8 * * *' };
