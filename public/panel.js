import { get, set } from './store.js';

export default (signal) => {
  const panel = document.querySelector('.chord-panel');
  if (!panel) return;
  const cards = [...panel.querySelectorAll('[data-chord-card]')];
  const hideBtn = panel.querySelector('[data-hide]');
  hideBtn.hidden = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const pick = (key) => {
    if (!cards.some((c) => c.dataset.chordCard === key)) return;
    cards.forEach((c) => (c.hidden = c.dataset.chordCard !== key));
    panel.querySelectorAll('.panel-name').forEach((b) => b.setAttribute('aria-pressed', b.dataset.strum === key));
    const names = panel.querySelector('.panel-names');
    const on = names.querySelector('[aria-pressed="true"]').getBoundingClientRect();
    const box = names.getBoundingClientRect();
    names.scrollBy({
      left: on.left < box.left || on.right > box.right ? on.left - box.left - box.width / 3 : 0,
      top: on.top < box.top || on.bottom > box.bottom ? on.top - box.top - box.height / 3 : 0,
      behavior: still.matches ? 'auto' : 'smooth',
    });
  };
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-strum]');
      if (!b) return;
      pick(b.dataset.strum);
      if (b.closest('.panel-name')) return;
      b.classList.remove('is-tapped');
      void b.offsetWidth;
      b.classList.add('is-tapped');
    },
    { signal },
  );
  document.addEventListener('animationend', (e) => e.target.classList?.remove('is-tapped'), { signal });
  pick(cards[0]?.dataset.chordCard);

  const docked = matchMedia('(orientation: portrait), (max-width: 55.99rem)');
  const folded = () => panel.classList.contains('is-folded');
  const fold = (on) => {
    panel.classList.toggle('is-folded', on);
    hideBtn.setAttribute('aria-expanded', !on);
    hideBtn.setAttribute('aria-label', on ? 'Show chord tools' : 'Hide chord tools');
    set('panel-folded', on ? '1' : '');
  };
  const animateFold = (on) => {
    if (on === folded()) return;
    if (still.matches || !document.startViewTransition) return fold(on);
    document.startViewTransition(() => {
      panel.style.transform = '';
      fold(on);
    });
  };

  let drag = null;
  let dragged = false;
  panel.addEventListener('pointerdown', (e) => {
    if (!docked.matches || e.button > 0) return;
    if (e.target.closest('button:not([data-hide]), svg, .panel-names, [popover]')) return;
    drag = { id: e.pointerId, y: e.clientY, dy: 0 };
    dragged = false;
  });
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dy = e.clientY - drag.y;
      if (Math.abs(drag.dy) > 8) dragged = true;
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
  fold(get('panel-folded') === '1');

  window.chordPanel = { pick };
};
