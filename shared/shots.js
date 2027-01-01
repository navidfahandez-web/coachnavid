// The shots a player can send for Shot Improvement: cards on the player profile, and "Which shot?" on the order form.
import { AREAS, SHOTS } from './report.js';

// 'lob' (general) is left out: lob before and lob after the glass are both there
export const SHOT_GROUPS = AREAS.filter((a) => ['ground', 'volley', 'overhead'].includes(a.id)).map((a) => ({ ...a, shots: a.shots.filter((s) => s.id !== 'lob') }));
export const isShot = (id) => SHOT_GROUPS.some((a) => a.shots.some((s) => s.id === id));
export const shotFull = (id, lang = 'en') => { const s = SHOTS.find((x) => x.id === id); return s ? s[lang] ?? s.en : ''; };
// "Hook (gancho)" → ["Hook", "gancho"]: a short title for a card, and the rest in small
export function shotName(id, lang) {
  const [, title, rest = ''] = /^([^(:,]+)[(:,]?\s*(.*?)\)?$/.exec(shotFull(id, lang)) ?? [null, id];
  return [title.trim(), rest.trim()];
}
