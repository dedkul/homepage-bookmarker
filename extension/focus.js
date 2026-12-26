'use strict';
/* Lumen focus: timer state, focus log, generated sounds, mantras and quotes.
   Loaded before lumen.js on the new tab, and on its own by the extension's offscreen page (which
   keeps sounds and the end-of-timer chime going after the new tab is gone). So nothing here may
   touch the page or lumen.js's state: settings are read straight from storage. */

const FOCUS_DEF = { work: 25, short: 5, long: 15, rounds: 4, auto: true, chime: true, big: true, sound: 'off', vol: 0.5, withTimer: true };
// The extension swaps these for ones that play in its offscreen page (see platform code in lumen.js).
const focusHooks = { chime: () => chime(), stop: () => { stopSound(); store.set('lumen.playing', 'off'); } };
const T_KEY = 'lumen.timer', LOG_KEY = 'lumen.flog';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked: the timer still runs in this tab */ } },
};
const fcfg = () => ({ ...FOCUS_DEF, ...((store.get('lumen.v09') || {}).focus || {}) });
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- Timer ----------
   One timer shared by every Lumen tab through localStorage. kind: pomo (Pomodoro) or up (count up).
   Pomodoro running: end is when the phase ends; paused: left is what remains. Count up running:
   start + acc; paused: acc. len is how long this phase was when it started, so changing the setting
   mid-round doesn't change what gets logged. id changes on every transition, so two tabs can't apply the same one twice. */
const T_IDLE = { kind: 'pomo', phase: 'work', round: 1, run: false, left: null, end: 0, len: 0, start: 0, acc: 0, id: 0 };
const tGet = () => ({ ...T_IDLE, ...(store.get(T_KEY) || {}) });
const tPut = (t) => { t.id = Date.now() + Math.random(); store.set(T_KEY, t); return t; };
const phaseLen = (t, c = fcfg()) => (t.phase === 'work' ? c.work : t.phase === 'short' ? c.short : c.long) * 60e3;
const tLen = (t, c) => t.len || phaseLen(t, c);
const tLeft = (t, c) => Math.max(0, t.run ? t.end - Date.now() : t.left ?? phaseLen(t, c));
const tUp = (t) => t.acc + (t.run ? Date.now() - t.start : 0);
// Active: running, or paused partway. An untouched timer is idle and the clock shows the time.
const tActive = (t) => t.run || (t.kind === 'up' ? t.acc > 0 : t.left != null || t.phase !== 'work' || t.round > 1);
// Held: stopped partway. A phase that is waiting to be started is not "paused".
const tHeld = (t) => !t.run && (t.kind === 'up' ? t.acc > 0 : t.left != null);
const tWorked = (t, c) => (t.kind === 'up' ? tUp(t) : t.phase === 'work' ? tLen(t, c) - tLeft(t, c) : 0);

function logFocus(ms, day = new Date()) {
  const min = Math.floor(ms / 60e3); if (min < 1) return;
  const log = store.get(LOG_KEY) || {}, k = dayKey(day);
  log[k] = (log[k] || 0) + min;
  // Keep about a year; the stats only look back a week, but a year is cheap and nice to have later.
  const keys = Object.keys(log).sort(); while (keys.length > 400) delete log[keys.shift()];
  store.set(LOG_KEY, log);
}
function focusStats() {
  const log = store.get(LOG_KEY) || {}, d = new Date(), days = [];
  for (let i = 6; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); days.push({ k: dayKey(x), d: x, m: log[dayKey(x)] || 0 }); }
  let streak = 0; const x = new Date(d); if (!log[dayKey(x)]) x.setDate(x.getDate() - 1);
  while (log[dayKey(x)]) { streak++; x.setDate(x.getDate() - 1); }
  return { today: days[6].m, week: days.reduce((a, b) => a + b.m, 0), streak, days };
}
const fmtMin = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
function fmtTimer(ms) {
  const sec = Math.ceil(ms / 1000), h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60, p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
}
const nextPhase = (t, c) => (t.phase !== 'work' ? { phase: 'work', round: t.phase === 'long' ? 1 : t.round + 1 } : t.round >= c.rounds ? { phase: 'long', round: t.round } : { phase: 'short', round: t.round });

/* Moves a finished Pomodoro phase on. Runs under a lock so only one tab (or the offscreen page) applies it.
   The long break ends the set: the timer then waits, or a forgotten one would log focus all night.
   A phase found long after it ended (computer asleep, browser closed) counts on the day it ended, and the
   timer goes back to idle without a chime. */
const T_LATE = 10 * 60e3;
async function tDue() {
  const apply = () => {
    const t = tGet(), c = fcfg();
    if (t.kind !== 'pomo' || !t.run || t.end > Date.now()) return null;
    if (t.phase === 'work') logFocus(tLen(t, c), new Date(t.end));
    const late = Date.now() - t.end > T_LATE;
    const n = late ? { ...T_IDLE } : { ...t, ...nextPhase(t, c), run: false, left: null, end: 0, len: 0 };
    if (!late && c.auto && t.phase !== 'long') { n.run = true; n.len = phaseLen(n, c); n.end = Date.now() + n.len; }
    tPut(n);
    return { ended: t.phase, next: n, late };
  };
  const r = navigator.locks ? await navigator.locks.request('lumen-timer', apply) : apply();
  if (r && !r.late && fcfg().chime) focusHooks.chime();
  if (r && !tActive(r.next) && fcfg().withTimer) focusHooks.stop();
  return r;
}
function tStart(kind) {
  const t = tGet(), c = fcfg();
  if (kind && kind !== t.kind) return tPut({ ...T_IDLE, kind, run: true, len: phaseLen(T_IDLE, c), end: Date.now() + phaseLen(T_IDLE, c), start: Date.now() });
  if (t.kind === 'up') return tPut({ ...t, run: true, start: Date.now() });
  return tPut({ ...t, run: true, len: tLen(t, c), end: Date.now() + tLeft(t, c), left: null });
}
function tPause() {
  const t = tGet(); if (!t.run) return t;
  return t.kind === 'up' ? tPut({ ...t, run: false, acc: tUp(t) }) : tPut({ ...t, run: false, left: tLeft(t) });
}
// Reset and skip count the focus time already spent, so stopping early still shows in the stats.
function tReset(kind) { const t = tGet(); logFocus(tWorked(t)); return tPut({ ...T_IDLE, kind: kind || t.kind }); }
function tSkip() {
  const t = tGet(), c = fcfg(); if (t.kind !== 'pomo') return t;
  logFocus(tWorked(t, c));
  const n = { ...t, ...nextPhase(t, c), left: null, run: false, end: 0, len: 0 };
  return tPut(n);
}

/* ---------- Sounds ----------
   Rain, ocean and stream are real recordings (CC0, see licenses/sounds.txt), cut to seamless loops and
   shipped with Lumen. The noises are generated here. Nothing is downloaded. */
const SOUNDS = [['off', 'Off'], ['rain', 'Rain'], ['ocean', 'Ocean waves'], ['stream', 'Stream'], ['brown', 'Brown noise'], ['pink', 'Pink noise'], ['white', 'White noise']];
const RECORDED = ['rain', 'ocean', 'stream'], LOOP_PAD = 0.5; // each file repeats a little of the loop at both ends, so codec padding never lands on the seam
let ac = null, voice = null, kept = null;
const actx = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
// Softened noise: the hiss above a few kHz is what tires the ear, so each kind rolls it off (Hz below).
const SOFTEN = { brown: 500, pink: 2200, white: 5000 };
function noise(kind, secs = 20) {
  const ctx = actx(), rate = ctx.sampleRate, n = rate * secs, f = rate, buf = ctx.createBuffer(2, n, rate);
  const k = 1 - Math.exp((-2 * Math.PI * SOFTEN[kind]) / rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = new Float32Array(n + f), out = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0, p = 0, q = 0, sum = 0;
    for (let i = -rate; i < n + f; i++) { // the first second only settles the filters
      const w = Math.random() * 2 - 1; let v = w;
      if (kind === 'brown') v = last = last * 0.996 + w * 0.06; // no deep rumble below about 30 Hz
      else if (kind === 'pink') { // Paul Kellet's filter
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926;
      }
      p += k * (v - p); q += k * (p - q);
      if (i >= 0) d[i] = q;
    }
    // The end crossfades into the start at equal power, so the loop never dips or clicks.
    for (let i = 0; i < n; i++) { const g = i / f; out[i] = i < f ? d[i] * Math.sqrt(g) + d[n + i] * Math.sqrt(1 - g) : d[i]; sum += out[i] * out[i]; }
    const level = 0.063 / Math.sqrt(sum / n); for (let i = 0; i < n; i++) out[i] *= level; // as loud as the recordings
  }
  return buf;
}
async function soundBuffer(name) {
  if (kept?.name !== name) kept = { name, buf: RECORDED.includes(name) ? await fetch(`sounds/${name}.ogg`).then((r) => r.arrayBuffer()).then((b) => actx().decodeAudioData(b)) : noise(name) };
  return kept.buf;
}
const loud = (vol) => vol * vol * 2; // the slider follows hearing: halfway sounds half as loud
function playSound(name, vol) {
  stopSound();
  if (!name || name === 'off') return;
  const ctx = actx(); ctx.resume();
  const out = ctx.createGain(), v = voice = { name, out, src: null, vol };
  out.gain.value = 0; out.connect(ctx.destination);
  soundBuffer(name).then((buf) => {
    if (voice !== v) return; // stopped or switched while it was loading
    const src = v.src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const pad = RECORDED.includes(name) ? LOOP_PAD : 0;
    if (pad) { src.loopStart = pad; src.loopEnd = buf.duration - pad; }
    src.connect(out); src.start(0, pad);
    out.gain.setTargetAtTime(loud(v.vol), ctx.currentTime, 0.5);
  }).catch((e) => { console.warn('Sound failed', name, e); if (voice === v) stopSound(); });
}
function setVolume(vol) {
  if (!voice) return;
  voice.vol = vol; if (!voice.src) return; // still loading: it starts at the new volume
  voice.out.gain.setTargetAtTime(loud(vol), actx().currentTime, 0.1);
}
function stopSound() {
  if (!voice) return;
  const { src, out } = voice, ctx = actx(); voice = null;
  if (!src) return out.disconnect();
  out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  src.onended = () => out.disconnect(); src.stop(ctx.currentTime + 1);
}
const soundOn = () => voice?.name || 'off';
// Two soft bell partials, about two seconds. Follows the volume setting; g is the loudness at the default 50%.
function chime() {
  const v = fcfg().vol * 2; if (!v) return;
  try {
    const ctx = actx(); ctx.resume();
    [[659.25, 0.22], [987.77, 0.12], [1318.5, 0.05]].forEach(([f, g], i) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), t0 = ctx.currentTime + i * 0.02;
      o.type = 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(g * v, t0 + 0.02);
      a.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2); o.connect(a).connect(ctx.destination); o.start(t0); o.stop(t0 + 2.3);
    });
  } catch (e) { /* audio blocked until the page is clicked: the timer still moves on */ }
}

/* ---------- Mantras and quotes ----------
   Mantras are Lumen's own. Quotes are from public-domain writers; translations are the common
   older ones. One of each per day, the same in every tab; "show another" moves to the next. */
const MANTRAS = [
  'One thing at a time.', 'Small steps still count.', 'Start where you are.', 'Progress, not pressure.',
  'Rest is part of the work.', 'I choose what gets my attention.', 'Make it simple, then make it good.',
  'Finish one thing today.', 'Let the hard part be short.', 'Kind to myself, firm with my time.',
  'Show up. That is most of it.', 'Quiet mind, clear work.', 'Slow is smooth, smooth is fast.',
  'I am allowed to take breaks.', 'Notice, then return.', 'My pace is fine.', 'Soften the shoulders, unclench the jaw.',
  'One page at a time.', 'Begin before you feel ready.', 'Breathe in, begin.', 'Good enough is a fine place to start.',
  'Today I keep it light.', 'I can do hard things slowly.', 'Close the tabs I do not need.', 'Clear desk, clear head.',
  'Done today beats perfect someday.', 'Attention is a choice I make again.', 'Easy does it.', 'Work with care, then let it go.',
  'There is time for what matters.',
];
const QUOTES = [
  ['Well begun is half done.', 'Aristotle'],
  ['Our life is frittered away by detail. Simplify, simplify.', 'Henry David Thoreau'],
  ['While we are postponing, life speeds by.', 'Seneca'],
  ['To be everywhere is to be nowhere.', 'Seneca'],
  ['We suffer more often in imagination than in reality.', 'Seneca'],
  ['It is not that we have a short time to live, but that we waste a lot of it.', 'Seneca'],
  ['Very little is needed to make a happy life.', 'Marcus Aurelius'],
  ['Waste no more time arguing about what a good man should be. Be one.', 'Marcus Aurelius'],
  ['No man is free who is not master of himself.', 'Epictetus'],
  ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus'],
  ['If you would be a reader, read; if a writer, write.', 'Epictetus'],
  ['The journey of a thousand miles begins with a single step.', 'Lao Tzu'],
  ['Adopt the pace of nature: her secret is patience.', 'Ralph Waldo Emerson'],
  ['The best way out is always through.', 'Robert Frost'],
  ['Energy and persistence conquer all things.', 'Benjamin Franklin'],
  ['Lost time is never found again.', 'Benjamin Franklin'],
  ['You may delay, but time will not.', 'Benjamin Franklin'],
  ['One today is worth two tomorrows.', 'Benjamin Franklin'],
  ['Knowing is not enough; we must apply.', 'Johann Wolfgang von Goethe'],
  ['Nothing is particularly hard if you divide it into small jobs.', 'Henry Ford'],
  ['Genius is one per cent inspiration, ninety-nine per cent perspiration.', 'Thomas Edison'],
  ['Do what you can, with what you have, where you are.', 'Theodore Roosevelt'],
  ['The shortest way to do many things is to do only one thing at once.', 'Samuel Smiles'],
  ['Patience and diligence, like faith, remove mountains.', 'William Penn'],
  ['He who has a why to live can bear almost any how.', 'Friedrich Nietzsche'],
  ['Rest is not idleness.', 'John Lubbock'],
  ['It is quality rather than quantity that matters.', 'Seneca'],
  ['Begin at once to live, and count each separate day as a separate life.', 'Seneca'],
  ['Little by little does the trick.', 'Aesop'],
];
