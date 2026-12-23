import { get, set } from './store.js';

export default (signal) => {
  const panel = document.querySelector('.chord-panel');
  const box = panel?.querySelector('.practice');
  if (!box) return;
  const play = panel.querySelector('[data-play]');
  const halt = panel.querySelector('[data-stop]');
  const loopBtn = panel.querySelector('[data-loop]');
  const hear = box.querySelector('[data-hear]');
  const label = play.querySelector('[data-play-label]');
  box.hidden = false;

  const slots = [...box.querySelectorAll('.strum [data-slot]')];
  const bars = [];
  const spans = new Map();
  let prev;
  for (const el of document.querySelectorAll('[data-bar], .lyric-line[data-timing], [data-tab]')) {
    const first = bars.length;
    if (el.dataset.tab) {
      const keys = el.dataset.chords.split(' ').filter(Boolean);
      const parts = (keys.length ? keys : [undefined]).map((key) => ({ key, el }));
      bars.push(Object.assign(parts, { notes: JSON.parse(el.dataset.tab) }));
    } else if (el.dataset.timing) {
      const timing = JSON.parse(el.dataset.timing);
      for (const bar of timing)
        bars.push(
          bar.map(([key, k]) => {
            const c = document.querySelector(`[data-change="${k}"]`);
            // A bar can go on into the next line. A held chord can be in the line before.
            const ahead = c && el.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING;
            return (prev = ahead
              ? { key, el: c, lines: [c.closest('.lyric-line')] }
              : { key, el: prev?.key === key ? prev.el : null, lines: [el] });
          }),
        );
      const last = bars.at(-1);
      if (!timing.length && last && !last.some((p) => p.lines?.includes(el))) (last.at(-1).lines ??= []).push(el);
      continue;
    } else {
      bars.push((el.dataset.strum ? [el] : [...el.children]).map((c) => ({ key: c.dataset.strum, el: c })));
    }
    spans.set(el, [first, bars.length]);
  }
  bars.forEach((parts, i) =>
    parts.forEach((p) => p.lines?.forEach((l) => spans.set(l, [spans.get(l)?.[0] ?? i, i + 1]))),
  );
  const SOFT_CLICK = 0.3;
  const capo = Number(box.dataset.capo) || 0;
  const base = Number(box.dataset.bpm) || 80;
  const [beats, eighths] = { '3/4': [3, 2], '6/8': [2, 3] }[box.dataset.time] || [4, 2];
  const perBar = beats * eighths;
  let speed = get('speed') === 'normal' ? 'normal' : 'slow';
  let sound = get('sound') === 'click' ? 'click' : 'chords';
  let ctx, bus, timer, next, step, job, mode, row, from, cur, lead, bar, once, range;
  let paused = null;
  let loop = false;
  let lit = [];
  let fill;
  let pauseUntil = 0;
  const bpm = () => (speed === 'slow' ? Math.round(base * 0.7) : base);
  const eighth = () => 60 / bpm() / eighths;
  const at = (t, fn) => setTimeout(fn, Math.max(0, (t - ctx.currentTime) * 1000));

  const click = (t, i, gain = 1) => {
    const accent = i % beats === 0;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.value = accent ? 1000 : 800;
    env.gain.setValueAtTime(gain * (accent ? 0.8 : 0.45), t);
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

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const unlight = () => lit.splice(0).forEach((x) => x.classList.remove('is-now'));
  const light = ({ key, el, lines = [] }, sec) => {
    unlight();
    lit = [el, ...lines].filter(Boolean);
    lit.forEach((x) => x.classList.add('is-now'));
    fill?.cancel();
    fill = el && !still.matches ? el.animate({ backgroundSize: ['0% 100%', '100% 100%'] }, sec * 1000) : null;
    window.chordPanel?.pick(key);
    const r = lines[0] || el.closest('.bars, .tab');
    if (r === row) return;
    row = r;
    if (performance.now() < pauseUntil) return;
    scrollTo({ top: scrollY + r.getBoundingClientRect().top - innerHeight / 4, behavior: 'smooth' });
  };

  const songStep = (t, i) => {
    const j = i - lead;
    if (i % eighths === 0) click(t, (j < 0 ? i : j) / eighths, j >= 0 && sound === 'chords' ? SOFT_CLICK : 1);
    if (j < 0) return;
    const k = j % perBar;
    if (k === 0 && j > 0) {
      if (loop && !(range && bar >= range[0] && bar < range[1])) range = [bar, bar + 1];
      bar = loop && bar + 1 >= range[1] ? range[0] : bar + 1;
    }
    const b = bar;
    const parts = bars[b];
    const n = (s) => Math.floor((s * parts.length) / perBar);
    const p = parts[n(k)];
    const { pluck, noteFor } = window.chordAudio;
    if (parts.notes) {
      if (k === 0) nowSlot(t, null, 'song');
      parts.notes.forEach(([pos, str, f], q) => {
        const x = pos * perBar;
        if (Math.floor(x) !== k) return;
        const when = t + (x - k) * eighth();
        const note = noteFor(str, f, capo);
        if (sound === 'chords' && note != null) pluck(note, when, 0.8, str);
        const hit = parts[0].el.querySelector(`[data-note="${q}"]`);
        at(when, () => mode === 'song' && hit && (hit.classList.remove('is-hit'), void hit.offsetWidth, hit.classList.add('is-hit')));
      });
    } else {
      const el = slots[k % slots.length];
      if (el) nowSlot(t, el, 'song');
      if (el && sound === 'chords') stroke(t, el.dataset.stroke, svgFor(p.key));
    }
    const sec = (parts.notes ? perBar : perBar / parts.length) * eighth();
    const change = n(k) !== n(k - 1);
    if (k === 0) at(t, () => mode === 'song' && ((cur = b), light(p, sec)));
    else if (change) at(t, () => mode === 'song' && (parts.notes ? window.chordPanel?.pick(p.key) : light(p, sec)));
  };

  const songDone = (i) => {
    const j = i - lead;
    return j > 0 && j % perBar === 0 && (once ? bar + 1 >= range[1] : !loop && bar + 1 >= bars.length);
  };

  const tick = () => {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    for (; next < ctx.currentTime + 0.1; next += job.len()) {
      const j = job;
      if (j.done(step)) return clearInterval(timer), at(next, () => job === j && ((paused = once ? from : null), stop()));
      job.fire(next, step++);
    }
  };

  const hold = (e) => panel.contains(e.target) || (pauseUntil = performance.now() + 2000);
  addEventListener('touchstart', hold, { passive: true, signal });
  addEventListener('wheel', hold, { passive: true, signal });

  const show = () => {
    document.documentElement.classList.toggle('is-playing', mode === 'song' || paused != null);
    label.textContent = mode === 'song' ? 'Pause' : 'Play';
    halt.hidden = paused == null || mode === 'song';
    loopBtn.setAttribute('aria-pressed', loop);
    play.setAttribute('aria-pressed', mode === 'song');
    hear.setAttribute('aria-pressed', mode === 'strum');
    box.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.speed === speed));
    box.querySelectorAll('[data-sound]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sound === sound));
  };

  const start = (m, pick) => {
    if (m === 'song') {
      if (pick) range = pick;
      once = !!pick && !loop && !(mode === 'song' && !once);
      from = bar = cur = pick ? pick[0] : (paused ?? 0);
      lead = pick || paused != null ? 0 : 2 * eighths;
      paused = null;
    }
    stop();
    ctx = window.chordAudio?.context;
    if (!ctx) return;
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    mode = m;
    job = {
      strum: { len: eighth, fire: preview, done: (i) => i === slots.length * 2 },
      song: { len: eighth, fire: songStep, done: songDone },
    }[m];
    next = ctx.currentTime + 0.05;
    step = 0;
    tick();
    timer = setInterval(tick, 25);
    show();
  };

  function stop() {
    if (!mode) return;
    mode = row = null;
    clearInterval(timer);
    bus.disconnect();
    window.chordAudio.cancel();
    play.classList.remove('is-beat', 'is-accent');
    slots.forEach((x) => x.classList.remove('is-now'));
    if (paused != null) fill?.pause();
    else fill?.cancel(), unlight();
    show();
  }

  const pause = () => ((paused = lit.length ? cur : null), stop());
  const toggle = () => (mode === 'song' ? pause() : start('song'));
  play.addEventListener('click', toggle);
  halt.addEventListener('click', () => {
    paused = range = null;
    fill?.cancel();
    unlight();
    show();
  });
  const space = (e) => e.code === 'Space' && !e.target.closest('input, textarea, select, [contenteditable], dialog');
  addEventListener('keydown', (e) => space(e) && (e.preventDefault(), e.repeat || toggle()), { signal });
  addEventListener('keyup', (e) => space(e) && e.preventDefault(), { signal });
  loopBtn.addEventListener('click', () => {
    loop = !loop;
    show();
  });
  addEventListener(
    'click',
    (e) => {
      const el = !e.target.closest('button') && e.target.closest('[data-tab], .lyric-line[data-timing]');
      if (spans.has(el)) start('song', spans.get(el));
    },
    { signal },
  );
  hear.addEventListener('click', () => (mode === 'strum' ? stop() : start('strum')));
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-speed], [data-sound]');
    if (!b) return;
    if (b.dataset.speed) set('speed', (speed = b.dataset.speed));
    if (b.dataset.sound) set('sound', (sound = b.dataset.sound));
    show();
  });
  const sheet = box.querySelector('.options');
  box.querySelector('[data-options]').addEventListener('click', () => sheet.showModal());
  sheet.addEventListener('click', (e) => e.target === sheet && sheet.close());
  addEventListener('pagehide', stop, { signal });
  signal.addEventListener('abort', stop);
  show();
};
