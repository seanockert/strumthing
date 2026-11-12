// Saved string lists in localStorage. Shared by chords-page.js, song-list.js and stars.js.

export const KNOWN_KEY = 'known-chords';
export const STAR_KEY = 'starred-songs'; // song slugs, newest star first

// Return a saved string list. Bad or missing data gives [].
export function getList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(list) ? list.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

export function setList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify([...new Set(list)]));
  } catch {
    // Storage full or blocked. Ignore.
  }
}

// Run fn now, and again when the back button shows a cached page.
export function onShow(fn) {
  fn();
  window.addEventListener('pageshow', (e) => e.persisted && fn());
}
