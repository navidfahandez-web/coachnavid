// /admin/situations: Match Situations recorder. Navid plays a point, stops it at the tactical mistake, draws
// and talks. The picture (canvas) and his microphone are recorded live into one video, all on this device.
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAMES = ['You', 'Your partner', 'Opponent left', 'Opponent right'];
const MAX = 1920; // longest side of the finished video
const RED = '#ff2347';

const canvas = $('[data-canvas]');
const c = canvas.getContext('2d', { alpha: false });
const video = Object.assign(document.createElement('video'), { playsInline: true, preload: 'auto' });
const points = []; // { file, url, result: File | null, saved }
let now = -1; // which point is open
let drawings = []; // on the stopped picture, 0–1 positions
let tool = 'circle';
let colour = RED;
let card = null; // 'title' | 'end': drawn over the picture
let rec = null;
let busy = false;
let audio = null;
let meter = null;

const fail = (text) => { const e = $('[data-error]'); e.textContent = text ?? ''; e.hidden = !text; if (text) e.scrollIntoView({ block: 'center' }); };
const hint = (text) => { $('[data-hint]').textContent = text; };
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const names = () => [...document.querySelectorAll('[data-names] input')].map((i, n) => i.value.trim() || NAMES[n]);

// ---------- the picture ----------
function label(text, x, y, size, back, ink = '#fff') {
  c.font = `800 ${size}px "Plus Jakarta Sans", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * 1.2;
  const h = size * 1.8;
  const px = Math.min(canvas.width - w / 2 - 6, Math.max(w / 2 + 6, x));
  const py = Math.min(canvas.height - h / 2 - 6, Math.max(h / 2 + 6, y));
  c.fillStyle = back;
  c.beginPath();
  c.roundRect(px - w / 2, py - h / 2, w, h, h / 2);
  c.fill();
  c.fillStyle = ink;
  c.fillText(text, px, py + size * .05);
}

function drawMark(d) {
  const W = canvas.width, H = canvas.height, u = Math.min(W, H) / 100;
  const x = d.x * W, y = d.y * H, x2 = d.x2 * W, y2 = d.y2 * H;
  c.strokeStyle = d.colour;
  c.fillStyle = d.colour;
  c.lineWidth = u * .9;
  c.lineCap = 'round';
  c.shadowColor = 'rgba(0,0,0,.6)';
  c.shadowBlur = u;
  if (d.kind === 'name') label(d.text, x, y, u * 3, d.colour, d.colour === RED ? '#fff' : '#111');
  else if (d.kind === 'circle') {
    const r = Math.max(Math.hypot(x2 - x, y2 - y), u * 5); // a tap makes a normal circle, a drag a bigger one
    c.beginPath();
    c.ellipse(x, y, r, r, 0, 0, 7);
    c.stroke();
  } else if (Math.hypot(x2 - x, y2 - y) > u * 2) {
    const a = Math.atan2(y2 - y, x2 - x), s = u * 4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2 - Math.cos(a) * s * .8, y2 - Math.sin(a) * s * .8);
    c.stroke();
    c.beginPath();
    c.moveTo(x2, y2);
    c.lineTo(x2 - Math.cos(a - .5) * s, y2 - Math.sin(a - .5) * s);
    c.lineTo(x2 - Math.cos(a + .5) * s, y2 - Math.sin(a + .5) * s);
    c.fill();
  }
  c.shadowBlur = 0;
}

function paint() {
  const W = canvas.width, H = canvas.height, u = Math.min(W, H) / 100;
  if (card === 'end') {
    const g = c.createRadialGradient(W * .85, 0, 0, W * .85, 0, W * .8);
    g.addColorStop(0, '#5a2009');
    g.addColorStop(1, '#0d0d10');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${u * 8}px "Plus Jakarta Sans", sans-serif`;
    c.fillText('Match Situations', W / 2, H * .4);
    label('coachnavid.com', W / 2, H * .58, u * 4.5, '#ff5b1f');
  } else {
    if (video.readyState >= 2) c.drawImage(video, 0, 0, W, H);
    drawings.forEach(drawMark);
    if (card === 'title') label(`Match Situations · Point ${now + 1}`, W / 2, H * .12, u * 4.5, '#ff5b1f');
  }
  if (meter) {
    const data = new Uint8Array(meter.fftSize);
    meter.getByteTimeDomainData(data);
    $('[data-meter]').style.width = `${Math.min(100, Math.max(...data.map((v) => Math.abs(v - 128))) * 1.6)}%`;
  }
  if (rec?.started) {
    const s = (performance.now() - rec.started) / 1000;
    $('[data-live]').textContent = `● REC ${clock(s)}`;
  }
  requestAnimationFrame(paint);
}

// ---------- drawing on the stopped picture ----------
const at = (e) => {
  // the canvas can have empty bars when the picture is taller than the screen allows
  const b = canvas.getBoundingClientRect(), k = Math.min(b.width / canvas.width, b.height / canvas.height);
  const w = canvas.width * k, h = canvas.height * k;
  const in01 = (n) => Math.min(1, Math.max(0, n));
  return { x: in01((e.clientX - b.left - (b.width - w) / 2) / w), y: in01((e.clientY - b.top - (b.height - h) / 2) / h) };
};
let drawing = null;
canvas.addEventListener('pointerdown', (e) => {
  if (now < 0 || busy || card === 'end') return;
  if (!video.paused) { video.pause(); return; } // the first touch stops the video
  canvas.setPointerCapture(e.pointerId);
  const p = at(e);
  const named = tool.startsWith('name');
  drawing = { kind: named ? 'name' : tool, text: named ? names()[Number(tool.slice(4))] : '', colour, ...p, x2: p.x, y2: p.y };
  drawings.push(drawing);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drawing) return;
  const p = at(e);
  Object.assign(drawing, drawing.kind === 'name' ? p : { x2: p.x, y2: p.y });
});
for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { drawing = null; });

function showTools() {
  $('[data-tools]').replaceChildren(...[['circle', '◯ Circle'], ['arrow', '➜ Arrow'], ...names().map((n, i) => [`name${i}`, n])].map(([id, text]) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
    b.setAttribute('aria-pressed', String(tool === id));
    b.onclick = () => { tool = id; showTools(); };
    return b;
  }));
}
document.querySelectorAll('[data-colour]').forEach((b) => b.addEventListener('click', () => {
  colour = b.dataset.colour;
  document.querySelectorAll('[data-colour]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
}));
$('[data-undo]').onclick = () => drawings.pop();
$('[data-clear]').onclick = () => { drawings = []; };

// ---------- playing ----------
const togglePlay = () => (video.paused ? video.play().catch((err) => fail(err.message)) : video.pause());
$('[data-play]').onclick = togglePlay;
$('[data-back]').onclick = () => { drawings = []; video.currentTime = Math.max(0, video.currentTime - 3); };
$('[data-slow]').onclick = (e) => {
  video.playbackRate = video.playbackRate === 1 ? .5 : 1;
  e.currentTarget.setAttribute('aria-pressed', String(video.playbackRate !== 1));
};
video.addEventListener('play', () => { drawings = []; $('[data-play]').textContent = '❚❚ Stop here'; });
video.addEventListener('pause', () => { $('[data-play]').textContent = '▶ Play'; });
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || now < 0 || busy || e.target.closest('input, button, a, video')) return;
  e.preventDefault();
  togglePlay();
});

// ---------- the points ----------
function showPoints() {
  $('[data-points]').replaceChildren(...points.map((p, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: `${p.result ? '✓ ' : ''}Point ${i + 1}`, disabled: busy || Boolean(rec) });
    b.setAttribute('aria-pressed', String(i === now));
    b.onclick = () => open(i);
    return b;
  }));
}

async function open(i) {
  fail();
  now = i;
  drawings = [];
  video.pause();
  video.src = points[i].url;
  showPoints();
  showResult();
  try {
    await new Promise((ok, no) => {
      video.onloadeddata = ok;
      video.onerror = () => no(new Error('This video cannot be opened on this device. Try it on your iPhone, or save it as MP4.'));
      video.load();
    });
  } catch (err) { if (now === i) fail(err.message); return; }
  if (now !== i) return;
  const k = Math.min(1, MAX / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.round((video.videoWidth * k) / 2) * 2;
  canvas.height = Math.round((video.videoHeight * k) / 2) * 2;
  const long = video.duration > 61 ? ` This point is ${clock(video.duration)}: longer than 1 minute.` : '';
  hint(`Watch it first. Then press Record, stop at the mistake, draw and talk.${long}`);
}

$('[data-files]').addEventListener('change', (e) => {
  for (const file of e.target.files) points.push({ file, url: URL.createObjectURL(file), result: null, saved: false });
  e.target.value = '';
  if (!points.length) return;
  $('[data-work]').hidden = false;
  showTools();
  if (now < 0) open(0); else showPoints();
});

// ---------- recording ----------
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

async function sound() {
  if (audio?.mic.getAudioTracks()[0].readyState === 'live') { await audio.ctx.resume(); return audio; }
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
  let ctx = audio?.ctx;
  if (!ctx) {
    ctx = new (window.AudioContext ?? window.webkitAudioContext)();
    const out = ctx.createMediaStreamDestination();
    const game = ctx.createGain();
    // The game sound goes only into the recording, not to the speaker: else the microphone hears it again
    ctx.createMediaElementSource(video).connect(game).connect(out);
    const voice = ctx.createDynamicsCompressor();
    Object.assign(voice.threshold, { value: -20 });
    Object.assign(voice.ratio, { value: 3 });
    const level = ctx.createGain(); // the compressor makes the voice louder: leave room so it never cracks
    level.gain.value = .6;
    voice.connect(level).connect(out);
    meter = ctx.createAnalyser();
    audio = { ctx, out, game, voice };
  }
  await ctx.resume();
  const input = ctx.createMediaStreamSource(mic);
  input.connect(audio.voice);
  input.connect(meter);
  return Object.assign(audio, { mic, input }); // input is kept: a source nobody holds can go silent
}

function controls() {
  $('[data-rec]').hidden = Boolean(rec) || busy;
  $('[data-finish]').hidden = !rec?.started;
  $('[data-live]').hidden = !rec?.started;
  $('[data-setup]').hidden = Boolean(rec) || busy;
  for (const b of ['[data-play]', '[data-back]']) $(b).disabled = busy;
  showPoints();
}

$('[data-rec]').onclick = async () => {
  if (busy || rec) return;
  if (points[now].result && !points[now].saved && !confirm('Record this point again? The video you made is not saved yet and will be replaced.')) return;
  fail();
  const type = window.MediaRecorder && TYPES.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) { fail('This browser cannot record. Use Chrome on your laptop or Safari on your iPhone.'); return; }
  busy = true;
  controls();
  hint('Starting the microphone…');
  try {
    const a = await sound().catch((err) => { throw new Error(err.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for coachnavid.com in your browser, then press Record again.' : `The microphone did not start: ${err.message}`); });
    a.game.gain.value = $('[data-sound]').checked ? .25 : 0;
    await document.fonts.load('800 40px "Plus Jakarta Sans"').catch(() => {});
    video.pause();
    video.playbackRate = 1;
    $('[data-slow]').setAttribute('aria-pressed', 'false');
    drawings = [];
    video.currentTime = 0;
    for (const n of [3, 2, 1]) { Object.assign($('[data-count]'), { textContent: n, hidden: false }); await wait(700); }
    $('[data-count]').hidden = true;
    card = 'title';
    const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...a.out.stream.getAudioTracks()]);
    const chunks = [];
    const media = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6, audioBitsPerSecond: 160e3 });
    media.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    media.onerror = () => fail('The recording stopped because of a problem. Please record this point again.');
    const done = new Promise((r) => { media.onstop = r; });
    const screen = await navigator.wakeLock?.request('screen').catch(() => null); // the phone must not go to sleep
    media.start(1000);
    rec = { media, chunks, done, type, screen, stream, started: performance.now(), left: false };
    busy = false;
    controls();
    hint('Talk now. Touch the picture to stop the video, touch again to draw. Play clears the drawing.');
    await wait(2000);
    card = null;
    if (rec && video.paused && video.currentTime < .1 && !drawings.length) video.play().catch(() => {});
  } catch (err) {
    fail(err.message);
    card = null;
    rec = null;
    busy = false;
    $('[data-count]').hidden = true;
    controls();
  }
};

$('[data-finish]').onclick = async () => {
  if (!rec || busy) return;
  const r = rec;
  busy = true;
  controls();
  $('[data-finish]').hidden = true;
  video.pause();
  card = 'end';
  hint('Making the video…');
  await wait(2500);
  if (r.media.state !== 'inactive') { r.media.stop(); }
  await r.done;
  r.stream.getVideoTracks().forEach((t) => t.stop());
  audio.mic.getTracks().forEach((t) => t.stop()); // microphone off until the next recording
  r.screen?.release().catch(() => {});
  card = null;
  drawings = [];
  const mp4 = r.type.startsWith('video/mp4');
  points[now].result = new File(r.chunks, `Match Situations - Point ${now + 1}.${mp4 ? 'mp4' : 'webm'}`, { type: r.type.split(';')[0] });
  Object.assign(points[now], { saved: false, left: r.left, mp4 });
  rec = null;
  busy = false;
  controls();
  hint('Ready. Look at your video below. Not happy? Press Record again.');
  showResult();
  $('[data-result]').scrollIntoView({ block: 'center' });
};

let shownUrl = '';
function showResult() {
  const p = points[now];
  const box = $('[data-result]');
  const player = $('[data-result] video');
  player.pause();
  box.hidden = !p?.result;
  if (shownUrl) URL.revokeObjectURL(shownUrl);
  shownUrl = '';
  if (!p?.result) { player.removeAttribute('src'); return; }
  shownUrl = URL.createObjectURL(p.result);
  player.src = shownUrl;
  $('[data-result-title]').textContent = `🎬 Point ${now + 1} is ready`;
  $('[data-result-note]').textContent = [`${(p.result.size / 1e6).toFixed(1)} MB. Save it before you close this page.`,
    p.left ? '⚠️ You left the page during the recording: check that nothing is missing.' : '',
    p.mp4 ? '' : '⚠️ This browser cannot make an MP4, so the video may not open on a phone. Use Chrome or Safari.'].filter(Boolean).join(' ');
  Object.assign($('[data-save]'), { href: shownUrl, download: p.result.name });
  $('[data-send]').hidden = !navigator.canShare?.({ files: [p.result] });
}
$('[data-save]').addEventListener('click', () => { points[now].saved = true; });
$('[data-send]').onclick = async () => {
  const p = points[now];
  try { await navigator.share({ files: [p.result] }); p.saved = true; } catch (err) { if (err.name !== 'AbortError') fail(err.message); }
};

document.addEventListener('visibilitychange', () => { if (document.hidden && rec) { rec.left = true; video.pause(); } });
addEventListener('beforeunload', (e) => {
  if (rec || points.some((p) => p.result && !p.saved)) { e.preventDefault(); e.returnValue = ''; }
});

// ---------- start ----------
$('[data-names]').replaceChildren(...NAMES.map((n) => {
  const l = Object.assign(document.createElement('label'), { className: 'field', textContent: n });
  const i = Object.assign(document.createElement('input'), { maxLength: 20, placeholder: n, autocomplete: 'off' });
  i.oninput = showTools;
  l.append(' ', i);
  return l;
}));
let key = '';
try { key = sessionStorage.getItem('navid-admin-key') || localStorage.getItem('navid-admin-key') || ''; } catch { /* blocked */ }
$('[data-login]').hidden = Boolean(key);
$('[data-setup]').hidden = !key;
paint();
