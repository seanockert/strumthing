// Chord Book client script. Plain JS, no build step.
// Audio is in audio.js. This file has page features only.

// --- Known chords (localStorage) ---

const KNOWN_KEY = 'known-chords';

// Return the list of known chord keys. Bad or missing data gives [].
function getKnown() {
  try {
    const list = JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]');
    return Array.isArray(list) ? list.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

function setKnown(list) {
  try {
    localStorage.setItem(KNOWN_KEY, JSON.stringify([...new Set(list)]));
  } catch {
    // Storage full or blocked. Ignore.
  }
}

// Set aria-pressed on all "I know this" buttons from saved data.
function showKnown() {
  const known = getKnown();
  for (const btn of document.querySelectorAll('.known-toggle')) {
    btn.setAttribute('aria-pressed', String(known.includes(btn.dataset.chord)));
  }
}

function toggleKnown(btn) {
  const key = btn.dataset.chord;
  const on = btn.getAttribute('aria-pressed') !== 'true';
  const known = getKnown().filter((k) => k !== key);
  setKnown(on ? [...known, key] : known);
  btn.setAttribute('aria-pressed', String(on));
}

// --- Events ---

// One click listener for all features. Add more cases here.
document.addEventListener('click', (e) => {
  const known = e.target.closest('.known-toggle');
  if (known) toggleKnown(known);
});

// Script is deferred, so the DOM is ready.
showKnown();
// Back button can show a cached page. Sync it again.
window.addEventListener('pageshow', (e) => e.persisted && showKnown());
