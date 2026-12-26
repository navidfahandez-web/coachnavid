// Background: write the methodology backup to Navid's Drive. { force?: true }
import { isAdmin } from '../lib/auth.mjs';
import { updateJSON } from '../lib/store.mjs';
import { STATUS, runBackup } from '../lib/backup.mjs';

export default async (req) => {
  if (!isAdmin(req)) return new Response('Forbidden', { status: 403 });
  const { force = false } = await req.json().catch(() => ({}));
  try { await runBackup(force); } catch (err) {
    console.error(`Backup failed: ${err.message}`);
    await updateJSON(STATUS, (x) => { x.error = err.message.slice(0, 300); x.failedAt = new Date().toISOString(); }, {});
  }
  return new Response('done');
};
export const config = { path: '/api/backup-run', background: true };
