// Starred songs go to the Learning group. Search hides songs that do not match.
import { STAR_KEY, getList, onShow } from './store.js';

export default (signal) => {
  const items = [...document.querySelectorAll('.song-item')];
  const learning = document.getElementById('grid-learning');
  const search = document.getElementById('search');
  const input = search?.querySelector('input');
  const empty = document.querySelector('.search-empty');
  if (!learning || !input) return;
  const slug = (item) => item.querySelector('[data-star]').dataset.star;

  const showSongs = () => {
    const starred = getList(STAR_KEY);
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    for (const item of items) {
      if (!starred.includes(slug(item))) document.getElementById(item.dataset.home).append(item);
      item.hidden = !words.every((w) => item.dataset.search.includes(w));
    }
    learning.append(...starred.map((s) => items.find((i) => slug(i) === s)).filter(Boolean));
    for (const group of document.querySelectorAll('.song-group')) {
      group.hidden = !group.querySelector('.song-item:not([hidden])');
    }
    empty.hidden = items.some((i) => !i.hidden);
  };

  // ?q= keeps the search term until Esc or a tap on a song
  const keep = (q) => history.replaceState(history.state, '', q ? `/?q=${encodeURIComponent(q)}` : '/');
  const open = (on) => {
    search.hidden = !on;
    if (on) input.focus();
    else if (input.value) (input.value = ''), showSongs(), keep('');
  };

  let wait;
  input.addEventListener('input', () => {
    clearTimeout(wait);
    wait = setTimeout(() => (showSongs(), keep(input.value.trim())), 150);
  });
  document.addEventListener('click', (e) => e.target.closest?.('.song-card') && keep(''), { signal });
  input.addEventListener('keydown', (e) => e.key === 'Escape' && open(false));
  document.querySelector('[data-search-toggle]')?.addEventListener(
    'click',
    (e) => {
      e.preventDefault();
      open(search.hidden);
    },
    { signal },
  );
  const q = new URLSearchParams(location.search).get('q');
  if (q) (input.value = q), open(true);
  else if (location.hash === '#search') keep(''), open(true);
  document.addEventListener('stars-change', showSongs, { signal });
  onShow(showSongs, signal);
};
