// Chord library: "I know this" ticks.
import { KNOWN_KEY, getList, setList, onShow } from './store.js';

// Set aria-pressed on all "I know this" buttons from saved data.
function showKnown() {
  const known = getList(KNOWN_KEY);
  for (const btn of document.querySelectorAll('.known-toggle')) {
    btn.setAttribute('aria-pressed', String(known.includes(btn.dataset.chord)));
  }
}

function toggleKnown(btn) {
  const key = btn.dataset.chord;
  const on = btn.getAttribute('aria-pressed') !== 'true';
  const known = getList(KNOWN_KEY).filter((k) => k !== key);
  setList(KNOWN_KEY, on ? [...known, key] : known);
  btn.setAttribute('aria-pressed', String(on));
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.known-toggle');
  if (btn) toggleKnown(btn);
});

onShow(showKnown);
