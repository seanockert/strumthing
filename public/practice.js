// Song page: chord panel (select, hide) and practice: metronome + auto-scroll (Play),
// strum preview (Hear the strum), wake lock.
// HTML: .chord-panel with [data-chord-card="G"] cards (one shown), [data-hide], [data-play],
// #practice-controls[data-bpm] with [data-speed="slow|normal"], [data-bpm-value], [data-hear].
// Strum display: .strum [data-slot] spans with data-stroke D, U or - (rest). One span = one eighth note.
(() => {
  const panel = document.querySelector('.chord-panel');
  const box = document.getElementById('practice-controls');
  if (!panel || !box) return;
  const $ = (s) => panel.querySelector(s);
  const cards = [...panel.querySelectorAll('[data-chord-card]')];
  const play = $('[data-play]');
  const hideBtn = $('[data-hide]');
  box.hidden = play.hidden = hideBtn.hidden = false;

  // Select a chord: show its card and press its panel name. audio.js strums it.
  const pick = (key) => {
    if (!cards.some((c) => c.dataset.chordCard === key)) return;
    cards.forEach((c) => (c.hidden = c.dataset.chordCard !== key));
    panel.querySelectorAll('.panel-name').forEach((b) => b.setAttribute('aria-pressed', b.dataset.strum === key));
  };
  // Song chords: only the tapped one flashes. The song does not keep a highlight.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-strum]');
    if (!b || b.closest('[data-chord-card]')) return;
    pick(b.dataset.strum);
    if (b.closest('.panel-name')) return;
    b.classList.remove('is-tapped');
    void b.offsetWidth; // restart the animation
    b.classList.add('is-tapped');
  });
  document.addEventListener('animationend', (e) => e.target.classList?.remove('is-tapped'));
  pick(cards[0]?.dataset.chordCard);

  // Hide / Show the diagram and tools (portrait dock only). Saved in localStorage.
  const fold = (on) => {
    panel.classList.toggle('is-folded', on);
    hideBtn.textContent = on ? 'Show' : 'Hide';
    hideBtn.setAttribute('aria-expanded', !on);
    try {
      localStorage.setItem('panel-folded', on ? '1' : '');
    } catch {}
  };
  hideBtn.addEventListener('click', () => fold(!panel.classList.contains('is-folded')));
  fold(localStorage.getItem('panel-folded') === '1');

  const hear = $('[data-hear]');
  const slots = [...document.querySelectorAll('.strum [data-slot]')];
  const base = Number(box.dataset.bpm) || 80;
  const SCROLL = 0.2; // auto-scroll px/s for each bpm. Amazing Grace: ~565 px per 48-beat verse
  let speed = localStorage.getItem('speed') === 'normal' ? 'normal' : 'slow';
  let ctx, bus, timer, next, step, job, raf, last, pos, lock, mode; // mode: 'beat' | 'strum' | null
  let pauseUntil = 0;
  const bpm = () => (speed === 'slow' ? Math.round(base * 0.7) : base);
  const at = (t, fn) => setTimeout(fn, Math.max(0, (t - ctx.currentTime) * 1000));

  // Click: short beep. Beat 1 is higher and louder. Flash Play on the beat.
  const click = (t, i) => {
    const accent = i % 4 === 0;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.value = accent ? 1000 : 800;
    env.gain.setValueAtTime(accent ? 0.8 : 0.45, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(env).connect(bus);
    osc.start(t);
    osc.stop(t + 0.03);
    at(t, () => {
      if (mode !== 'beat') return;
      play.classList.toggle('is-accent', accent);
      play.classList.add('is-beat');
      setTimeout(() => play.classList.remove('is-beat'), 120);
    });
  };

  // One strum slot on the selected chord. D = down, U = up (top 4 strings, quieter), – = rest.
  const stroke = (t, i) => {
    const el = slots[i % slots.length];
    const svg = $('[data-chord-card]:not([hidden]) svg[data-frets]');
    const { strum, parseFrets } = window.chordAudio;
    const frets = parseFrets(svg?.dataset.frets);
    const s = el.dataset.stroke;
    if (svg && s === 'D') strum(frets, svg.dataset.capo, { when: t });
    if (svg && s === 'U') strum(frets.map((f, n) => (n < 2 ? null : f)), svg.dataset.capo, { up: true, gain: 0.6, when: t });
    at(t, () => mode === 'strum' && slots.forEach((x) => x.classList.toggle('is-now', x === el)));
  };

  // Lookahead scheduler: every 25 ms, queue the steps for the next 100 ms
  const tick = () => {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05; // after a stall, do not play a burst
    for (; next < ctx.currentTime + 0.1; next += job.len()) {
      const j = job;
      if (step === j.count) return clearInterval(timer), at(next, () => job === j && stop());
      job.fire(next, step++);
    }
  };

  // Auto-scroll at SCROLL × bpm px/s. Pause after a manual touch. Stop at page end.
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
  const hold = () => (pauseUntil = performance.now() + 2000);
  addEventListener('touchstart', hold, { passive: true });
  addEventListener('wheel', hold, { passive: true });

  // Keep the screen on while playing (not in all browsers)
  const wake = () => navigator.wakeLock?.request('screen').then((l) => (lock = l), () => {});

  const show = () => {
    play.textContent = mode === 'beat' ? 'Stop' : 'Play';
    play.setAttribute('aria-pressed', mode === 'beat');
    hear?.setAttribute('aria-pressed', mode === 'strum');
    $('[data-bpm-value]').textContent = bpm();
    box.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.speed === speed));
  };

  // Start one mode. It stops the other mode first.
  const start = (m) => {
    stop();
    ctx = window.chordAudio?.context; // getter: read it in the tap handler
    if (!ctx) return;
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    mode = m;
    job = m === 'beat' ? { len: () => 60 / bpm(), fire: click } : { len: () => 30 / bpm(), fire: stroke, count: slots.length * 2 };
    next = ctx.currentTime + 0.05;
    step = 0;
    tick();
    timer = setInterval(tick, 25);
    if (m === 'beat') (last = 0), (raf = requestAnimationFrame(scroll)), wake();
    show();
  };

  function stop() {
    if (!mode) return;
    mode = null;
    clearInterval(timer);
    bus.disconnect(); // cut clicks that are already queued
    cancelAnimationFrame(raf);
    lock?.release().catch(() => {});
    lock = null;
    play.classList.remove('is-beat', 'is-accent');
    slots.forEach((x) => x.classList.remove('is-now'));
    show();
  }

  play.addEventListener('click', () => (mode === 'beat' ? stop() : start('beat')));
  hear?.addEventListener('click', () => (mode === 'strum' ? stop() : start('strum')));
  box.querySelectorAll('[data-speed]').forEach((b) =>
    b.addEventListener('click', () => {
      speed = b.dataset.speed;
      try {
        localStorage.setItem('speed', speed);
      } catch {}
      show(); // tempo and scroll read bpm() each step, so a running mode follows
    }),
  );
  document.addEventListener('visibilitychange', () => mode === 'beat' && !document.hidden && wake());
  addEventListener('pagehide', stop);
  show();
})();
