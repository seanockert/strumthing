
(() => {
  const OPEN = [40, 45, 50, 55, 59, 64];
  const GAP = 0.035;
  const LEN = 3;
  const VARIANTS = 3;
  const KEEP = 24;
  const PICK = 0.14;
  const TRI = 0.25;
  const cache = new Map();
  const voices = [];
  const live = new Set();
  let ctx, out;
  let held = [];
  let warm = 0;

  const noteFor = (s, fret, capo = 0) => {
    if (fret == null || fret === 'x' || fret === '' || fret < 0) return null;
    const n = Number(fret);
    return Number.isFinite(n) ? OPEN[s] + n + (Number(capo) || 0) : null;
  };

  const parseFrets = (str) => String(str || '').split(',').map((v) => (v.trim() === 'x' ? null : Number(v)));

  function ensure() {
    if (!ctx) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      warm = 0.15;
      ctx.onstatechange = () => {
        if (ctx.state !== 'running') return;
        warm = ctx.currentTime + 0.15;
        const now = performance.now();
        held.splice(0).forEach((h) => now - h.at < 500 && h.fn());
        document.querySelector('.sound-hint')?.remove();
      };
      out = ctx.createGain();
      out.gain.value = 0.5;
      const shelf = new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 4000, gain: -4 });
      const lowpass = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 7000, Q: 0.7 });
      const body = new ConvolverNode(ctx, { buffer: guitarBody(), disableNormalization: true });
      const comp = ctx.createDynamicsCompressor();
      out.connect(shelf).connect(lowpass).connect(body).connect(comp).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }

  const ready = (fn) => {
    if (ensure().state === 'running') fn();
    else held.push({ fn, at: performance.now() });
  };

  const unlock = () => {
    if (ctx?.state === 'running') return;
    const src = ensure().createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    src.connect(ctx.destination);
    src.start();
  };
  for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, unlock, true);

  const MODES = [
    [98, 0.06, 1.2], [204, 0.045, 1.4], [292, 0.03, 0.6], [395, 0.03, 1], [550, 0.02, 0.6],
    [720, 0.016, 0.5], [960, 0.012, 0.6], [1250, 0.01, 0.4], [1650, 0.008, 0.4], [2300, 0.006, 0.3],
    [3100, 0.004, 0.25],
  ];
  const ROOM = 0.1;

  function guitarBody() {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.6);
    const buf = ctx.createBuffer(2, len, sr);
    const DIRECT = 0.5;
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      d[0] = DIRECT;
      for (const [hz, tau, g] of MODES) {
        const a = (DIRECT * g * 2) / (tau * sr);
        const w = (2 * Math.PI * hz) / sr;
        const ph = (Math.random() - 0.5) * 0.6;
        for (let i = 0; i < Math.min(len, tau * sr * 7); i++) d[i] += a * Math.exp(-i / (tau * sr)) * Math.cos(w * i + ph);
      }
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

  function render(midi) {
    const sr = ctx.sampleRate;
    const freq = 440 * 2 ** ((midi - 69) / 12);
    const D = sr / freq - 0.5;
    const N = Math.floor(D);
    const f = D - N;
    const t60 = Math.max(1.8, 3.5 - (midi - 40) * 0.045);
    const len = Math.floor(sr * Math.min(LEN, t60));
    const buf = ctx.createBuffer(1, len, sr);
    const y = buf.getChannelData(0);
    const x = new Float32Array(N + 2);
    for (let i = 0, prev = 0; i < x.length; i++) x[i] = prev = 0.8 * (Math.random() * 2 - 1) + 0.2 * prev;
    const P = Math.max(1, Math.round(PICK * N));
    const tri = (i) => (i < P ? i / P : (N - i) / (N - P)) - 0.5;
    for (let i = 0; i < x.length; i++) y[i] = 0.5 * (x[i] - (i >= P ? x[i - P] : 0)) + TRI * tri(Math.min(i, N));
    const decay = 0.001 ** (1 / (freq * t60));
    const [a, b, c] = [(decay / 2) * (1 - f), decay / 2, (decay / 2) * f];
    for (let i = N + 2; i < len; i++) y[i] = a * y[i - N] + b * y[i - N - 1] + c * y[i - N - 2];
    const fade = Math.floor(sr * 0.6);
    for (let i = 0; i < fade; i++) y[len - 1 - i] *= (i / fade) ** 2;
    return buf;
  }

  function buffers(midi) {
    let bufs = cache.get(midi);
    cache.delete(midi);
    if (!bufs) {
      bufs = [render(midi)];
      const more = () => bufs.length < VARIANTS && (bufs.push(render(midi)), setTimeout(more, 30));
      setTimeout(more, 100);
    }
    cache.set(midi, bufs);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value);
    return bufs;
  }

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

  function cancel() {
    held = [];
    if (!ctx) return;
    for (const q of live) if (q.t > ctx.currentTime) q.src.stop(), live.delete(q);
  }

  function strum(frets, capo = 0, { up = false, gain = 1, when = 0 } = {}) {
    if (!ctx || ctx.state !== 'running') return ready(() => strum(frets, capo, { up, gain, when }));
    const start = Math.max(when, ctx.currentTime + 0.01, warm);
    const notes = frets.map((f, s) => [noteFor(s, f, capo), s]).filter(([n]) => n != null);
    if (up) notes.reverse();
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
