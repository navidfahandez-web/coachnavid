// Coach Navid's methodology — the principles in his own words (from his messages, 2026-11-19).
// The "book" page shows these chapters with the approved tips, goals and exercises under each one.
export const PRINCIPLES = [
  {
    id: 'decision', title: 'Decision first, then technique', icon: '🧠',
    text: 'Every correction starts from the tactical or decision mistake — what the player chose to do and why it was the wrong choice — and only then goes to the technique: why the mistake happened and how to avoid it.',
  },
  {
    id: 'transitions', title: 'Padel is about transitions', icon: '🔄', tag: ['transition', ['forced', 'wanted']],
    text: 'Forced transitions: the opponent makes us change zone — we are at the net, he plays a lob and we answer with a bandeja, or we let it pass and play after the glass. Wanted transitions: we choose to change zone — we play the lob or the chiquita to take the net.',
  },
  {
    id: 'net_earned', title: 'The net is earned, not mandatory', icon: '🥅',
    text: 'After the first test of the player’s skill and understanding, the coach checks whether the player is ready to go to the net and be efficient there — more points won than lost at the net. In level 1 the player is often not ready yet: he stays behind the line and, after a good shot, moves up a little towards the baseline in case the opponent plays a short ball. Going to the net is not mandatory at this level, not even after the serve — at level 1 the serve is played like a normal forehand.',
  },
  {
    id: 'transition_area', title: 'There is no “no man’s land” — it is the transition area', icon: '📍',
    text: 'The transition area is taught at every level. A player can stand on the line as long as the ball he played before allows it. From there he is closer to the opponent and puts him under pressure to find more space and play a good ball — otherwise the player on the line punishes him with a transition shot.',
  },
  {
    id: 'time', title: 'Padel is about time', icon: '⏱', tag: ['time_tag', ['earn', 'remove']],
    text: 'Earn time: to defend, to position yourself or your partner better — a high lob to have time to reach the net, a slow ball when you are far from your position so you can cover. Remove time: give the opponent less time to be ready — a fast lob so he can’t prepare the smash or a comfortable bandeja, the lob down the line because the distance is shorter, moving in and playing closer so there is less time between shots.',
  },
  {
    id: 'timing', title: 'Timing is everything', icon: '🎯', tag: ['fundamental', ['timing', 'deception']],
    text: 'The right moment to squeeze the fingers slightly at contact makes your life easier — the real-life exercise is the high five: a high five with sound has timing. Timing also has a second chapter: change the timing of contact, not only to change direction but to hide the shot and be unexpected. If the opponent doesn’t know when you hit, he doesn’t know when to split step — the more unexpected you are, the less you need amazing shots to be effective.',
  },
  {
    id: 'growth', title: 'Every shot grows at every level', icon: '📈',
    text: 'No shot is mastered at any amateur level — every shot keeps improving, from D- to A. Each shot is introduced at its level and then improves with every level you go up: what each level adds is more quality, more spin or more speed, and more accuracy. The gancho is the simplified version of the rulo — also the one to use when there is little time to play the shot.',
  },
  {
    id: 'stance', title: 'Open or semi-open stance from the beginning', icon: '🦶',
    text: 'From the first lesson we teach the open or semi-open stance. We avoid teaching the closed stance, except for a ball that comes off the glass or a short ball. The player can wait in an open stance as long as he does not want to step into the shot to move forward: the open stance gives more stability and makes the shot unreadable for the opponent, while a closed stance shows where the ball is going and makes the lob much harder. Off the glass, beginners and amateurs turn sideways (closed); at advanced levels the player can sometimes open the stance off the glass to hide the shot. The stance also depends on the player’s dominant eye — check it in the first lessons.',
    test: {
      title: 'First-lesson check: the dominant eye (Miles test)',
      steps: [
        'Arms straight out in front, hands together, making a small triangle between the thumbs and fingers.',
        'With both eyes open, look through the triangle at something far away — a ball on the far side of the court, or the logo on the glass.',
        'Close the left eye. If the object stays in the triangle, the right eye is dominant.',
        'Open it and close the right eye. If the object stays in the triangle now, the left eye is dominant.',
        'Do it twice. If the result is not clear, the player has no strong dominant eye.',
      ],
      note: 'Write it down with the hitting hand. When the dominant eye is on the other side from the hitting hand, the player often feels more comfortable with a more open stance on the forehand, because he can keep both eyes on the ball — use it as a guide, not a rule (tennis research is mixed and there are no padel studies yet).',
    },
  },
  {
    id: 'contact', title: 'Contact point: the sweet spot', icon: '⚪', tag: ['fundamental', ['contact']],
    text: 'Contacting the ball with the sweet spot is mandatory at every level.',
  },
];

export const FITNESS_PROGRAM = 'A separate fitness program: gym, home with little equipment and on court — 3 × 45 minutes a week.';
