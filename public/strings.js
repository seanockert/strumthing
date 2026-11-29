// Taps on chord diagrams. Sound: audio.js (load it first).
// - .string-hit[data-string=n] in svg[data-frets]: pluck string n. Hold and swipe to pluck each string the pointer crosses.
// - [data-strum=G]: strum the first svg[data-chord=G] on the page.
// - Any other part of svg[data-frets]: strum it.
// svg attrs: data-frets="x,3,2,0,1,0" (low E to high E, x = muted), data-capo (optional), data-chord.
// Strings flash and bend on a pluck.

(() => {
  const { strum, pluck, noteFor, parseFrets, GAP } = window.chordAudio;

  // A swipe cannot start audio on iOS. After a silent swipe, ask for a tap. audio.js removes the hint.
  const hint = () => {
    if (window.chordAudio.context.state === 'running' || document.querySelector('.sound-hint')) return;
    const el = document.createElement('div');
    el.className = 'sound-hint';
    el.setAttribute('role', 'status');
    el.textContent = 'Tap to turn on sound';
    document.body.append(el);
    setTimeout(() => el.remove(), 4000);
  };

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

})();
