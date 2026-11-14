// Tuner page. Start: listen on the microphone, show the nearest string, a needle and a hint.
// String buttons play the open string (audio.js), with or without the microphone.
import { detect, nearest, OPEN } from './pitch.js';

// Page script (nav.js): stops the microphone when the page goes.
export default (signal) => {
  const box = document.querySelector('[data-tuner]');
  const start = box.querySelector('[data-start]');
  const note = box.querySelector('[data-note]');
  const hint = box.querySelector('[data-hint]');
  const strings = [...document.querySelectorAll('[data-tune-string]')];
  const LETTERS = ['E', 'A', 'D', 'G', 'B', 'E'];
  const IN_TUNE = 5; // cents
  const HOLD = 1000; // ms to keep the last reading after the sound stops
  const GATE = 0.002; // RMS. Quieter is not a note. Low: auto gain is off, and the guitar can be at arm's length.
  const DEAD = 2000; // ms of pure silence (all zeros) after Start = the microphone sends nothing
  let ctx, stream, src, analyser, sink, buf, timer, started;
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
    // iOS can stop the context when the audio session changes. Start it again.
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    analyser.getFloatTimeDomainData(buf);
    let rms = 0;
    for (const x of buf) rms += x * x;
    rms = Math.sqrt(rms / buf.length);
    if (rms > 0) started = 0;
    else if (started && performance.now() - started > DEAD) return say('No sound from the microphone. Tap Stop, then Start.');
    const f = rms > GATE ? detect(buf, ctx.sampleRate) : null;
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
    // The session change can stop the context (iOS). Start it again after the await.
    await ctx.resume().catch(() => {});
    src = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    buf = new Float32Array(analyser.fftSize);
    // WebKit only runs nodes that lead to the speakers. A muted gain keeps the analyser running, with no echo.
    sink = ctx.createGain();
    sink.gain.value = 0;
    src.connect(analyser).connect(sink).connect(ctx.destination);
    started = performance.now();
    timer = setInterval(listen, 50);
    start.textContent = 'Stop';
    start.setAttribute('aria-pressed', 'true');
    show(null);
  }

  function off() {
    clearInterval(timer);
    stream?.getTracks().forEach((t) => t.stop());
    src?.disconnect();
    sink?.disconnect();
    stream = src = sink = null;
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
  addEventListener('pagehide', off, { signal });
  signal.addEventListener('abort', off);
};
