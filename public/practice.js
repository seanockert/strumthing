// Song page: Play, Slow / Normal, strum preview, Chords / Click.
// Play on a song with bar timing: 1 bar of clicks, then each bar in order. The chord and the strum slot
// light up, the panel shows the chord, and the strum pattern plays it (Chords) or only the click plays (Click).
// Play on a song with no bar timing: metronome + auto-scroll.
// Strum: one [data-slot] span per eighth note for one bar, data-stroke D, U or - (rest).
// data-time: 4/4, 3/4 or 6/8. In 6/8, bpm counts dotted-quarter beats (3 eighths).
// Page script (nav.js): stops when the page goes.
export default (signal) => {
  const panel = document.querySelector('.chord-panel');
  const box = document.getElementById('practice-controls');
  if (!panel || !box) return;
  const play = panel.querySelector('[data-play]');
  const hear = box.querySelector('[data-hear]');
  box.hidden = play.hidden = false;

  const slots = [...box.querySelectorAll('.strum [data-slot]')];
  // Bars in song order. Each bar: its chords (1 or 2). Each chord: key, chord button to light, lyric line.
  // Bar-line songs: [data-bar] boxes. Lyric songs: data-timing on each lyric line gives
  // [chord, data-change number] for each chord in each bar. A chord held from the line before has no number
  // in this line: then the button is the line's first chord when it is the same chord, else the button
  // of the line before (it stays lit until the chord changes).
  const bars = [...document.querySelectorAll('[data-bar]')].map((el) =>
    (el.dataset.strum ? [el] : [...el.children]).map((c) => ({ key: c.dataset.strum, el: c })),
  );
  const held = (line, key) => {
    const c = line.querySelector('.chord-name');
    return c && !c.dataset.change && c.dataset.strum === key ? c : null;
  };
  let prev;
  for (const line of document.querySelectorAll('.lyric-line[data-timing]'))
    for (const bar of JSON.parse(line.dataset.timing))
      bars.push(
        bar.map(([key, k]) => {
          const el = line.querySelector(`[data-change="${k}"]`) || held(line, key) || (prev?.key === key ? prev.el : null);
          return (prev = { key, el, line });
        }),
      );
  const base = Number(box.dataset.bpm) || 80;
  const [beats, eighths] = { '3/4': [3, 2], '6/8': [2, 3] }[box.dataset.time] || [4, 2]; // per bar, per beat
  const perBar = beats * eighths;
  const SCROLL = 0.2; // auto-scroll px/s per bpm
  const saved = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {}
  };
  const save = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };
  let speed = saved('speed') === 'normal' ? 'normal' : 'slow';
  let sound = saved('sound') === 'click' ? 'click' : 'chords';
  let ctx, bus, timer, next, step, job, raf, last, pos, lock, mode, row;
  let lit = [];
  let fill;
  let pauseUntil = 0;
  const bpm = () => (speed === 'slow' ? Math.round(base * 0.7) : base);
  const eighth = () => 60 / bpm() / eighths;
  const playing = () => mode === 'beat' || mode === 'song';
  const at = (t, fn) => setTimeout(fn, Math.max(0, (t - ctx.currentTime) * 1000));

  // Beep on beat i. Beat 1 of the bar is higher and louder. Flash Play on the beat.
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
      if (!playing()) return;
      play.classList.toggle('is-accent', accent);
      play.classList.add('is-beat');
      setTimeout(() => play.classList.remove('is-beat'), 120);
    });
  };

  // Diagram of a chord, or of the shown chord when no key.
  const svgFor = (key) =>
    panel.querySelector(key ? `[data-chord-card="${CSS.escape(key)}"] svg[data-frets]` : '[data-chord-card]:not([hidden]) svg[data-frets]');

  // One stroke. U: top 4 strings, quieter.
  const stroke = (t, s, svg) => {
    if (!svg || s === '-') return;
    const { strum, parseFrets } = window.chordAudio;
    const frets = parseFrets(svg.dataset.frets);
    if (s === 'D') strum(frets, svg.dataset.capo, { when: t });
    if (s === 'U') strum(frets.map((f, n) => (n < 2 ? null : f)), svg.dataset.capo, { up: true, gain: 0.6, when: t });
  };

  // Light strum slot el at time t, while mode m runs
  const nowSlot = (t, el, m) => at(t, () => mode === m && slots.forEach((x) => x.classList.toggle('is-now', x === el)));

  // Strum preview: slot i on the shown chord.
  const preview = (t, i) => {
    const el = slots[i % slots.length];
    stroke(t, el.dataset.stroke, svgFor());
    nowSlot(t, el, 'strum');
  };

  // Light a chord and its lyric line, show the chord, keep its row in view (not for 2s after a manual scroll).
  // The chord background fills left to right over sec seconds.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const unlight = () => lit.splice(0).forEach((x) => x.classList.remove('is-now'));
  const light = ({ key, el, line }, sec) => {
    unlight();
    lit = [el, line].filter(Boolean);
    lit.forEach((x) => x.classList.add('is-now'));
    fill?.cancel();
    fill = el && !still.matches ? el.animate({ backgroundSize: ['0% 100%', '100% 100%'] }, sec * 1000) : null;
    window.chordPanel?.pick(key);
    const r = line || el.closest('.bars');
    if (r === row) return;
    row = r;
    if (performance.now() < pauseUntil) return;
    scrollTo({ top: scrollY + r.getBoundingClientRect().top - innerHeight / 4, behavior: 'smooth' });
  };

  // Play-along: eighth-note step i. Bar -1 is the count-in.
  const songStep = (t, i) => {
    if (i % eighths === 0) click(t, i / eighths);
    const b = Math.floor(i / perBar) - 1;
    if (b < 0) return;
    const k = i % perBar;
    const parts = bars[b];
    const n = (s) => Math.floor((s * parts.length) / perBar);
    const p = parts[n(k)];
    const el = slots[k % slots.length];
    if (el) nowSlot(t, el, 'song'); // in Click mode too: he strums to the pattern
    if (el && sound === 'chords') stroke(t, el.dataset.stroke, svgFor(p.key));
    const sec = (perBar / parts.length) * eighth();
    if (k === 0 || n(k) !== n(k - 1)) at(t, () => mode === 'song' && light(p, sec));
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

  // Lyric songs: pause 2s after a manual scroll. Stop at page end.
  const scroll = (now) => {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    if (now < pauseUntil) pos = null;
    else {
      if (pos == null || Math.abs(pos - scrollY) > 2) pos = scrollY; // user moved the page
      scrollTo(0, (pos += SCROLL * bpm() * dt));
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 1) return (raf = 0);
    }
    raf = requestAnimationFrame(scroll);
  };
  // Taps on the panel are not scrolls
  const hold = (e) => panel.contains(e.target) || (pauseUntil = performance.now() + 2000);
  addEventListener('touchstart', hold, { passive: true, signal });
  addEventListener('wheel', hold, { passive: true, signal });

  // Keep the screen on while playing
  const wake = () => navigator.wakeLock?.request('screen').then((l) => (lock = l), () => {});

  const show = () => {
    document.documentElement.classList.toggle('is-playing', mode === 'song');
    play.textContent = playing() ? 'Stop' : 'Play';
    play.setAttribute('aria-pressed', playing());
    hear?.setAttribute('aria-pressed', mode === 'strum');
    box.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.speed === speed));
    box.querySelectorAll('[data-sound]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sound === sound));
  };

  // mode: 'song' (Play, bar timing), 'beat' (Play, no bar timing) or 'strum' (strum preview). One at a time.
  const start = (m) => {
    stop();
    ctx = window.chordAudio?.context;
    if (!ctx) return;
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    mode = m;
    job = {
      beat: { len: () => 60 / bpm(), fire: click },
      strum: { len: eighth, fire: preview, count: slots.length * 2 },
      song: { len: eighth, fire: songStep, count: perBar * (bars.length + 1) },
    }[m];
    next = ctx.currentTime + 0.05;
    step = 0;
    tick();
    timer = setInterval(tick, 25);
    if (m !== 'strum') wake();
    if (m === 'beat') (last = 0), (raf = requestAnimationFrame(scroll));
    show();
  };

  function stop() {
    if (!mode) return;
    mode = row = null;
    clearInterval(timer);
    bus.disconnect(); // cut clicks that are already queued
    cancelAnimationFrame(raf);
    lock?.release().catch(() => {});
    lock = null;
    play.classList.remove('is-beat', 'is-accent');
    slots.forEach((x) => x.classList.remove('is-now'));
    fill?.cancel();
    unlight();
    show();
  }

  play.addEventListener('click', () => (playing() ? stop() : start(bars.length ? 'song' : 'beat')));
  hear?.addEventListener('click', () => (mode === 'strum' ? stop() : start('strum')));
  // A running mode reads speed and sound each step
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-speed], [data-sound]');
    if (!b) return;
    if (b.dataset.speed) save('speed', (speed = b.dataset.speed));
    if (b.dataset.sound) save('sound', (sound = b.dataset.sound));
    show();
  });
  document.addEventListener('visibilitychange', () => playing() && !document.hidden && wake(), { signal });
  addEventListener('pagehide', stop, { signal });
  signal.addEventListener('abort', stop);
  show();
};
