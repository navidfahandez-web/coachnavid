// In-house video analysis: Claude reads Navid's message, looks at the video again where needed, answers and
// plans the video (makeInhouseVideo in clips.mjs makes it).
import { ask, pictures } from './claude.mjs';
import { clipFrames, cutMoments } from './clips.mjs';
import { NAVID_METHOD } from './learn.mjs';
import { languageName } from '../../shared/languages.js';

const S = (description) => ({ type: 'STRING', description });
const SPEED = ['normal', 'slow', 'very_slow', 'normal_then_slow'];
const schema = (canLook) => ({
  type: 'OBJECT', required: ['reply', ...(canLook ? ['look'] : []), 'make_video', 'opening', 'clips'],
  properties: {
    ...(canLook ? { look: { type: 'ARRAY', description: 'Parts of the video you must see (again) before you can answer well, at most 3. Empty when you know enough.', items: { type: 'OBJECT', required: ['from', 'seconds'], properties: { from: S('m:ss of the whole video'), seconds: { type: 'INTEGER', description: '1 to 6' } } } } } : {}),
    reply: S('Your answer to Navid: English, simple words, short. Say what you made or changed, and what you could not do.'),
    make_video: { type: 'BOOLEAN', description: 'true = make a new video from the clips below; false = Navid only asked a question' },
    opening: S('Short question or hook shown over the first shot, max 8 words. Empty for none.'),
    clips: {
      type: 'ARRAY', description: 'The whole video in order, 1 to 8 clips (empty when make_video is false)',
      items: {
        type: 'OBJECT', required: ['from', 'seconds', 'speed', 'kind', 'title', 'note'],
        properties: {
          from: S('Where the clip starts in the whole video, m:ss.s. Start about 1 second before the contact.'),
          seconds: { type: 'NUMBER', description: 'Length of the original footage, 1 to 8' },
          speed: { type: 'STRING', enum: SPEED, description: 'slow = half speed, very_slow = quarter speed' },
          kind: { type: 'STRING', enum: ['mistake', 'good', 'info'] },
          title: S('Max 6 words'), note: S('One line: what to see or how to fix it, max 14 words. Empty for none.'),
        },
      },
    },
  },
});
// Claude may write tenths (0:12.5), which the report's own time reader refuses
const toSeconds = (t) => {
  const m = /^(?:(\d+):)?(\d{1,3}):(\d{1,2}(?:\.\d+)?)$/.exec(String(t ?? '').trim());
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
};
const mmss = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export async function answer(r, onStep) {
  const h = r.inhouse;
  const last = h.fresh ? null : h.results.at(-1); // a new analysis starts clean, so two versions can be compared fairly
  const text = `You work for padel coach Navid in his private window "In-house video analysis". He uploads a video of a player, writes what he wants, and gets a short video he can send to that player. The analysis below was made from pictures of the video.

${NAVID_METHOD}

What the video maker can do: clips of this video at normal or slow speed, a title and one line of text per clip, an opening question over the first shot, and the website card at the end (always added). It can't add a voice, music, drawings, arrows, another player next to this one, or blur a face. If Navid asks for that, say it plainly in "reply" and suggest making that video in the chat with Claude.
Rules for the texts in the video: written in ${languageName(r.lang)}, for the player. Simple words, no long dashes, no promised results, no timestamps, never name a professional player. Say "contact point" and "transition area". Never call a shot good because of one ball only. The legs are for balance: say "stay lower" or "squeeze the floor", never that the legs push or lift the ball, even if the analysis says so. With nothing else asked: the biggest mistake first, few clips, 20 to 40 seconds in all.
Only use moments you know from the list or from the pictures. Never invent what happens.

Player: ${r.student.firstName}. Who it is in the video: ${r.ai?.player ?? 'see the messages'}${h.seconds ? `\nLength of the video: ${mmss(h.seconds)}` : ''}

Moments found (time · kind · what happens):
${(r.ai?.moments ?? []).map((m) => `${m.time} · ${m.kind} · ${m.what_happens}${m.tip ? ` · tip: ${m.tip}` : ''}`).join('\n') || '(none)'}

Fixes in the analysis (the check looked a second time at each moment):
${(r.items ?? []).map((it, i) => (it.title ? `${i + 1}. ${it.time} ${it.title}: ${it.detail} Fix: ${it.fix}${(r.ai?.checks ?? []).find((c) => c.index === i)?.ok === false ? ' [THE CHECK SAYS THIS MOMENT DOES NOT SHOW IT: do not use this moment]' : ''}` : '')).filter(Boolean).join('\n') || '(none)'}
${last ? `\nThe last video you made: ${JSON.stringify({ opening: last.opening, clips: last.clips })}\n` : ''}
Conversation so far:
${(h.fresh ? h.chat.slice(-1) : h.chat.slice(-12)).map((m) => `${m.from === 'navid' ? 'Navid' : 'You'}: ${m.text}`).join('\n')}

Now do this: ${h.ask || 'Make the best short video from the analysis.'}${last ? '\nIt is about the last video: change only what Navid asks and keep the rest.' : ''}`;
  const question = (extra, canLook) => ask({ contents: [{ role: 'user', parts: [{ text }, ...extra] }], generationConfig: { responseSchema: schema(canLook) } }, { effort: 'high', timeoutMs: 240000 });

  let { json, model } = await question([], true);
  const looks = (json.look ?? []).map((x) => ({ start: toSeconds(x.from), length: Math.min(6, Math.max(1, x.seconds || 3)) })).filter((x) => x.start !== null).slice(0, 3);
  if (looks.length) {
    await onStep('Claude is looking at the video again…');
    const extra = [{ text: 'You asked to see these parts. Each picture has its time in the whole video in front.' }];
    for (const [k, clip] of (await cutMoments(r.videoFileId, looks)).entries()) extra.push(...pictures(await clipFrames(clip, { fps: 5, size: 960 }), 5, looks[k].start));
    ({ json, model } = await question(extra, false));
  }
  const end = h.seconds ?? Infinity;
  const clips = (json.clips ?? []).map((c) => ({ ...c, start: toSeconds(c.from), seconds: Math.min(8, Math.max(1, Number(c.seconds) || 3)) }))
    .filter((c) => c.start !== null && c.start < end - 0.5).slice(0, 8)
    .map(({ from, ...c }) => ({ ...c, title: String(c.title).slice(0, 70), note: String(c.note ?? '').slice(0, 140) }));
  if (json.make_video && !clips.length) throw new Error('Claude found no usable moment for a video. Say which moment you want, for example “the shot at 0:12”.');
  return { reply: json.reply, model, opening: String(json.opening ?? '').slice(0, 80), clips: json.make_video ? clips : [] };
}
