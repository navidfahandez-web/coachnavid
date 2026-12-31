// "What gets better, level by level" for each shot (Navid: no shot is ever mastered at any amateur level;
// it starts at its level and keeps gaining consistency, quality, accuracy, speed/spin).
// status 'approved' = Navid said yes; 'draft' = proposed by Claude, shown in the book only with "Show drafts".
// steps: [from level, to level, what grows, how it looks]
export const LADDERS = [
  { shots: ['bandeja'], status: 'approved', steps: [
    [1, 2, 'Consistency', 'Flat bandeja, turn sideways, clean contact, ball in play.'],
    [3, 4, 'Quality', 'Slice and changes of direction start, and the ball goes deep.'],
    [5, 6, 'Accuracy', 'Choose the corner, the side glass or the feet, and keep the net.'],
    [7, 8, 'Speed', 'More pace and a lower bounce, also when moving back.'],
    [9, 10, 'Under pressure', 'Same preparation for every option, so the opponent can’t read it.'],
  ] },
  { shots: ['fh_before', 'bh_before'], status: 'approved', steps: [
    [1, 2, 'Consistency', 'Open or semi-open stance, sweet-spot contact, normal rallies. A longer preparation is fine if the timing is good.'],
    [3, 4, 'Quality', 'Shorter preparation, turns the shoulders early, controls the height and keeps the ball deep or low.'],
    [5, 6, 'Accuracy', 'Chooses middle, feet or line, and steps in when he wants to transition forward.'],
    [7, 8, 'Speed', 'Plays closer and earlier to remove time, with pace or spin when the ball allows it.'],
    [9, 10, 'Under pressure', 'Lob, chiquita and drive from the same preparation; changes the timing of contact to hide the shot.'],
  ] },
  { shots: ['fh_after', 'bh_after'], status: 'approved', steps: [
    [2, 2, 'Consistency', 'Turns sideways, lets the easy ball come off the glass and puts it back in play.'],
    [3, 4, 'Quality', 'Small adjustment steps to keep the right distance from the glass; waits for the ball and plays it slow and high when he needs time.'],
    [5, 6, 'Accuracy', 'Chooses lob or low ball, and the direction, from both corners.'],
    [7, 8, 'Speed', 'Handles faster and lower balls off the glass and starts to counter-attack the short ones.'],
    [9, 10, 'Under pressure', 'Defends the hardest balls with quality; can sometimes open the stance to hide the shot.'],
  ] },
  { shots: ['side_wall'], status: 'approved', steps: [
    [2, 2, 'Consistency', 'Learns to read the side glass on slow balls: gives himself space and puts the ball back in play.'],
    [3, 4, 'Quality', 'Turns with the ball on side-to-back exits and recovers with a high lob.'],
    [5, 6, 'Accuracy', 'Reads both double-wall exits (side–back and back–side) and chooses where to play.'],
    [7, 8, 'Speed', 'Solves fast balls into the corner, and decides early: before the glass or after it.'],
    [9, 10, 'Under pressure', 'Keeps a difficult corner ball safe with a straight, low ball; with space and balance, plays a deep lob and the pair takes the net.'],
  ] },
  { shots: ['lob'], status: 'approved', steps: [
    [2, 2, 'Consistency', 'High lob to earn time, contact in front, ball in play.'],
    [3, 4, 'Quality', 'High and deep, before and after the glass, and moves up with the partner behind a good lob.'],
    [5, 6, 'Accuracy', 'Cross, middle or down the line, over the player he chooses.'],
    [7, 8, 'Speed', 'Fast lob, and the lob down the line, to remove time from the opponent’s overhead.'],
    [9, 10, 'Under pressure', 'Hides the lob until contact, and chooses well: lob on the easy ball, straight ball on the difficult one.'],
  ] },
  { shots: ['chiquita'], status: 'approved', steps: [
    [3, 4, 'Consistency', 'One simple slow chiquita to the feet from an easy ball.'],
    [5, 6, 'Quality', 'Forehand and backhand, cross and middle, and follows it into the transition area.'],
    [7, 8, 'Accuracy and speed', 'More kinds: down the line, after the glass, faster and dipping; reads the reply and moves in.'],
    [9, 10, 'Under pressure', 'Every kind, hidden behind the same preparation as the lob.'],
  ] },
  { shots: ['serve'], status: 'approved', steps: [
    [1, 2, 'Consistency', 'Played like a normal forehand, ball in play. Going to the net after it is not mandatory.'],
    [3, 4, 'Quality', 'Deeper serve and a high first-serve percentage; starts to follow it to the net when he is ready.'],
    [5, 6, 'Accuracy', 'Chooses glass, body or T, and moves to the net in balance.'],
    [7, 8, 'Speed', 'Slice or more pace so the ball stays low off the glass, without losing the first serve.'],
    [9, 10, 'Under pressure', 'Varies place, speed and spin with a plan agreed with the partner, also on big points.'],
  ] },
  { shots: ['return'], status: 'approved', steps: [
    [1, 2, 'Consistency', 'Returns in play, before the glass when that is easier.'],
    [3, 4, 'Quality', 'Lobs the return to earn time, and uses the glass on deep serves.'],
    [5, 6, 'Accuracy', 'Chooses lob, middle or feet depending on where the server is.'],
    [7, 8, 'Speed', 'Takes some returns earlier to remove time, and moves forward behind a good one.'],
    [9, 10, 'Under pressure', 'Same quality against strong serves on big points, and changes the pattern so he is not read.'],
  ] },
  { shots: ['fh_volley', 'bh_volley'], status: 'approved', steps: [
    [1, 2, 'Consistency', 'First volleys from the back of the court; short preparation, contact in front, mostly blocks.'],
    [3, 4, 'Quality', 'Firm and deep, with control; the split step before the opponent hits.'],
    [5, 6, 'Accuracy', 'Direction: middle, feet, corner or side glass; begins to add slice so the ball stays low.'],
    [7, 8, 'Speed', 'More pace when the ball is high, controls the fast and low ones, and plays closer to remove time.'],
    [9, 10, 'Under pressure', 'Changes speed and timing to surprise, with very few errors in fast exchanges.'],
  ] },
  { shots: ['gancho'], status: 'approved', steps: [
    [3, 4, 'Consistency', 'The simple version of the rulo, for lobs over the wrong side or when there is little time: ball in play.'],
    [5, 6, 'Quality', 'Better contact height and depth, and he keeps the net after it.'],
    [7, 8, 'Accuracy and speed', 'Chooses the direction and adds spin or pace.'],
    [9, 10, 'Under pressure', 'Good quality even when he is late, and chooses well between gancho, rulo and letting it go to the glass.'],
  ] },
  { shots: ['flat_smash'], status: 'approved', steps: [
    [3, 4, 'Consistency', 'On easy, short balls: in balance, clean contact, control before power.'],
    [5, 6, 'Quality', 'Better contact point, and knows when to smash and when to play a bandeja.'],
    [7, 8, 'Accuracy and speed', 'More power, and chooses the target: middle, body or glass.'],
    [9, 10, 'Under pressure', 'Finishes when it is there, hides the direction, and never gives an easy ball off the back glass.'],
  ] },
  { shots: ['bajada'], status: 'approved', steps: [
    [5, 6, 'Consistency', 'Recognises the high ball off the glass; sideways, racket high, controlled ball to the middle or feet.'],
    [7, 8, 'Quality and speed', 'More pace or slice, chooses the direction and moves in behind it.'],
    [9, 10, 'Under pressure', 'Bajada, lob or drop from the same preparation; can sometimes open the stance to hide the shot.'],
  ] },
  { shots: ['contrapared'], status: 'approved', steps: [
    [5, 6, 'Consistency', 'Against the back glass, when the ball has passed him: lifts it high and over the net.'],
    [7, 8, 'Quality', 'Higher and deeper to earn time; the contrapared against the side glass starts at 8 B.'],
    [9, 10, 'Under pressure', 'Both glasses, on faster balls, with the direction he wants.'],
  ] },
  { shots: ['drop_volley'], status: 'approved', steps: [
    [5, 6, 'Consistency', 'Soft hand, on an easy ball, close to the net and with the opponents deep.'],
    [7, 8, 'Quality and accuracy', 'Two short bounces, towards the side fence or glass.'],
    [9, 10, 'Under pressure', 'Hidden until contact: it looks like a deep volley.'],
  ] },
  { shots: ['rulo'], status: 'approved', steps: [
    [5, 6, 'Consistency', 'Grows out of the gancho: learns the topspin and keeps the ball in play and the net.'],
    [7, 8, 'Quality and spin', 'More spin, and aims at the side glass or fence.'],
    [9, 10, 'Speed, under pressure', 'More speed, and hides whether it is a rulo, a víbora or a por 3.'],
  ] },
  { shots: ['winner_smash'], status: 'approved', steps: [
    [5, 6, 'Consistency', 'Chooses the right ball and learns to look for a fast rebound, not a high one.'],
    [7, 8, 'Speed and accuracy', 'Faster and lower off the glass, to the space or between the players.'],
    [9, 10, 'Under pressure', 'Knows when it is better than por 3 or por 4, and hides it.'],
  ] },
  { shots: ['vibora'], status: 'approved', steps: [
    [6, 6, 'Consistency', 'Learns the side spin from the bandeja, on comfortable lobs, at medium speed.'],
    [7, 8, 'Quality and accuracy', 'More spin so it stays low off the side glass; chooses corner, middle or body.'],
    [9, 10, 'Speed, under pressure', 'Faster, also moving back, and not readable between bandeja and víbora.'],
  ] },
  { shots: ['por3'], status: 'approved', steps: [
    [6, 6, 'Consistency', 'Learns the topspin and the contact point on short, high balls. Going out is not the goal yet.'],
    [7, 8, 'Quality', 'Goes out over the side more often, and chooses the right ball.'],
    [9, 10, 'Under pressure', 'From further back, with a second option if the lob is good.'],
  ] },
  { shots: ['por4'], status: 'approved', steps: [
    [6, 6, 'Consistency', 'Close to the net and in balance: learns the angle that makes the ball bounce high off the back glass.'],
    [7, 8, 'Quality', 'Brings it back over the net or out more often, on the right ball only.'],
    [9, 10, 'Under pressure', 'More power from further back, and knows when not to try it.'],
  ] },
  { shots: ['lob_volley'], status: 'approved', steps: [
    [6, 6, 'Consistency', 'On an easy volley, when both opponents are close to the net: soft hand, over them.'],
    [7, 8, 'Quality and accuracy', 'Higher or faster as needed, over the chosen player.'],
    [9, 10, 'Under pressure', 'Hidden inside a normal volley, in fast exchanges.'],
  ] },
];
