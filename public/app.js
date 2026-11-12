// Chord Book client script. Plain JS, no build step.
// Audio is in audio.js. This file has page features only.

// --- Saved lists (localStorage) ---

const KNOWN_KEY = 'known-chords';
const STAR_KEY = 'starred-songs'; // song slugs, newest star first

// Return a saved string list. Bad or missing data gives [].
function getList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(list) ? list.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

function setList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify([...new Set(list)]));
  } catch {
    // Storage full or blocked. Ignore.
  }
}

const getKnown = () => getList(KNOWN_KEY);
const setKnown = (list) => setList(KNOWN_KEY, list);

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

// item = .song-item (card link + star button)
function unknownCount(item, known) {
  return item.querySelector('.song-card').dataset.chords.split(' ').filter((c) => c && !known.includes(c)).length;
}

// Sort by level, then unknown chords, then title (server order).
function sortCards(grid, known) {
  const rank = (item) => [Number(item.querySelector('.song-card').dataset.level), unknownCount(item, known), item.querySelector('h3').textContent];
  const byRank = (a, b) => {
    const [la, ua, ta] = rank(a);
    const [lb, ub, tb] = rank(b);
    return la - lb || ua - ub || ta.localeCompare(tb);
  };
  grid.append(...[...grid.children].sort(byRank));
}

// Mark chips, move starred songs to Learning, sort, filter. Hide empty groups and show the empty message.
function showSongs() {
  const toggle = document.getElementById('can-play-toggle');
  if (!toggle) return;
  const known = getKnown();
  const starred = getList(STAR_KEY);
  const on = getFilter();
  const learning = document.getElementById('grid-learning');
  for (const item of document.querySelectorAll('.song-item')) {
    if (!starred.includes(item.querySelector('[data-star]').dataset.star)) document.getElementById(item.dataset.home).append(item);
  }
  learning.append(...starred.map((s) => document.querySelector(`[data-star="${CSS.escape(s)}"]`)?.parentElement).filter(Boolean));
  toggle.hidden = false;
  toggle.setAttribute('aria-pressed', String(on));

  for (const chip of document.querySelectorAll('.song-card .chip')) {
    chip.classList.toggle('is-known', known.includes(chip.dataset.chord));
  }
  let shown = 0;
  for (const group of document.querySelectorAll('.song-group')) {
    const grid = group.querySelector('.song-grid');
    if (grid !== learning) sortCards(grid, known);
    let count = 0;
    for (const card of grid.children) {
      card.hidden = grid !== learning && on && unknownCount(card, known) > 0;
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

// --- Stars ---

function showStars() {
  const starred = getList(STAR_KEY);
  for (const btn of document.querySelectorAll('[data-star]')) {
    btn.hidden = false;
    btn.setAttribute('aria-pressed', String(starred.includes(btn.dataset.star)));
  }
}

function toggleStar(btn) {
  const slug = btn.dataset.star;
  const rest = getList(STAR_KEY).filter((s) => s !== slug);
  setList(STAR_KEY, btn.getAttribute('aria-pressed') === 'true' ? rest : [slug, ...rest]);
  showStars();
  showSongs();
}

// --- Events ---

// One click listener for all features. Add more cases here.
document.addEventListener('click', (e) => {
  const known = e.target.closest('.known-toggle');
  if (known) toggleKnown(known);
  const filter = e.target.closest('#can-play-toggle');
  if (filter) toggleFilter(filter);
  const star = e.target.closest('[data-star]');
  if (star) toggleStar(star);
});

function showAll() {
  showKnown();
  showStars();
  showSongs();
}

// Script is deferred, so the DOM is ready.
showAll();
// Back button can show a cached page. Sync it again.
window.addEventListener('pageshow', (e) => e.persisted && showAll());
