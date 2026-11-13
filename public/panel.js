// Song page chord panel: show the picked chord, flash tapped chords, Hide / Show.
// API: window.chordPanel = { pick(key) }. practice.js calls it in play-along.
(() => {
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
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-strum]');
    if (!b) return;
    pick(b.dataset.strum);
    if (b.closest('.panel-name')) return;
    b.classList.remove('is-tapped');
    void b.offsetWidth; // restart the animation
    b.classList.add('is-tapped');
  });
  document.addEventListener('animationend', (e) => e.target.classList?.remove('is-tapped'));
  pick(cards[0]?.dataset.chordCard);

  // Hide / Show the diagram and tools (portrait only). Saved.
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

  window.chordPanel = { pick };
})();
