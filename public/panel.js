// Song page chord panel: show the picked chord, flash tapped chords, fold / open.
// API: window.chordPanel = { pick(key) }. practice.js calls it in play-along. Page script (nav.js).
export default (signal) => {
  const panel = document.querySelector('.chord-panel');
  if (!panel) return;
  const cards = [...panel.querySelectorAll('[data-chord-card]')];
  const hideBtn = panel.querySelector('[data-hide]');
  hideBtn.hidden = false;

  // Show the chord's card and press its panel name. audio.js strums it.
  const pick = (key) => {
    if (!cards.some((c) => c.dataset.chordCard === key)) return;
    cards.forEach((c) => (c.hidden = c.dataset.chordCard !== key));
    panel.querySelectorAll('.panel-name').forEach((b) => b.setAttribute('aria-pressed', b.dataset.strum === key));
  };
  // Lyric and bar chords flash once. Only the panel keeps a selection.
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-strum]');
      if (!b) return;
      pick(b.dataset.strum);
      if (b.closest('.panel-name')) return;
      b.classList.remove('is-tapped');
      void b.offsetWidth; // restart the animation
      b.classList.add('is-tapped');
    },
    { signal },
  );
  document.addEventListener('animationend', (e) => e.target.classList?.remove('is-tapped'), { signal });
  pick(cards[0]?.dataset.chordCard);

  // Fold / open the docked panel (portrait or narrow). Folded: chord names and Play only. Saved.
  // Tap the handle, or swipe the handle or panel background: down folds, up opens.
  const docked = matchMedia('(orientation: portrait), (max-width: 55.99rem)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const folded = () => panel.classList.contains('is-folded');
  const fold = (on) => {
    panel.classList.toggle('is-folded', on);
    hideBtn.setAttribute('aria-expanded', !on);
    hideBtn.setAttribute('aria-label', on ? 'Show chord tools' : 'Hide chord tools');
    try {
      localStorage.setItem('panel-folded', on ? '1' : '');
    } catch {}
  };
  // The panel morphs from its old size to the new one (app.css: view-transition-name).
  const animateFold = (on) => {
    if (on === folded()) return;
    if (still.matches || !document.startViewTransition) return fold(on);
    document.startViewTransition(() => {
      panel.style.transform = '';
      fold(on);
    });
  };

  let drag = null; // { id, y, dy }
  let dragged = false; // the last press was a drag, not a tap
  panel.addEventListener('pointerdown', (e) => {
    if (!docked.matches || e.button > 0) return;
    if (e.target.closest('button:not([data-hide]), svg, .panel-names')) return;
    drag = { id: e.pointerId, y: e.clientY, dy: 0 };
    dragged = false;
  });
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dy = e.clientY - drag.y;
      if (Math.abs(drag.dy) > 8) dragged = true;
      // Follow the finger the way that changes the panel. Resist the other way.
      const changes = drag.dy > 0 !== folded();
      panel.style.transition = 'none';
      panel.style.transform = `translateY(${drag.dy * (changes ? 0.6 : 0.15)}px)`;
    },
    { signal },
  );
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dy } = drag;
    drag = null;
    if (dy > 40) animateFold(true);
    else if (dy < -30) animateFold(false);
    panel.style.transition = '';
    panel.style.transform = '';
  };
  document.addEventListener('pointerup', endDrag, { signal });
  document.addEventListener('pointercancel', endDrag, { signal });
  hideBtn.addEventListener('click', () => {
    if (!dragged) animateFold(!folded());
    dragged = false;
  });
  fold(localStorage.getItem('panel-folded') === '1');

  window.chordPanel = { pick };
};
