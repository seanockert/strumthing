// Song page: Play, Slow / Normal, strum preview, Chords / Click.
// Play on a bar-line song: 1 bar of clicks, then each bar in order. The bar lights up, the panel
// shows its chord, and the strum pattern plays it (Chords) or only the click plays (Click).
// Play on a lyric song: metronome + auto-scroll.
// Strum: one [data-slot] span per eighth note for one bar, data-stroke D, U or - (rest).
// data-time: 4/4, 3/4 or 6/8. In 6/8, bpm counts dotted-quarter beats (3 eighths).
(() => {
  const panel = document.querySelector('.chord-panel');
  const box = document.getElementById('practice-controls');
  if (!panel || !box) return;
  const play = panel.querySelector('[data-play]');
  const hear = box.querySelector('[data-hear]');
  box.hidden = play.hidden = false;

  const slots = [...box.querySelectorAll('.strum [data-slot]')];
  // [data-bar]: one bar box in song order. Its chords: 1, or 2 for a split bar.
  const bars = [...document.querySelectorAll('[data-bar]')].map((el) => ({
    el,
    chords: [el, ...el.querySelectorAll('[data-strum]')].map((x) => x.dataset.strum).filter(Boolean),
  }));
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

  // Strum preview: slot i on the shown chord.
  const preview = (t, i) => {
    const el = slots[i % slots.length];
    stroke(t, el.dataset.stroke, svgFor());
    at(t, () => mode === 'strum' && slots.forEach((x) => x.classList.toggle('is-now', x === el)));
  };

  // Light bar b, show its chord, keep its row in view (not for 2s after a manual scroll).
  const showBar = (b, key) => {
    bars.forEach((x, n) => {
      x.el.classList.toggle('is-now', n === b);
      for (const c of x.el.children) c.classList.toggle('is-now', n === b && c.dataset.strum === key); // split bar
    });
    window.chordPanel?.pick(key);
    const r = bars[b].el.closest('.bars');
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
    const { chords } = bars[b];
    const part = (n) => Math.floor((n * chords.length) / perBar);
    const key = chords[part(k)];
    if (sound === 'chords' && slots.length) stroke(t, slots[k % slots.length].dataset.stroke, svgFor(key));
    if (k === 0 || part(k) !== part(k - 1)) at(t, () => mode === 'song' && showBar(b, key));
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
  addEventListener('touchstart', hold, { passive: true });
  addEventListener('wheel', hold, { passive: true });

  // Keep the screen on while playing
  const wake = () => navigator.wakeLock?.request('screen').then((l) => (lock = l), () => {});

  const show = () => {
    play.textContent = playing() ? 'Stop' : 'Play';
    play.setAttribute('aria-pressed', playing());
    hear?.setAttribute('aria-pressed', mode === 'strum');
    box.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.speed === speed));
    box.querySelectorAll('[data-sound]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sound === sound));
  };

  // mode: 'song' (Play, bar-line song), 'beat' (Play, lyric song) or 'strum' (strum preview). One at a time.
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
    bars.forEach((x) => [x.el, ...x.el.children].forEach((c) => c.classList.remove('is-now')));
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
  document.addEventListener('visibilitychange', () => playing() && !document.hidden && wake());
  addEventListener('pagehide', stop);
  show();
})();
