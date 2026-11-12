// Song list: move starred songs to the Learning group, and back to their home group.
import { STAR_KEY, getList, onShow } from './store.js';

const items = [...document.querySelectorAll('.song-item')];
const learning = document.getElementById('grid-learning');

function showSongs() {
  if (!learning) return;
  const starred = getList(STAR_KEY);
  const slug = (item) => item.querySelector('[data-star]').dataset.star;
  // Home groups keep server order (level, then title).
  for (const item of items) if (!starred.includes(slug(item))) document.getElementById(item.dataset.home).append(item);
  learning.append(...starred.map((s) => items.find((i) => slug(i) === s)).filter(Boolean));
  for (const group of document.querySelectorAll('.song-group')) {
    group.hidden = group.querySelector('.song-grid').children.length === 0;
  }
}

document.addEventListener('stars-change', showSongs);
onShow(showSongs);
