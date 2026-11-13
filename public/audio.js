// Chord audio: Karplus-Strong plucked strings. No sample files.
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
  const LEN = 1.6; // note length in seconds
  const cache = new Map();
  let ctx, out;

  // MIDI note for a string, or null when muted.
  const noteFor = (s, fret, capo = 0) => {
    if (fret == null || fret === 'x' || fret === '' || fret < 0) return null;
    const n = Number(fret);
    return Number.isFinite(n) ? OPEN[s] + n + (Number(capo) || 0) : null;
  };

  const parseFrets = (str) => String(str || '').split(',').map((v) => (v.trim() === 'x' ? null : Number(v)));

  function ensure() {
    if (!ctx) {
      // Play with the iPad silent switch on.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain();
      out.gain.value = 0.5;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 5000;
      const comp = ctx.createDynamicsCompressor(); // stop clipping on strums
      out.connect(lp).connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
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
    // Noise burst, low-passed once for a softer steel-string pick.
    for (let i = 0, prev = 0; i <= N + 1; i++) y[i] = prev = 0.6 * (Math.random() * 2 - 1) + 0.4 * prev;
    // Ring time to -60 dB: ~1.8s for low E, shorter for high notes.
    const t60 = Math.max(1, 1.8 - (midi - 40) * 0.02);
    const decay = 0.001 ** (1 / (freq * t60));
    // y[n] = decay * avg of the two samples one period back (fraction by linear blend).
    const back = (i) => (1 - f) * y[i - N] + f * y[i - N - 1];
    for (let i = N + 2; i < len; i++) y[i] = decay * 0.5 * (back(i) + back(i - 1));
    // Fade out the last 60ms: no click.
    const fade = Math.floor(sr * 0.06);
    for (let i = 0; i < fade; i++) y[len - 1 - i] *= i / fade;
    return buf;
  }

  function pluck(midi, when = 0, gain = 1) {
    ensure();
    if (!cache.has(midi)) cache.set(midi, render(midi));
    const src = ctx.createBufferSource();
    const vol = ctx.createGain();
    src.buffer = cache.get(midi);
    vol.gain.value = gain;
    src.connect(vol).connect(out);
    src.start(Math.max(when, ctx.currentTime));
  }

  // frets: low to high, null or 'x' = muted. up = play high to low.
  function strum(frets, capo = 0, { up = false, gain = 1, when = 0 } = {}) {
    ensure();
    const start = Math.max(when, ctx.currentTime + 0.01);
    const notes = frets.map((f, s) => noteFor(s, f, capo)).filter((n) => n != null);
    if (up) notes.reverse();
    notes.forEach((n, k) => pluck(n, start + GAP * k, gain));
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
    pluck(n);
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

  // Active swipe: { svg, id: pointerId, s: last string or null }.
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
  const endSwipe = (e) => swipe && e.pointerId === swipe.id && (swipe = null);
  document.addEventListener('pointerup', endSwipe);
  document.addEventListener('pointercancel', endSwipe);
  // Keyboard: click with detail 0.
  document.addEventListener('click', (e) => e.detail === 0 && onTap(e));
  // iOS counts touchend as a user gesture, not pointerdown: resume there too.
  document.addEventListener('touchend', () => ctx && ctx.state === 'suspended' && ctx.resume());

  window.chordAudio = {
    strum,
    noteFor,
    parseFrets,
    get context() {
      return ensure();
    },
  };
})();
