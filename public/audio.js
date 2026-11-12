// Chord audio: Karplus-Strong plucked strings. No sample files.
//
// HTML contract (one pointerdown listener on document):
// - svg[data-frets] = chord. data-frets="x,3,2,0,1,0": absolute frets, low E to high E, x = muted.
//   data-capo="2" is optional. data-chord="G" is the chord key.
// - .string-hit[data-string="n"] inside that svg: pluck string n. Flash .chord-string[data-string="n"] (.is-playing).
// - [data-strum="G"] (button): strum svg[data-chord="G"]. Search order: closest [data-chord-card] or [popover],
//   then the popover in its popovertarget, then the document. Empty value = first svg[data-frets] in that scope.
//   Song page: lyric, bar and panel chord buttons find their svg in the .chord-panel cards.
// - .chord-strip svg[data-frets] or [data-strum-target] (the svg or an element with it inside): strum.
// - A strummed svg gets .is-strumming for a short time.
// API: window.chordAudio = { pluck(midi, when?, gain?), strum(frets, capo?, opts?), context, noteFor, parseFrets }.
// strum opts: { up?: high to low, gain?: 0-1 (default 1), when?: AudioContext time to start (default now) }.
// context is a getter: it makes and resumes the shared AudioContext (call it in a user gesture).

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
    // Fade the last 60ms to stop a click.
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

  const strumSvg = (svg) => {
    strum(parseFrets(svg.dataset.frets), svg.dataset.capo);
    flash(svg, 'is-strumming', 400);
  };

  function onTap(e) {
    const t = e.target;
    if (!(t instanceof Element) || e.button > 0) return;

    const hit = t.closest('.string-hit');
    const svg = hit && hit.closest('svg[data-frets]');
    if (svg) {
      const s = Number(hit.dataset.string);
      const n = noteFor(s, parseFrets(svg.dataset.frets)[s], svg.dataset.capo);
      if (n == null) return;
      pluck(n);
      const line = svg.querySelector(`.chord-string[data-string="${s}"]`);
      if (line) flash(line, 'is-playing', 250);
      return;
    }

    const btn = t.closest('[data-strum]');
    if (btn) {
      const key = btn.dataset.strum;
      const sel = key ? `svg[data-chord="${CSS.escape(key)}"]` : 'svg[data-frets]';
      const pop = btn.getAttribute('popovertarget');
      const scope = btn.closest('[data-chord-card], [popover]') || (pop && document.getElementById(pop));
      const found = (scope && scope.querySelector(sel)) || document.querySelector(sel);
      if (found) strumSvg(found);
      return;
    }

    const target = t.closest('.chord-strip svg[data-frets], [data-strum-target]');
    const chord = target && (target.matches('svg[data-frets]') ? target : target.querySelector('svg[data-frets]'));
    if (chord) strumSvg(chord);
  }

  document.addEventListener('pointerdown', onTap);
  // Keyboard: click with detail 0.
  document.addEventListener('click', (e) => e.detail === 0 && onTap(e));
  // iOS counts touchend as a user gesture, not pointerdown: resume there too.
  document.addEventListener('touchend', () => ctx && ctx.state === 'suspended' && ctx.resume());

  window.chordAudio = {
    pluck,
    strum,
    noteFor,
    parseFrets,
    get context() {
      return ensure();
    },
  };
})();
