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

// --- Song list ---

const FILTER_KEY = 'can-play-filter';

// Stored choice wins. Else on when 3+ chords are known.
function getFilter() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    if (saved) return saved === 'on';
  } catch {}
  return getKnown().length >= 3;
}

function unknownCount(card, known) {
  return card.dataset.chords.split(' ').filter((c) => c && !known.includes(c)).length;
}

// Sort by level, then unknown chords, then title (server order).
function sortCards(grid, known) {
  const rank = (card) => [Number(card.dataset.level), unknownCount(card, known), card.querySelector('h3').textContent];
  const byRank = (a, b) => {
    const [la, ua, ta] = rank(a);
    const [lb, ub, tb] = rank(b);
    return la - lb || ua - ub || ta.localeCompare(tb);
  };
  grid.append(...[...grid.children].sort(byRank));
}

// Mark chips, sort, filter. Hide empty groups and show the empty message.
function showSongs() {
  const toggle = document.getElementById('can-play-toggle');
  if (!toggle) return;
  const known = getKnown();
  const on = getFilter();
  toggle.hidden = false;
  toggle.setAttribute('aria-pressed', String(on));

  for (const chip of document.querySelectorAll('.song-card .chip')) {
    chip.classList.toggle('is-known', known.includes(chip.dataset.chord));
  }
  let shown = 0;
  for (const group of document.querySelectorAll('.song-group')) {
    const grid = group.querySelector('.song-grid');
    sortCards(grid, known);
    let count = 0;
    for (const card of grid.children) {
      card.hidden = on && unknownCount(card, known) > 0;
      if (!card.hidden) count++;
    }
    group.hidden = count === 0;
    shown += count;
  }
  document.querySelector('.song-empty').hidden = shown > 0;
}

function toggleFilter(btn) {
  const on = btn.getAttribute('aria-pressed') !== 'true';
  try {
    localStorage.setItem(FILTER_KEY, on ? 'on' : 'off');
  } catch {}
  showSongs();
}

// --- Events ---

// One click listener for all features. Add more cases here.
document.addEventListener('click', (e) => {
  const known = e.target.closest('.known-toggle');
  if (known) toggleKnown(known);
  const filter = e.target.closest('#can-play-toggle');
  if (filter) toggleFilter(filter);
});

function showAll() {
  showKnown();
  showSongs();
}

// Script is deferred, so the DOM is ready.
showAll();
// Back button can show a cached page. Sync it again.
window.addEventListener('pageshow', (e) => e.persisted && showAll());
