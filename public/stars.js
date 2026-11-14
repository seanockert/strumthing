// Star buttons ([data-star="slug"]) on the song list and song page.
// After a change it sends a "stars-change" event on document (song-list.js listens).
// Page script (nav.js): the click listener is set once, init shows the stars of each page.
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
  // One pop when it turns on (app.css)
  btn.classList.toggle('is-popping', btn.getAttribute('aria-pressed') === 'true');
  document.dispatchEvent(new Event('stars-change'));
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-star]');
  if (btn) toggleStar(btn);
});
document.addEventListener('animationend', (e) => e.target.classList?.remove('is-popping'));

export default (signal) => onShow(showStars, signal);
