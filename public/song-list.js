// Song list: chord chips, "Songs I can play" filter, sort, Learning group (starred songs).
import { KNOWN_KEY, STAR_KEY, getList, onShow } from './store.js';

const FILTER_KEY = 'can-play-filter';

// Stored choice wins. Else on when 3+ chords are known.
function getFilter() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    if (saved) return saved === 'on';
  } catch {}
  return getList(KNOWN_KEY).length >= 3;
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
  const known = getList(KNOWN_KEY);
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

document.addEventListener('click', (e) => {
  const btn = e.target.closest('#can-play-toggle');
  if (btn) toggleFilter(btn);
});
document.addEventListener('stars-change', showSongs);

onShow(showSongs);
