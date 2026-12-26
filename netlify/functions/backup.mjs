// GET /api/admin/backup → when the methodology was last backed up, and where in Drive
import { json, requireAdmin } from '../lib/auth.mjs';
import { readJSON } from '../lib/store.mjs';
import { STATUS } from '../lib/backup.mjs';

export default async (req) => (await requireAdmin(req)) ?? json(await readJSON(STATUS, {}));
export const config = { path: '/api/admin/backup' };
