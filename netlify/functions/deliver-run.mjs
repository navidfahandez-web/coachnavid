// Background: the "your analysis is ready" email, with the finished video as a file ({ ref }).
// Started by publish and by "Send the email again" with the admin key. The video is only in this email, never on a page.
import { isAdmin } from '../lib/auth.mjs';
import { logActivity, readJSON, updateJSON } from '../lib/store.mjs';
import { SITE_URL, downloadRange, drive } from '../lib/google.mjs';
import { owns, readPlayer } from '../lib/players.mjs';
import { reportMessage } from '../lib/deliver.mjs';
import { mailReport } from '../lib/mail.mjs';
import { showsDrill } from '../../shared/soon.js';
import { KINDS, MAX_MAIL_VIDEO, statRows } from '../../shared/report.js';

export default async (req) => {
  if (!isAdmin(req)) return new Response('Forbidden', { status: 403 });
  const { ref } = await req.json();
  const key = `reports/by-ref/${ref}`;
  // Only a waiting email is sent, and only once (Netlify may start a background job twice)
  const r = await updateJSON(key, (x) => {
    if (x.mail?.status !== 'queued') return null;
    x.mail = { ...x.mail, status: 'sending' };
    return { ...x };
  }, {});
  if (!r) return new Response('nothing to send');
  const done = (mail) => updateJSON(key, (x) => { x.mail = { ...mail, at: new Date().toISOString() }; }, {});
  try {
    const u = (await readJSON('uploads/list', [])).find((x) => x.ref === ref);
    if (!u?.email) throw new Error('this order has no email address');
    let file = null;
    if (r.mediaFileId) {
      const f = await drive(`files/${r.mediaFileId}?fields=name,size,mimeType`);
      if (!/^video\//.test(f.mimeType)) throw new Error('the chosen file is not a video');
      if (Number(f.size) > MAX_MAIL_VIDEO) throw new Error('the video is too big for an email (18 MB at most)');
      file = { name: `Coach Navid analysis ${ref}.${f.mimeType === 'video/quicktime' ? 'mov' : 'mp4'}`, type: f.mimeType, data: await downloadRange(r.mediaFileId, 0, Number(f.size) - 1) };
    }
    const player = await readPlayer(r.student.phone);
    const message = reportMessage(u, { lang: r.lang, kindName: KINDS[r.kind].name, url: `${SITE_URL}/report/${r.token}` });
    await mailReport(u, { ...message, rows: statRows(r), drills: r.items.filter((i) => i.title && showsDrill(i)).map((i) => ({ name: i.drillName, how: i.drillHow })), profile: player && owns(player, u) ? `${SITE_URL}/player/${player.token}` : '' }, file);
    await done({ status: 'sent', video: Boolean(file) });
    await logActivity({ kind: 'sent', text: `Report ${ref}: email to the student sent${file ? ' with the video' : ', without a video'}.` });
  } catch (err) {
    console.error(`Email for ${ref} failed: ${err.message}`);
    await done({ status: 'failed', error: err.message });
    await logActivity({ kind: 'failed', text: `Report ${ref}: email to the student not sent — ${err.message}` });
  }
  return new Response('done');
};

export const config = { path: '/api/deliver-run', background: true };
