// Saved string lists in localStorage. Shared by song-list.js and stars.js.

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

// Cleanup: "I know this" ticks and the "Songs I can play" filter are gone (CHD-24).
// Remove their old saved data. Safe to delete these lines after 2027-01.
try {
  localStorage.removeItem('known-chords');
  localStorage.removeItem('can-play-filter');
} catch {}

// Run fn now, and again when the back button shows a cached page, until signal aborts.
export function onShow(fn, signal) {
  fn();
  window.addEventListener('pageshow', (e) => e.persisted && fn(), { signal });
}
