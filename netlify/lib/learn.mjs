// The coaching guide: mistakes, cues and tactics collected from public coaching videos. Navid approves
// them one by one; the approved ones are read by the video analyser on every report. The videos were
// watched by a video AI we no longer use (Claude can't watch YouTube); everything collected stays.
import { SHOTS } from '../../shared/report.js';
import { LADDERS } from '../../shared/ladders.js';
import { readJSON } from './store.mjs';

export const CANDIDATES = 'learn/candidates'; // [{ id, source, time, area, shot, kind, mistake, fix, why, status }]
export const SOURCES = 'learn/sources'; // [{ videoId, title, channel, status, at, error, found }]
export const QUEUE = 'learn/queue'; // [{ videoId, title, channel }] waiting to be watched (a few every 10 minutes)
export const GOALS = 'learn/goals'; // [{ id, level, area, goal, source, status }] what a player must be able to do to complete a level
export const PROS = 'pros/clips'; // [{ id, source, player, shot, time, end, side, view, quality, phases{…} }] pro reference shots
export const PRO_PLAYERS = ['Galán', 'Tapia', 'Chingotto', 'Coello', 'Lebrón', 'Augsburger', 'Di Nenno', 'Stupa', 'Navarro', 'Yanguas', 'Garrido', 'Sanyo', 'Bela', 'Paquito', 'Ruiz', 'González', 'Josemaría', 'Sánchez', 'Triay', 'Brea', 'Ortega', 'other'];
export const NOTES = 'learn/notes'; // { [technique]: Navid's own notes for that technique }
// Merged points: near-identical tips from different videos become ONE point ("said in N videos").
// The original tips stay in CANDIDATES with c.point = the point id (members); approving a point approves its members.
export const POINTS = 'learn/points'; // [{ id, tech, fix, mistake, why, status, at }]
export const SETTINGS = 'learn/settings'; // { videosPaused } — Navid 2026-11-20: enough videos, build the method (queue kept, not watched)
export const APPROVALS = 'learn/approvals'; // { [id]: { status, text, at } } — Navid's yes/no on proposals (level-<n> descriptions, ladder-<shot> tables)
export const SHOT_LEVELS = 'learn/shot-levels'; // { [shot]: { from, note } } — Navid's scale: when a shot first appears (no shot is ever mastered; an old `mastered` field is ignored)

// The AI account has no money left (credits / billing / quota)
export const isBillingError = (msg) => /credit|billing|quota/i.test(String(msg ?? ''));

// One "technique" per card group: the shot when there is one, else the area
export const technique = (c) => (c.shot && c.shot !== 'general' ? c.shot : `area:${c.area}`); // fitness points: shot = fit:<goal>

export const NAVID_METHOD = `Coach Navid's method: there is NO "no man's land" — that zone is the TRANSITION AREA and it is taught at every level. A player may stand on the line in the transition area as long as the ball he played before allows it; being closer puts the opponent under pressure to find space and play a good ball, otherwise the player on the line punishes him with a transition shot. Never write "no man's land" and never advise simply to avoid that zone — judge whether the previous ball allowed the player to be there. STANCE: Navid teaches the open or semi-open stance from the beginning (stability, and the shot cannot be read; a closed stance shows the direction and makes the lob harder); the player steps in only to transition forward. Off the glass beginners and amateurs turn sideways (closed); advanced players may open the stance off the glass to hide the shot. Never advise a closed or neutral stance as the default before the glass. THE NET IS EARNED: at level 1 the player stays behind the line (the serve is played like a normal forehand, no need to go to the net); going to the net starts once the player wins more points than he loses there. EVERY SHOT KEEPS IMPROVING: most shots are introduced at the beginner levels, and no shot is mastered at any amateur level (D- to A); as the player improves, each shot gains consistency, quality, speed or spin, and accuracy. Never write that a shot is mastered or finished — say what improves next.`;

// What the video analyser should read for a student report (launch, stage 1): only what Navid approved.
// guide = approved merged points (strongest first: said in most videos) + approved tips not in a point,
// in the shape ai-run/video-ai already use ({ area, shot, mistake, why, fix }); guideNotes = his notes per
// technique; goals = approved level goals; method = NAVID_METHOD (stance, net earned, transition area).
export async function analyserGuide() {
  const [approvals, cands, points, guideNotes, goals] = await Promise.all([readJSON(APPROVALS, {}), readJSON(CANDIDATES, []), readJSON(POINTS, []), readJSON(NOTES, {}), readJSON(GOALS, [])]);
  const vids = new Map();
  for (const c of cands) if (c.point) { if (!vids.has(c.point)) vids.set(c.point, new Set()); vids.get(c.point).add(c.source); }
  const where = (tech) => (tech.startsWith('area:') ? { area: tech.slice(5), shot: 'general' } : { area: SHOTS.find((x) => x.id === tech)?.area ?? 'tactics', shot: tech });
  const fromPoints = points.filter((p) => p.status === 'approved' && vids.has(p.id) && !p.tech.startsWith('fit:'))
    .sort((a, b) => vids.get(b.id).size - vids.get(a.id).size)
    .map((p) => ({ ...where(p.tech), mistake: p.mistake ?? '', why: p.why ?? '', fix: p.fix ?? '', levels: p.levels ?? [] }));
  const loose = cands.filter((c) => c.status === 'approved' && !c.point && !String(c.shot ?? '').startsWith('fit:'))
    .map((c) => ({ area: c.area, shot: c.shot, mistake: c.mistake ?? '', why: c.why ?? '', fix: c.fix ?? '', levels: c.levels ?? [] }));
  // his approved "what gets better, level by level" tables: the next step to give a student at his level
  const tables = LADDERS.filter((x) => x.status === 'approved' || approvals[`ladder-${x.shots[0]}`]?.status === 'approved')
    .map((x) => `${x.shots.join('/')}: ${x.steps.map(([a, z, what, how]) => `L${a}-${z} ${what}: ${how}`).join(' ')}`).join(' | ');
  const method = `${NAVID_METHOD}${tables ? ` WHAT GETS BETTER IN EACH SHOT, LEVEL BY LEVEL (L1 = D- … L10 = A; judge the shot against the student's level, and advise the next step in the table, never one several levels above): ${tables}` : ''}`;
  return { guide: [...fromPoints, ...loose], guideNotes, goals: goals.filter((g) => g.status === 'approved'), method };
}
