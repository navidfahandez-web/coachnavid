// Every night at 01:00 UTC: start the methodology backup (skipped inside when nothing changed).
import { SITE_URL } from '../lib/google.mjs';

export default async () => {
  const res = await fetch(`${process.env.URL || SITE_URL}/api/backup-run`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() }, body: '{}',
  });
  return new Response(`backup started: ${res.status}`);
};
export const config = { schedule: '0 1 * * *' };
