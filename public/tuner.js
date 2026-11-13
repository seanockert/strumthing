// Tuner page. Start: listen on the microphone, show the nearest string, a needle and a hint.
// String buttons play the open string (audio.js), with or without the microphone.
import { detect, nearest, OPEN } from './pitch.js';

const box = document.querySelector('[data-tuner]');
const start = box.querySelector('[data-start]');
const note = box.querySelector('[data-note]');
const hint = box.querySelector('[data-hint]');
const strings = [...document.querySelectorAll('[data-tune-string]')];
const LETTERS = ['E', 'A', 'D', 'G', 'B', 'E'];
const IN_TUNE = 5; // cents
const HOLD = 1000; // ms to keep the last reading after the sound stops
let ctx, stream, src, analyser, buf, timer;
let recent = [];
let heard = 0;
start.hidden = false;

const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const say = (text) => (hint.textContent = text);

// One reading: string index and cents, or null to clear.
const show = (r) => {
  box.classList.toggle('is-hearing', !!r);
  box.classList.toggle('is-in-tune', !!r && Math.abs(r.cents) <= IN_TUNE);
  strings.forEach((b, i) => b.classList.toggle('is-heard', !!r && i === r.string));
  if (!r) return (note.textContent = '-'), say(stream ? 'Play one string' : 'Tap Start');
  note.textContent = LETTERS[r.string];
  box.style.setProperty('--cents', Math.max(-50, Math.min(50, r.cents)));
  say(Math.abs(r.cents) <= IN_TUNE ? 'In tune!' : r.cents < 0 ? 'Too low: tune up' : 'Too high: tune down');
};

// 20 times a second. Quiet input is not a note.
const listen = () => {
  analyser.getFloatTimeDomainData(buf);
  let rms = 0;
  for (const x of buf) rms += x * x;
  const f = Math.sqrt(rms / buf.length) > 0.01 ? detect(buf, ctx.sampleRate) : null;
  if (f) {
    recent = [...recent.slice(-4), f];
    heard = performance.now();
    show(nearest(median(recent)));
  } else if (performance.now() - heard > HOLD) {
    recent = [];
    show(null);
  }
};

async function on() {
  ctx = window.chordAudio?.context; // in the tap: iOS lets audio start
  if (!ctx) return;
  // iOS: the "playback" session (audio.js) has no microphone
  if (navigator.audioSession) navigator.audioSession.type = 'play-and-record';
  start.disabled = true; // until the microphone question is answered
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch {
    start.disabled = false;
    off();
    return say('The tuner needs the microphone. Tap Start and choose Allow. No question? Open Settings > Safari > Microphone.');
  }
  start.disabled = false;
  src = ctx.createMediaStreamSource(stream);
  analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  buf = new Float32Array(analyser.fftSize);
  src.connect(analyser);
  timer = setInterval(listen, 50);
  start.textContent = 'Stop';
  start.setAttribute('aria-pressed', 'true');
  show(null);
}

function off() {
  clearInterval(timer);
  stream?.getTracks().forEach((t) => t.stop());
  src?.disconnect();
  stream = src = null;
  recent = [];
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  start.textContent = 'Start';
  start.setAttribute('aria-pressed', 'false');
  show(null);
}

start.addEventListener('click', () => (stream ? off() : on()));
strings.forEach((b, i) =>
  b.addEventListener('click', () => window.chordAudio?.strum(OPEN.map((_, n) => (n === i ? 0 : null)))),
);
addEventListener('pagehide', off);
