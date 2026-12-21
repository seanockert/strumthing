// Play: 1 bar of clicks, then each bar in order. Chords: the strum plays the chord, or a tab bar plays its notes.
// Click: clicks only.
// In 6/8, bpm counts dotted-quarter beats (3 eighths).
import { get, set } from './store.js';

export default (signal) => {
  const panel = document.querySelector('.chord-panel');
  const box = document.getElementById('practice-controls');
  if (!panel || !box) return;
  const play = panel.querySelector('[data-play]');
  const halt = panel.querySelector('[data-stop]');
  const hear = box.querySelector('[data-hear]');
  box.hidden = play.hidden = false;

  const slots = [...box.querySelectorAll('.strum [data-slot]')];
  // Bars in song order: [{ key, el, line }], and notes for a tab bar. A held chord with no button in this line
  // keeps the button before.
  const bars = [];
  let prev;
  for (const el of document.querySelectorAll('[data-bar], .lyric-line[data-timing], [data-tab]')) {
    if (el.dataset.tab) {
      const keys = el.dataset.chords.split(' ').filter(Boolean);
      const parts = (keys.length ? keys : [undefined]).map((key) => ({ key, el }));
      bars.push(Object.assign(parts, { notes: JSON.parse(el.dataset.tab) }));
    } else if (el.dataset.timing) {
      for (const bar of JSON.parse(el.dataset.timing))
        bars.push(
          bar.map(([key, k]) => {
            const c = el.querySelector(`[data-change="${k}"]`) || (prev?.key === key ? prev.el : null);
            return (prev = { key, el: c, line: el });
          }),
        );
    } else {
      bars.push((el.dataset.strum ? [el] : [...el.children]).map((c) => ({ key: c.dataset.strum, el: c })));
    }
  }
  const capo = Number(box.dataset.capo) || 0;
  const base = Number(box.dataset.bpm) || 80;
  const [beats, eighths] = { '3/4': [3, 2], '6/8': [2, 3] }[box.dataset.time] || [4, 2]; // per bar, per beat
  const perBar = beats * eighths;
  let speed = get('speed') === 'normal' ? 'normal' : 'slow';
  let sound = get('sound') === 'click' ? 'click' : 'chords';
  let ctx, bus, timer, next, step, job, mode, row, from, cur;
  let paused = null; // bar to go on from after Pause
  let lit = [];
  let fill;
  let pauseUntil = 0;
  const bpm = () => (speed === 'slow' ? Math.round(base * 0.7) : base);
  const eighth = () => 60 / bpm() / eighths;
  const at = (t, fn) => setTimeout(fn, Math.max(0, (t - ctx.currentTime) * 1000));

  const click = (t, i) => {
    const accent = i % beats === 0;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.value = accent ? 1000 : 800;
    env.gain.setValueAtTime(accent ? 0.8 : 0.45, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(env).connect(bus);
    osc.start(t);
    osc.stop(t + 0.03);
    at(t, () => {
      if (mode !== 'song') return;
      play.classList.toggle('is-accent', accent);
      play.classList.add('is-beat');
      setTimeout(() => play.classList.remove('is-beat'), 120);
    });
  };

  const svgFor = (key) =>
    panel.querySelector(key ? `[data-chord-card="${CSS.escape(key)}"] svg[data-frets]` : '[data-chord-card]:not([hidden]) svg[data-frets]');

  // U: top 4 strings, quieter
  const stroke = (t, s, svg) => {
    if (!svg || s === '-') return;
    const { strum, parseFrets } = window.chordAudio;
    const frets = parseFrets(svg.dataset.frets);
    if (s === 'D') strum(frets, svg.dataset.capo, { when: t });
    if (s === 'U') strum(frets.map((f, n) => (n < 2 ? null : f)), svg.dataset.capo, { up: true, gain: 0.6, when: t });
  };

  const nowSlot = (t, el, m) => at(t, () => mode === m && slots.forEach((x) => x.classList.toggle('is-now', x === el)));

  const preview = (t, i) => {
    const el = slots[i % slots.length];
    stroke(t, el.dataset.stroke, svgFor());
    nowSlot(t, el, 'strum');
  };

  // Keep the row in view, but not for 2s after a manual scroll
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const unlight = () => lit.splice(0).forEach((x) => x.classList.remove('is-now'));
  const light = ({ key, el, line }, sec) => {
    unlight();
    lit = [el, line].filter(Boolean);
    lit.forEach((x) => x.classList.add('is-now'));
    fill?.cancel();
    fill = el && !still.matches ? el.animate({ backgroundSize: ['0% 100%', '100% 100%'] }, sec * 1000) : null;
    window.chordPanel?.pick(key);
    const r = line || el.closest('.bars, .tab');
    if (r === row) return;
    row = r;
    if (performance.now() < pauseUntil) return;
    scrollTo({ top: scrollY + r.getBoundingClientRect().top - innerHeight / 4, behavior: 'smooth' });
  };

  // Eighth-note step i. Bar -1 is the count-in.
  const songStep = (t, i) => {
    if (i % eighths === 0) click(t, i / eighths);
    const b = Math.floor(i / perBar) - 1 + from;
    if (b < from) return;
    const k = i % perBar;
    const parts = bars[b];
    const n = (s) => Math.floor((s * parts.length) / perBar);
    const p = parts[n(k)];
    const { pluck, noteFor } = window.chordAudio;
    if (parts.notes) {
      if (k === 0) nowSlot(t, null, 'song');
      for (const [pos, s, f] of sound === 'chords' ? parts.notes : []) {
        const x = pos * perBar;
        const note = noteFor(s, f, capo);
        if (Math.floor(x) === k && note != null) pluck(note, t + (x - k) * eighth(), 0.8, s);
      }
    } else {
      const el = slots[k % slots.length];
      if (el) nowSlot(t, el, 'song'); // in Click mode too: he strums to the pattern
      if (el && sound === 'chords') stroke(t, el.dataset.stroke, svgFor(p.key));
    }
    // A tab bar fills over the whole bar. Its chords only change the panel.
    const sec = (parts.notes ? perBar : perBar / parts.length) * eighth();
    const change = n(k) !== n(k - 1);
    if (k === 0) at(t, () => mode === 'song' && ((cur = b), light(p, sec)));
    else if (change) at(t, () => mode === 'song' && (parts.notes ? window.chordPanel?.pick(p.key) : light(p, sec)));
  };

  // Every 25 ms, queue the steps for the next 100 ms
  const tick = () => {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05; // after a stall, do not play a burst
    for (; next < ctx.currentTime + 0.1; next += job.len()) {
      const j = job;
      if (step === j.count) return clearInterval(timer), at(next, () => job === j && stop());
      job.fire(next, step++);
    }
  };

  // A manual scroll pauses auto-scroll. Taps on the panel are not scrolls.
  const hold = (e) => panel.contains(e.target) || (pauseUntil = performance.now() + 2000);
  addEventListener('touchstart', hold, { passive: true, signal });
  addEventListener('wheel', hold, { passive: true, signal });

  const show = () => {
    document.documentElement.classList.toggle('is-playing', mode === 'song' || paused != null);
    play.textContent = mode === 'song' ? 'Pause' : 'Play';
    halt.hidden = paused == null || mode === 'song';
    play.setAttribute('aria-pressed', mode === 'song');
    hear?.setAttribute('aria-pressed', mode === 'strum');
    box.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.speed === speed));
    box.querySelectorAll('[data-sound]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sound === sound));
  };

  // mode: 'song' (Play) or 'strum' (strum preview). One at a time.
  // Play after Pause: a count-in bar, then the bar that was playing
  const start = (m) => {
    from = cur = m === 'song' ? (paused ?? 0) : 0;
    if (m === 'song') paused = null;
    stop();
    ctx = window.chordAudio?.context;
    if (!ctx) return;
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    mode = m;
    job = {
      strum: { len: eighth, fire: preview, count: slots.length * 2 },
      song: { len: eighth, fire: songStep, count: perBar * (bars.length - from + 1) },
    }[m];
    next = ctx.currentTime + 0.05;
    step = 0;
    tick();
    timer = setInterval(tick, 25);
    show();
  };

  // When paused, the bar stays lit
  function stop() {
    if (!mode) return;
    mode = row = null;
    clearInterval(timer);
    bus.disconnect(); // cut clicks that are already queued
    window.chordAudio.cancel(); // and strums
    play.classList.remove('is-beat', 'is-accent');
    slots.forEach((x) => x.classList.remove('is-now'));
    if (paused != null) fill?.pause();
    else fill?.cancel(), unlight();
    show();
  }

  // Pause in the first count-in, before a bar lit, is a plain stop
  const pause = () => ((paused = lit.length ? cur : null), stop());
  const toggle = () => (mode === 'song' ? pause() : start('song'));
  play.addEventListener('click', toggle);
  halt.addEventListener('click', () => {
    paused = null;
    fill?.cancel();
    unlight();
    show();
  });
  // Space: Pause or Play, but not in a text field
  const space = (e) => e.code === 'Space' && !e.target.closest('input, textarea, select, [contenteditable]');
  addEventListener('keydown', (e) => space(e) && (e.preventDefault(), e.repeat || toggle()), { signal });
  addEventListener('keyup', (e) => space(e) && e.preventDefault(), { signal });
  hear?.addEventListener('click', () => (mode === 'strum' ? stop() : start('strum')));
  // A running mode reads speed and sound each step
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-speed], [data-sound]');
    if (!b) return;
    if (b.dataset.speed) set('speed', (speed = b.dataset.speed));
    if (b.dataset.sound) set('sound', (sound = b.dataset.sound));
    show();
  });
  addEventListener('pagehide', stop, { signal });
  signal.addEventListener('abort', stop);
  show();
};
