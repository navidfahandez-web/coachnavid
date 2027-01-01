// Every AI question on the site goes to Claude through ask().
// Key: Netlify's AI Gateway fills in ANTHROPIC_API_KEY + base URL by itself (paid with Netlify credits);
// your own ANTHROPIC_API_KEY in Netlify is used instead when it is set.
// Claude sees pictures and text. It can't watch video or YouTube and can't hear sound: a student's
// video is turned into pictures first (clipFrames in clips.mjs + pictures() below).
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-opus-5-6';
const env = (k) => (process.env[k] ?? '').trim();
export const canAnalyze = () => Boolean(env('ANTHROPIC_API_KEY'));
export const NO_KEY = 'Claude is not connected: ANTHROPIC_API_KEY is missing in Netlify.';
export const NO_YOUTUBE = 'Claude can’t watch YouTube videos, so new videos can’t be added here. Everything already saved stays.';
const PAY = 'Claude can’t answer: the AI credit is used up. Top it up in Netlify (or in the Claude Console if you use your own key), then try again.';

// Our schemas are written with capital type names; Claude wants plain JSON Schema with closed objects.
export function jsonSchema(s) {
  const out = { type: s.type.toLowerCase() };
  if (s.description) out.description = s.description;
  if (s.enum) out.enum = [...new Set(s.enum)];
  if (s.items) out.items = jsonSchema(s.items);
  if (s.properties) {
    out.properties = Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, jsonSchema(v)]));
    out.required = s.required ?? [];
    out.additionalProperties = false;
  }
  return out;
}

const block = (p) => {
  if (p.text !== undefined) return { type: 'text', text: p.text };
  if (p.inlineData?.mimeType === 'image/jpeg') return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: p.inlineData.data } };
  throw new Error(p.fileData ? NO_YOUTUBE : 'Claude can only look at pictures and text.');
};

export const picture = (jpg) => ({ inlineData: { mimeType: 'image/jpeg', data: jpg.toString('base64') } });
// Pictures of a clip, each with its time in front. fps = pictures per second.
// from = where the clip starts in the whole video.
export const pictures = (frames, fps, from = 0) => frames.flatMap((f, i) => {
  const t = from + i / fps;
  const m = Math.floor(t / 60);
  return [{ text: `${m}:${(t - m * 60).toFixed(1).padStart(4, '0')}` }, picture(f)];
});

// Width and height of a JPEG (Claude gives positions in pixels of the picture)
export function jpegSize(buf) {
  for (let i = 2; i + 9 < buf.length;) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const m = buf[i + 1];
    if (m === 0xff) { i += 1; continue; }
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { height: buf[i + 5] * 256 + buf[i + 6], width: buf[i + 7] * 256 + buf[i + 8] };
    i += 2 + buf[i + 2] * 256 + buf[i + 3];
  }
  throw new Error('Not a JPEG picture');
}

// body: { contents: [{ parts }], generationConfig: { responseSchema } } → { json, model }
export async function ask(body, { effort = 'medium', timeoutMs = 240000, maxTokens = 32000 } = {}) {
  const content = body.contents[0].parts.map(block);
  const own = body.generationConfig.responseSchema;
  const list = own.type === 'ARRAY'; // the answer itself must be an object
  const schema = jsonSchema(list ? { type: 'OBJECT', required: ['list'], properties: { list: own } } : own);
  const baseURL = env('ANTHROPIC_BASE_URL');
  const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), maxRetries: 4, ...(baseURL ? { baseURL } : {}) });
  const params = {
    model: MODEL, max_tokens: maxTokens, thinking: { type: 'adaptive' },
    output_config: { effort, format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content }],
  };
  // The gateway doesn't pass beta headers on, so the refusal fallback only works with our own key
  const viaGateway = Boolean(baseURL) && !baseURL.includes('api.anthropic.com');
  const signal = AbortSignal.timeout(timeoutMs);
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await (viaGateway
        ? client.messages.stream(params, { signal })
        : client.beta.messages.stream({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal })).finalMessage();
    } catch (err) {
      if (signal.aborted) throw new Error(`Claude took longer than ${Math.round(timeoutMs / 1000)} s.`);
      if (err.status === 402 || /credit balance|out of credits|credits? (limit|exhausted)/i.test(err.message)) throw Object.assign(new Error(PAY), { status: 402 });
      throw Object.assign(new Error(`Claude: ${err.message}`), { status: err.status });
    }
    if (res.stop_reason === 'end_turn') {
      const json = JSON.parse(res.content.filter((b) => b.type === 'text').at(-1)?.text ?? 'null');
      if (json) return { json: list ? json.list : json, model: res.model };
    }
    if (res.stop_reason === 'refusal') throw new Error('Claude declined to answer this one.');
    if (res.stop_reason === 'max_tokens') throw new Error('Claude’s answer was too long and got cut off.');
    if (attempt >= 2) throw new Error(`Claude gave no usable answer (${res.stop_reason}).`);
  }
}
