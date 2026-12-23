// Proposals waiting for Navid's yes on /admin/launch, written from his approved shot tables (ladders.js)
// and principles (method.js). Nothing here is used by the AI or shown as approved until he taps ✓:
// goals → learn/goals (id method-<level>-<n>), notes → learn/notes, descriptions → learn/approvals.
export const LEVEL_DESCS = {
  2: 'Plays normal rallies and starts to use the glass: lets the easy ball come off the back glass and off the side glass, and learns the high lob to earn time. The flat bandeja and the volleys get more consistent; the serve is still played like a normal forehand.',
  3: 'Plays regular matches. The chiquita, the gancho, the flat smash on easy balls and the slice bandeja start. The lob gets deeper, before and after the glass, and the pair moves up behind a good one. Starts to follow the serve to the net when ready.',
  4: 'The same shots as D+ with more quality: deeper lobs and bandejas, firm volleys with a split step, better distance from the glass. Knows why to earn time, and wins more points at the net than before.',
  5: 'Starts to choose where to play: middle, feet, corner or line. The bajada, the contrapared off the back glass, the rulo, the winter smash and the drop volley start. Reads both double-wall exits and follows the chiquita into the transition area.',
  6: 'Accuracy becomes reliable in most shots. The víbora, por 3, por 4 and the lob-volley start on comfortable balls. Knows when to smash and when to play a bandeja, and uses the transition area when the previous ball allows it.',
  7: 'Adds speed without losing consistency: fast lobs, faster volleys and bandejas, more kinds of chiquita. Plays closer and earlier to remove time, and starts to counter-attack the short balls off the glass.',
  8: 'Same speed with fewer errors and better decisions: víbora, por 3 and por 4 on the right ball, bajadas with direction. The contrapared against the side glass starts. The pair plays with a plan.',
  9: 'Plays well under pressure: hides the direction, uses the same preparation for several shots and changes the timing of contact. Defends hard balls with quality and still finds a way to take the net.',
  10: 'Top amateur. Every shot keeps improving: more consistency, quality, speed and accuracy, against the best opponents and on the big points. Is unexpected, chooses well and makes very few errors.',
};

// [area, goal]
export const LEVEL_GOALS = {
  3: [
    ['ground', 'Lobs high and deep, before and after the glass: 6 out of 10 land in the last 3 metres.'],
    ['ground', 'Uses small adjustment steps to keep the right distance from the glass, and plays slow and high when more time is needed.'],
    ['ground', 'Plays a simple slow chiquita to the feet from an easy ball.'],
    ['ground', 'Lobs the return to earn time, and uses the glass on deep serves.'],
    ['volley', 'Volleys firm and deep with a short preparation, and does a split step before the opponent hits.'],
    ['overhead', 'Starts the slice bandeja and changes of direction, and keeps the ball deep.'],
    ['overhead', 'Uses the gancho when there is little time, and the flat smash only on easy, short balls: control before power.'],
    ['transition', 'Moves up together with the partner behind a good lob, and does not stop because of the line: it is the transition area.'],
  ],
  4: [
    ['ground', 'Plays 7 out of 10 lobs deep enough to push the opponents away from the net.'],
    ['ground', 'Turns with the ball on side-to-back exits and recovers with a high lob.'],
    ['ground', 'Serves deep with a high first-serve percentage, and follows it to the net when ready.'],
    ['volley', 'Keeps volleys deep in rallies of 6 or more balls without rushing to win the point.'],
    ['overhead', 'Plays 7 out of 10 bandejas deep and stays at the net after them.'],
    ['transition', 'Knows which ball allows moving forward and which one does not, and explains why after the point.'],
    ['tactics', 'Earns time with a high lob or a slow ball when out of position, instead of hitting hard.'],
    ['position', 'Moves side to side and forward and back together with the partner, without leaving the middle open.'],
  ],
  5: [
    ['ground', 'Chooses lob or low ball, and the direction, after the glass from both corners.'],
    ['ground', 'Reads both double-wall exits (side–back and back–side) and puts the ball where the pair has time.'],
    ['ground', 'Recognises the high ball off the glass and plays a controlled bajada to the middle or the feet.'],
    ['ground', 'Saves a ball that has passed by with a high contrapared off the back glass.'],
    ['volley', 'Directs volleys to the middle, feet, corner or side glass, and begins to add slice so the ball stays low.'],
    ['overhead', 'Chooses the corner, the side glass or the feet with the bandeja, and keeps the net.'],
    ['transition', 'Follows the chiquita into the transition area and is ready for the next ball.'],
    ['tactics', 'Chooses between lob and chiquita by looking at where the opponents are.'],
  ],
  6: [
    ['ground', 'Lobs over the chosen player: cross, middle or down the line, 7 out of 10.'],
    ['ground', 'Steps in before the glass when the aim is to transition forward; if not, waits in an open stance.'],
    ['ground', 'Chooses glass, body or T with the serve, and arrives at the net in balance.'],
    ['volley', 'Places 7 out of 10 comfortable volleys on the chosen target, and starts the lob-volley when both opponents are close to the net.'],
    ['overhead', 'Starts the víbora on comfortable lobs, at medium speed, with side spin.'],
    ['overhead', 'Decides well between bandeja, víbora, gancho, rulo and smash; tries por 3 and por 4 only on short, high balls.'],
    ['transition', 'Holds the transition area when the previous ball allows it, and punishes the easy ball from there.'],
    ['tactics', 'Builds the point through the middle and the feet with patience, until the easy ball comes.'],
  ],
  7: [
    ['ground', 'Uses the fast lob and the lob down the line to remove time from the opponent’s overhead.'],
    ['ground', 'Counter-attacks the short ball off the glass, and controls faster and lower balls.'],
    ['ground', 'Has several kinds of chiquita: down the line, after the glass and faster, and moves in behind them.'],
    ['volley', 'Adds pace on high volleys, controls the fast and low ones, and plays closer to remove time.'],
    ['overhead', 'Plays bandeja and víbora with more pace and a lower bounce, also when moving back.'],
    ['overhead', 'Aims the rulo at the side glass or fence, and plays the winter smash faster and lower off the glass.'],
    ['tactics', 'Knows in each rally if it is a moment to earn time or to remove time.'],
    ['partner', 'Agrees a simple plan with the partner before the match, and changes it if it does not work.'],
  ],
  8: [
    ['ground', 'Plays the bajada with pace or slice, chooses the direction and moves in behind it.'],
    ['ground', 'Decides early in the corner, before or after the glass, and starts the contrapared against the side glass.'],
    ['ground', 'Takes some returns earlier to remove time, and moves forward behind a good one.'],
    ['volley', 'Places the drop volley with two short bounces when the opponents are deep.'],
    ['overhead', 'Finishes with por 3 or por 4 on the right ball, and plays another overhead when it is not there.'],
    ['overhead', 'Keeps the víbora low off the side glass, to the corner, middle or body.'],
    ['transition', 'Recovers the net after a forced transition in most long rallies.'],
    ['tactics', 'Makes few unforced errors at high speed: speeds up only on the right ball.'],
  ],
  9: [
    ['ground', 'Plays lob, chiquita and drive from the same preparation, so the opponent cannot read them.'],
    ['ground', 'Turns difficult corner balls into a good lob or a low ball that lets the pair take the net.'],
    ['ground', 'Hides bajada, lob or drop off the glass, sometimes by opening the stance.'],
    ['volley', 'Changes the speed and timing of the volley to surprise, with very few errors in fast exchanges.'],
    ['overhead', 'Uses the same preparation for bandeja and víbora, and hides the direction.'],
    ['tactics', 'Changes the timing of contact so the opponent does not know when to split step.'],
    ['partner', 'Agrees serve and return patterns with the partner, and uses them on big points.'],
    ['physical', 'Keeps the same footwork and quality in the third set.'],
  ],
  10: [
    ['ground', 'Defends the hardest smashes and bajadas with quality, and starts the way back to the net.'],
    ['ground', 'Uses every kind of lob and chiquita at the right moment, hidden until contact.'],
    ['volley', 'Keeps depth, speed and accuracy in fast exchanges against top pairs.'],
    ['overhead', 'Has a good answer to every lob, also from further back, and knows when not to finish.'],
    ['transition', 'Punishes from the transition area and does not give the net away for free.'],
    ['tactics', 'Reads the opponents during the match and changes the plan with the partner.'],
    ['tactics', 'Plays the big points with the same decisions as the rest of the match.'],
    ['physical', 'Keeps speed and quality through long matches and tournament days.'],
  ],
};

// proposed notes for the 6 key shots (id = KEY_SHOTS in launch.js); the analyser reads up to 600 characters
export const SHOT_NOTES = {
  bandeja: 'First the decision: the bandeja is to keep the net, not to win the point. Then the technique: turn sideways, clean contact, ball in play. Beginners play it flat; from D+ add slice and changes of direction, and send it deep. Then choose the corner, the side glass or the feet, and add speed later. It never stops improving. If the lob is too good, let it go and play after the glass.',
  vibora: 'Starts at C+, once the bandeja is consistent: it grows out of the same preparation. First on comfortable lobs, at medium speed, learning the side spin. Then more spin, so the ball stays low off the side glass, and choose corner, middle or body. Speed comes last. If the player is late or out of balance, a bandeja, a gancho or letting it go to the glass is the better decision.',
  volley: 'Short preparation, contact in front with the sweet spot, split step before the opponent hits. Beginners block, first from the back of the court; the net is earned when the player wins more points there than he loses. Then depth, then direction (middle, feet, corner, side glass) with some slice to keep it low. Speed only on high balls. Playing closer removes time.',
  lob: 'The lob is about time. A high lob earns time to recover the position or reach the net; a fast lob, or one down the line, removes time from the opponent’s overhead. An open or semi-open stance helps to lift the ball and hides it; a closed stance makes the lob much harder. After a good lob, the pair moves forward together.',
  exit: 'Off the glass, turn sideways early and use small adjustment steps to keep the right distance. Let the ball come: slow and high when time is needed. Then choose lob or low ball, and the direction. Counter-attack only the short balls. Beginners and amateurs stay sideways; advanced players can sometimes open the stance to hide the shot.',
  serve: 'At the beginning it is played like a normal forehand: ball in play, and going to the net after it is not mandatory. From D+, serve deeper with many first serves in, and follow it when ready. Then choose glass, body or T and arrive at the net in balance. Slice or more pace later, so the ball stays low off the glass, without losing the first serve.',
};
