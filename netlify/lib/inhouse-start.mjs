// Start the job that answers Navid and makes the in-house video. It may be started twice (a start can get
// lost, so the page asks again): the job itself makes sure only one run does the work.
import { SITE_URL } from './google.mjs';

export async function startInhouseRun(ref) {
  const res = await fetch(`${process.env.URL || SITE_URL}/api/inhouse-run`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': (process.env.ADMIN_PASSWORD ?? '').trim() }, body: JSON.stringify({ ref }),
  });
  if (!res.ok) throw new Error(`The video job could not be started (${res.status}).`);
}
