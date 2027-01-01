// Background, { ref }: answers Navid's last message in the in-house chat and makes the new video.
// Every video stays as its own result, so two versions can be compared.
import { isAdmin } from '../lib/auth.mjs';
import { readJSON, updateJSON } from '../lib/store.mjs';
import { uploadSimple } from '../lib/google.mjs';
import { jpegSize } from '../lib/claude.mjs';
import { grabFrames, makeInhouseVideo } from '../lib/clips.mjs';
import { answer } from '../lib/inhouse.mjs';

export default async (req) => {
  if (!isAdmin(req)) return new Response('Forbidden', { status: 403 });
  const { ref } = await req.json();
  const key = `reports/by-ref/${ref}`;
  const set = (x) => updateJSON(key, (r) => { Object.assign(r.inhouse, x); }, {});
  try {
    const mine = await updateJSON(key, (r) => {
      if (r.inhouse.status !== 'running' || r.inhouse.stage === 'edit') return false; // another run has it, or it is done
      Object.assign(r.inhouse, { stage: 'edit', step: 'Claude is reading your message…' });
      return true;
    }, {});
    if (!mine) return new Response('done');
    const r = await readJSON(key);
    const onStep = (step) => set({ step });
    const a = await answer(r, onStep);
    let result = null;
    if (a.clips.length) {
      const [frame] = await grabFrames(r.videoFileId, [a.clips[0].start]);
      const { mp4, seconds } = await makeInhouseVideo(r.videoFileId, a, jpegSize(frame), onStep);
      const n = (r.inhouse.results.at(-1)?.n ?? 0) + 1;
      await onStep('Saving the video…');
      const fileId = await uploadSimple({ name: `${ref} – video ${n}.mp4`, mimeType: 'video/mp4', parents: [r.folderId] }, mp4, 'video/mp4');
      result = {
        n, at: new Date().toISOString(), analysedAt: r.ai?.at ?? null, model: a.model, ask: r.inhouse.ask, fileId, bytes: mp4.length, seconds, opening: a.opening, clips: a.clips,
        headline: r.headline, fixes: r.items.map((it, i) => ({ time: it.time, title: it.title, detail: it.detail, fix: it.fix, ok: (r.ai?.checks ?? []).find((c) => c.index === i)?.ok ?? null })).filter((x) => x.title),
      };
    }
    await updateJSON(key, (x) => {
      if (result) x.inhouse.results.push(result);
      x.inhouse.chat.push({ from: 'claude', at: new Date().toISOString(), text: a.reply, ...(result ? { result: result.n } : {}) });
      Object.assign(x.inhouse, { status: 'ready', step: null, error: null });
    }, {});
  } catch (err) {
    console.error(`in-house ${ref}: ${err.message}`);
    await set({ status: 'failed', step: null, error: err.message.replace(/https?:\/\/\S+/g, '<link>').replace(/Bearer\s+\S+/g, 'Bearer <token>').slice(0, 400) });
  }
  return new Response('done');
};

export const config = { path: '/api/inhouse-run', background: true };
