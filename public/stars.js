// Star buttons ([data-star="slug"]) on the song list and song page.
// After a change it sends a "stars-change" event on document (song-list.js listens).
import { STAR_KEY, getList, setList, onShow } from './store.js';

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
  document.dispatchEvent(new Event('stars-change'));
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-star]');
  if (btn) toggleStar(btn);
});

onShow(showStars);
