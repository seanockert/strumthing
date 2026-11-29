// Chord audio: Karplus-Strong plucked strings. No sample files.
// Guitar sound: bright pick noise with a pick position comb, a body of short resonances and a little room
// (one convolver), a small stereo spread, a new pluck stops the old note on the same string, and small
// random changes in timing and level.
// Taps on chord diagrams: strings.js.
// API: window.chordAudio = { strum(frets, capo?, { up, gain, when }), pluck(midi, when, gain, s), cancel(),
// context, noteFor, parseFrets, GAP }. cancel: drop notes that are queued but not started.
// context is a getter: it makes and resumes the AudioContext. Call it in a user gesture.

(() => {
  const OPEN = [40, 45, 50, 55, 59, 64]; // E A D G B E
  const GAP = 0.035; // strum gap in seconds
  const LEN = 3; // longest note in seconds
  const VARIANTS = 3; // buffers for each note: each pluck is a little different
  const KEEP = 24; // notes in the cache. ~1.5 MB each. The least recently played goes first.
  const PICK = 0.14; // pick position, part of the string length from the bridge
  const TRI = 0.25; // level of the triangle pluck shape against the noise. More = smoother, like a piano.
  const cache = new Map();
  const voices = []; // ringing note on each string: { src, vol }
  const live = new Set(); // notes that have not ended: { src, t: start time }
  let ctx, out;
  let held = []; // plays asked for before the context runs: { fn, at }
  let warm = 0; // context time when the output is ready. iOS needs ~0.15s after start to switch it on.

  // MIDI note for a string, or null when muted.
  const noteFor = (s, fret, capo = 0) => {
    if (fret == null || fret === 'x' || fret === '' || fret < 0) return null;
    const n = Number(fret);
    return Number.isFinite(n) ? OPEN[s] + n + (Number(capo) || 0) : null;
  };

  const parseFrets = (str) => String(str || '').split(',').map((v) => (v.trim() === 'x' ? null : Number(v)));

  // Make the context in the first touch, not at page load: iOS ignores audioSession.type set before a
  // touch, and the silent switch then mutes all sound. Resume it if it is not running.
  function ensure() {
    if (!ctx) {
      // Play with the iPad silent switch on.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      warm = 0.15; // it can start running at once, with no state change
      // iOS starts the context only after a tap, not a swipe. A tap starts it in ~0.2s: play what came in
      // the last 0.5s. Older plays are from a swipe. Drop them: else they all play at once on the next tap.
      ctx.onstatechange = () => {
        if (ctx.state !== 'running') return;
        warm = ctx.currentTime + 0.15;
        const now = performance.now();
        held.splice(0).forEach((h) => now - h.at < 500 && h.fn());
        document.querySelector('.sound-hint')?.remove();
      };
      out = ctx.createGain();
      out.gain.value = 0.5;
      // Softer top end, then the body. The impulse sets its own levels: no normalize.
      const shelf = new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 4000, gain: -4 });
      const lowpass = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 7000, Q: 0.7 });
      const body = new ConvolverNode(ctx, { buffer: guitarBody(), disableNormalization: true });
      const comp = ctx.createDynamicsCompressor(); // stop clipping on strums
      out.connect(shelf).connect(lowpass).connect(body).connect(comp).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {}); // iOS can also be 'interrupted'
    return ctx;
  }

  // Run fn now if the context runs, else when it starts.
  const ready = (fn) => {
    if (ensure().state === 'running') fn();
    else held.push({ fn, at: performance.now() });
  };

  // iOS unlock: resume in an event iOS lets start audio, and play a silent sample.
  const unlock = () => {
    if (ctx?.state === 'running') return;
    const src = ensure().createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    src.connect(ctx.destination);
    src.start();
  };
  for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, unlock, true);

  // Body modes: [Hz, decay time constant s, boost at the peak (x the direct sound)]. Air (~100 Hz), top
  // plate (~200, ~400 Hz) and short higher modes. Short decays: the body colours the string but does not
  // ring on its own. A long ring here sounds like a piano.
  const MODES = [
    [98, 0.06, 1.2], [204, 0.045, 1.4], [292, 0.03, 0.6], [395, 0.03, 1], [550, 0.02, 0.6],
    [720, 0.016, 0.5], [960, 0.012, 0.6], [1250, 0.01, 0.4], [1650, 0.008, 0.4], [2300, 0.006, 0.3],
    [3100, 0.004, 0.25],
  ];
  const ROOM = 0.1; // room level against the direct sound

  // Impulse for the guitar body and a small room: direct sound + decaying modes + a short room tail.
  function guitarBody() {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.6);
    const buf = ctx.createBuffer(2, len, sr);
    const DIRECT = 0.5;
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      d[0] = DIRECT;
      // A decaying sine of amp a has peak gain a * tau * sr / 2. Scale so the boost is g.
      for (const [hz, tau, g] of MODES) {
        const a = (DIRECT * g * 2) / (tau * sr);
        const w = (2 * Math.PI * hz) / sr;
        // In phase with the direct sound, so modes boost and do not cancel. A little jitter per side: width.
        const ph = (Math.random() - 0.5) * 0.6;
        for (let i = 0; i < Math.min(len, tau * sr * 7); i++) d[i] += a * Math.exp(-i / (tau * sr)) * Math.cos(w * i + ph);
      }
      // Room: noise that starts after 8ms and decays in ~0.5s. Scale by its energy.
      const room = new Float32Array(len);
      for (let i = Math.floor(sr * 0.008), lp = 0; i < len; i++) {
        lp = 0.5 * (Math.random() * 2 - 1) + 0.5 * lp;
        room[i] = lp * 0.001 ** (i / sr / 0.5);
      }
      const k = (ROOM * DIRECT) / Math.sqrt(room.reduce((e, v) => e + v * v, 0));
      for (let i = 0; i < len; i++) d[i] += k * room[i];
    }
    return buf;
  }

  // Render one plucked note into a buffer.
  function render(midi) {
    const sr = ctx.sampleRate;
    const freq = 440 * 2 ** ((midi - 69) / 12);
    // The 2-point average adds 0.5 sample of delay. Split the rest into whole + fraction to stay in tune.
    const D = sr / freq - 0.5;
    const N = Math.floor(D);
    const f = D - N;
    // Ring time of the fundamental to -60 dB: ~3.5s for low E, ~2.4s for high E. The loop filter makes the
    // high harmonics die sooner, so the note goes from bright to warm as on a real string.
    const t60 = Math.max(1.8, 3.5 - (midi - 40) * 0.045);
    const len = Math.floor(sr * Math.min(LEN, t60)); // high notes are quiet sooner: shorter buffer
    const buf = ctx.createBuffer(1, len, sr);
    const y = buf.getChannelData(0);
    // Noise burst, low-passed a little: a bright steel-string pick.
    const x = new Float32Array(N + 2);
    for (let i = 0, prev = 0; i < x.length; i++) x[i] = prev = 0.8 * (Math.random() * 2 - 1) + 0.2 * prev;
    // Pick position: subtract a copy delayed by PICK of the period. This removes the harmonics a pick at
    // that point cannot start, as on a real string.
    const P = Math.max(1, Math.round(PICK * N));
    // Add a little of the string shape a pick makes: a triangle with its peak at the pick point. It gives
    // the fundamental some body. Mean 0: no DC that rings on.
    const tri = (i) => (i < P ? i / P : (N - i) / (N - P)) - 0.5;
    for (let i = 0; i < x.length; i++) y[i] = 0.5 * (x[i] - (i >= P ? x[i - P] : 0)) + TRI * tri(Math.min(i, N));
    const decay = 0.001 ** (1 / (freq * t60));
    // y[n] = decay * avg of the two samples one period back (fraction by linear blend), expanded:
    // decay / 2 * ((1 - f) y[n-N] + y[n-N-1] + f y[n-N-2]).
    const [a, b, c] = [(decay / 2) * (1 - f), decay / 2, (decay / 2) * f];
    for (let i = N + 2; i < len; i++) y[i] = a * y[i - N] + b * y[i - N - 1] + c * y[i - N - 2];
    // Fade out the last 0.6s: the tail goes quiet, with no sudden stop.
    const fade = Math.floor(sr * 0.6);
    for (let i = 0; i < fade; i++) y[len - 1 - i] *= (i / fade) ** 2;
    return buf;
  }

  // Buffers of a note. A new note renders 1 buffer now (fast first strum) and the rest after the tap.
  function buffers(midi) {
    let bufs = cache.get(midi);
    cache.delete(midi); // put it last: most recently played
    if (!bufs) {
      bufs = [render(midi)];
      const more = () => bufs.length < VARIANTS && (bufs.push(render(midi)), setTimeout(more, 30));
      setTimeout(more, 100);
    }
    cache.set(midi, bufs);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value);
    return bufs;
  }

  // Play a note. s: string index. A new note on string s stops its old note, as a pick or finger does.
  function pluck(midi, when = 0, gain = 1, s = null) {
    if (!ctx || ctx.state !== 'running') return ready(() => pluck(midi, when, gain, s));
    const bufs = buffers(midi);
    const t = Math.max(when, ctx.currentTime, warm);
    const old = s != null && voices[s];
    if (old) {
      old.vol.gain.setTargetAtTime(0, t, 0.012);
      old.src.stop(t + 0.1);
    }
    const src = ctx.createBufferSource();
    const vol = ctx.createGain();
    src.buffer = bufs[Math.floor(Math.random() * bufs.length)];
    vol.gain.value = gain;
    // Small stereo spread: low strings a little left, high strings a little right.
    const pan = new StereoPannerNode(ctx, { pan: s == null ? 0 : (s - 2.5) * 0.08 });
    src.connect(vol).connect(pan).connect(out);
    src.start(t);
    const q = { src, t };
    live.add(q);
    const v = s != null && (voices[s] = { src, vol });
    src.onended = () => {
      live.delete(q);
      if (v && voices[s] === v) voices[s] = null;
    };
  }

  // Drop notes that are queued but not started, and plays that wait for the context.
  function cancel() {
    held = [];
    if (!ctx) return;
    for (const q of live) if (q.t > ctx.currentTime) q.src.stop(), live.delete(q);
  }

  // frets: low to high, null or 'x' = muted. up = play high to low.
  function strum(frets, capo = 0, { up = false, gain = 1, when = 0 } = {}) {
    if (!ctx || ctx.state !== 'running') return ready(() => strum(frets, capo, { up, gain, when }));
    const start = Math.max(when, ctx.currentTime + 0.01, warm);
    const notes = frets.map((f, s) => [noteFor(s, f, capo), s]).filter(([n]) => n != null);
    if (up) notes.reverse();
    // A hand is not exact: vary each string's time and level a little.
    let t = start;
    notes.forEach(([n, s]) => {
      pluck(n, t, gain * (0.85 + 0.15 * Math.random()), s);
      t += GAP * (0.8 + 0.4 * Math.random());
    });
  }

  window.chordAudio = {
    strum,
    pluck,
    cancel,
    GAP,
    noteFor,
    parseFrets,
    get context() {
      return ensure();
    },
  };
})();
