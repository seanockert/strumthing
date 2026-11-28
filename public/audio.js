// Chord audio: Karplus-Strong plucked strings. No sample files.
// Guitar sound: bright pick noise with a pick position comb, a guitar body made of decaying resonances
// (one convolver, with a little room), a little stereo spread, a new pluck stops the old note on the same string, and small random changes in timing and level.
// Taps:
// - .string-hit[data-string=n] in svg[data-frets]: pluck string n. Hold and swipe to pluck each string the pointer crosses.
// - [data-strum=G]: strum the first svg[data-chord=G] on the page.
// - Any other part of svg[data-frets]: strum it.
// svg attrs: data-frets="x,3,2,0,1,0" (low E to high E, x = muted), data-capo (optional), data-chord.
// API: window.chordAudio = { strum(frets, capo?, { up, gain, when }), context, noteFor, parseFrets }.
// context is a getter: it makes and resumes the AudioContext. Call it in a user gesture.

(() => {
  const OPEN = [40, 45, 50, 55, 59, 64]; // E A D G B E
  const GAP = 0.035; // strum gap in seconds
  const LEN = 3; // note length in seconds
  const VARIANTS = 3; // buffers for each note: each pluck is a little different
  const PICK = 0.14; // pick position, part of the string length from the bridge
  const TRI = 0.25; // level of the triangle pluck shape against the noise. More = smoother, like a piano.
  const cache = new Map();
  const voices = []; // ringing note on each string: { src, vol }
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
      // Softer top end. The body convolver does the rest.
      const eq = [
        ['highshelf', 4000, 0, -4],
        ['lowpass', 7000, 0.7, 0],
      ].map(([type, f, Q, g]) => {
        const b = ctx.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        if (Q) b.Q.value = Q;
        b.gain.value = g;
        return b;
      });
      const comp = ctx.createDynamicsCompressor(); // stop clipping on strums
      const body = ctx.createConvolver();
      body.normalize = false; // the impulse sets its own levels
      body.buffer = guitarBody();
      eq.reduce((a, b) => a.connect(b), out).connect(body).connect(comp).connect(ctx.destination);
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

  // A swipe cannot start audio on iOS. After a silent swipe, ask for a tap.
  const hint = () => {
    if (ctx.state === 'running' || document.querySelector('.sound-hint')) return;
    const el = document.createElement('div');
    el.className = 'sound-hint';
    el.setAttribute('role', 'status');
    el.textContent = 'Tap to turn on sound';
    document.body.append(el);
    setTimeout(() => el.remove(), 4000);
  };

  // Body modes: [Hz, decay time constant s, boost at the peak (x the direct sound)]. Air (~100 Hz), top
  // plate (~200, ~400 Hz) and many short higher modes. Short decays: the body colours the string but
  // does not ring on its own, as a piano soundboard and hall do.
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
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      d[0] = 0.5;
      // Peak gain of a decaying sine of amp a: a * tau * sr / 2. Scale so the peak boost is g.
      for (const [hz, tau, g] of MODES) {
        const a = (0.5 * g) / ((tau * sr) / 2);
        const ph = Math.random() * 6.28; // the two sides differ a little: width
        for (let i = 0; i < Math.min(len, tau * sr * 7); i++) d[i] += a * Math.exp(-i / sr / tau) * Math.sin(6.283 * hz * i / sr + ph);
      }
      // Room: noise, decays in ~0.5s, starts after 8ms. Scale by its energy.
      const r = new Float32Array(len);
      let e = 0;
      for (let i = Math.floor(sr * 0.008), lp = 0; i < len; i++) {
        lp = 0.5 * (Math.random() * 2 - 1) + 0.5 * lp;
        r[i] = lp * 0.001 ** (i / sr / 0.5);
        e += r[i] * r[i];
      }
      for (let i = 0; i < len; i++) d[i] += (ROOM * 0.5 * r[i]) / Math.sqrt(e);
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
    const len = Math.floor(sr * LEN);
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
    // Ring time of the fundamental to -60 dB: ~3.5s for low E, ~2.4s for high E. The loop filter makes the
    // high harmonics die sooner, so the note goes from bright to warm as on a real string.
    const t60 = Math.max(1.8, 3.5 - (midi - 40) * 0.045);
    const decay = 0.001 ** (1 / (freq * t60));
    // y[n] = decay * avg of the two samples one period back (fraction by linear blend).
    const back = (i) => (1 - f) * y[i - N] + f * y[i - N - 1];
    for (let i = N + 2; i < len; i++) y[i] = decay * 0.5 * (back(i) + back(i - 1));
    // Fade out the last 0.6s: the tail goes quiet, with no sudden stop.
    const fade = Math.floor(sr * 0.6);
    for (let i = 0; i < fade; i++) y[len - 1 - i] *= (i / fade) ** 2;
    return buf;
  }

  // Play a note. s: string index. A new note on string s stops its old note, as a pick or finger does.
  function pluck(midi, when = 0, gain = 1, s = null) {
    if (!ctx || ctx.state !== 'running') return ready(() => pluck(midi, when, gain, s));
    if (!cache.has(midi)) cache.set(midi, Array.from({ length: VARIANTS }, () => render(midi)));
    const t = Math.max(when, ctx.currentTime, warm);
    const old = s != null && voices[s];
    if (old) {
      old.vol.gain.setTargetAtTime(0, t, 0.012);
      old.src.stop(t + 0.1);
    }
    const src = ctx.createBufferSource();
    const vol = ctx.createGain();
    const bufs = cache.get(midi);
    src.buffer = bufs[Math.floor(Math.random() * bufs.length)];
    vol.gain.value = gain;
    src.connect(vol);
    // Small stereo spread: low strings a little left, high strings a little right.
    if (s != null && ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = (s - 2.5) * 0.08;
      vol.connect(pan).connect(out);
    } else vol.connect(out);
    src.start(t);
    if (s != null) {
      const v = (voices[s] = { src, vol });
      src.onended = () => voices[s] === v && (voices[s] = null);
    }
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

  function flash(el, cls, ms) {
    el.classList.remove(cls);
    void el.getBoundingClientRect(); // restart the animation
    el.classList.add(cls);
    clearTimeout(el._flash);
    el._flash = setTimeout(() => el.classList.remove(cls), ms);
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // Bend the string path to and fro with a fast decay, like a plucked string. delay in ms.
  function wobble(g, delay = 0) {
    const path = g.querySelector('path');
    if (!path || still.matches) return;
    path._base ??= path.getAttribute('d');
    const [x, y1, , ym, , y2] = path._base.match(/[\d.]+/g).map(Number);
    const s = Number(g.dataset.string);
    const amp = 2.4 - s * 0.15; // low strings swing more
    const hz = 9 + s; // and slower
    const t0 = performance.now() + delay;
    path._wobble = t0;
    const frame = (now) => {
      if (path._wobble !== t0) return; // a newer pluck took over
      const t = (now - t0) / 1000;
      if (t > 0.6) return path.setAttribute('d', path._base);
      // The control point is 2x the bend at the middle.
      const a = t < 0 ? 0 : amp * Math.exp(-t / 0.15) * Math.sin(2 * Math.PI * hz * t);
      path.setAttribute('d', `M${x} ${y1}Q${x + 2 * a} ${ym} ${x} ${y2}`);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  const stringEl = (svg, s) => svg.querySelector(`.chord-string[data-string="${s}"]`);

  const strumSvg = (svg) => {
    const frets = parseFrets(svg.dataset.frets);
    strum(frets, svg.dataset.capo);
    flash(svg, 'is-strumming', 400);
    // Same order and gap as strum().
    let k = 0;
    frets.forEach((f, s) => {
      if (noteFor(s, f, svg.dataset.capo) == null) return;
      const g = stringEl(svg, s);
      if (g) wobble(g, GAP * 1000 * k);
      k++;
    });
  };

  function pluckString(svg, s) {
    const n = noteFor(s, parseFrets(svg.dataset.frets)[s], svg.dataset.capo);
    if (n == null) return;
    pluck(n, 0, 1, s);
    const g = stringEl(svg, s);
    if (!g) return;
    flash(g, 'is-playing', 250);
    wobble(g);
  }

  // String index of the tap area under a screen point, or null.
  function stringAt(svg, x, y) {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m.inverse());
    const hit = [...svg.querySelectorAll('.string-hit')].find((h) => {
      const b = h.getBBox();
      return p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;
    });
    return hit ? Number(hit.dataset.string) : null;
  }

  // Active swipe: { svg, id: pointerId, s: last string or null, moved: crossed a string }.
  let swipe = null;

  function onMove(e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    const s = stringAt(swipe.svg, e.clientX, e.clientY);
    if (s === swipe.s) return;
    // A fast swipe can skip strings between two events. Pluck those too.
    if (s != null && swipe.s != null) {
      const dir = Math.sign(s - swipe.s);
      for (let i = swipe.s + dir; i !== s; i += dir) pluckString(swipe.svg, i);
    }
    if (s != null) pluckString(swipe.svg, s);
    swipe.s = s;
    swipe.moved = true;
  }

  function onTap(e) {
    const t = e.target;
    if (!(t instanceof Element) || e.button > 0) return;

    const hit = t.closest('.string-hit');
    const svg = hit && hit.closest('svg[data-frets]');
    if (svg) {
      const s = Number(hit.dataset.string);
      pluckString(svg, s);
      if (e.type === 'pointerdown') swipe = { svg, id: e.pointerId, s };
      return;
    }

    const btn = t.closest('[data-strum]');
    if (btn) {
      // Song page: the first match is the large panel diagram.
      const svg = document.querySelector(`svg[data-chord="${CSS.escape(btn.dataset.strum)}"]`);
      if (svg) strumSvg(svg);
      return;
    }

    const chord = t.closest('svg[data-frets]');
    if (chord) strumSvg(chord);
  }

  document.addEventListener('pointerdown', onTap);
  document.addEventListener('pointermove', onMove);
  const endSwipe = (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    if (swipe.moved) setTimeout(hint, 300); // a tap starts the audio in this time
    swipe = null;
  };
  document.addEventListener('pointerup', endSwipe);
  document.addEventListener('pointercancel', endSwipe);
  // Keyboard: click with detail 0.
  document.addEventListener('click', (e) => e.detail === 0 && onTap(e));

  window.chordAudio = {
    strum,
    noteFor,
    parseFrets,
    get context() {
      return ensure();
    },
  };
})();
