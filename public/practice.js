// Song page practice: metronome, auto-scroll, wake lock.
// HTML: #practice-controls[data-bpm] with [data-play], [data-bpm-step], [data-bpm-value], [data-speed] (px/s).
(() => {
  const box = document.getElementById('practice-controls');
  if (!box) return;
  box.hidden = false;
  const $$ = (s) => box.querySelectorAll(s);
  const play = box.querySelector('[data-play]');
  const value = box.querySelector('[data-bpm-value]');
  let bpm = Number(box.dataset.bpm) || 80;
  let speed = Number(box.querySelector('[data-speed][aria-pressed="true"]')?.dataset.speed) || 0;
  let ctx, bus, timer, next, beat, raf, last, pos, lock, playing;
  let pauseUntil = 0;

  // Click: short beep. Beat 1 is higher and louder. Flash Play on the beat.
  const click = (t, accent) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.value = accent ? 1000 : 800;
    env.gain.setValueAtTime(accent ? 0.8 : 0.45, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(env).connect(bus);
    osc.start(t);
    osc.stop(t + 0.03);
    setTimeout(() => {
      if (!playing) return;
      play.classList.toggle('is-accent', accent);
      play.classList.add('is-beat');
      setTimeout(() => play.classList.remove('is-beat'), 120);
    }, (t - ctx.currentTime) * 1000);
  };

  // Lookahead scheduler: every 25 ms, queue the clicks for the next 100 ms
  const tick = () => {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05; // after a stall, do not play a burst
    for (; next < ctx.currentTime + 0.1; next += 60 / bpm, beat = (beat + 1) % 4) click(next, beat === 0);
  };

  // Auto-scroll at `speed` px/s. Pause after a manual touch. Stop at page end.
  const scroll = (now) => {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    if (!speed || now < pauseUntil) pos = null;
    else {
      if (pos == null || Math.abs(pos - scrollY) > 2) pos = scrollY; // user moved the page
      scrollTo(0, (pos += speed * dt));
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 1) return (raf = 0);
    }
    raf = requestAnimationFrame(scroll);
  };
  const startScroll = () => {
    cancelAnimationFrame(raf);
    last = 0;
    raf = requestAnimationFrame(scroll);
  };
  const hold = () => (pauseUntil = performance.now() + 2000);
  addEventListener('touchstart', hold, { passive: true });
  addEventListener('wheel', hold, { passive: true });

  // Keep the screen on while playing (not in all browsers)
  const wake = () => navigator.wakeLock?.request('screen').then((l) => (lock = l), () => {});

  const show = () => {
    play.textContent = playing ? 'Stop' : 'Play';
    play.setAttribute('aria-pressed', !!playing);
    value.textContent = bpm;
    $$('[data-bpm-step]').forEach((b) => (b.disabled = b.dataset.bpmStep < 0 ? bpm <= 40 : bpm >= 200));
    $$('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.speed) === speed));
  };

  const start = () => {
    ctx = window.chordAudio?.context; // getter: read it in the tap handler
    if (!ctx) return;
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    playing = true;
    next = ctx.currentTime + 0.05;
    beat = 0;
    tick();
    timer = setInterval(tick, 25);
    startScroll();
    wake();
    show();
  };

  const stop = () => {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    bus.disconnect(); // cut clicks that are already queued
    cancelAnimationFrame(raf);
    raf = 0;
    lock?.release().catch(() => {});
    lock = null;
    play.classList.remove('is-beat', 'is-accent');
    show();
  };

  play.addEventListener('click', () => (playing ? stop() : start()));
  $$('[data-bpm-step]').forEach((b) =>
    b.addEventListener('click', () => {
      bpm = Math.min(200, Math.max(40, bpm + Number(b.dataset.bpmStep)));
      show();
    }),
  );
  // Tap the active speed again to turn scroll off
  $$('[data-speed]').forEach((b) =>
    b.addEventListener('click', () => {
      speed = Number(b.dataset.speed) === speed ? 0 : Number(b.dataset.speed);
      if (playing && speed && !raf) startScroll();
      show();
    }),
  );
  document.addEventListener('visibilitychange', () => playing && !document.hidden && wake());
  addEventListener('pagehide', stop);
  show();
})();
