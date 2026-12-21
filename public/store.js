
export const get = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const set = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};

export const STAR_KEY = 'starred-songs';

export function getList(key) {
  try {
    const list = JSON.parse(get(key) || '[]');
    return Array.isArray(list) ? list.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

export const setList = (key, list) => set(key, JSON.stringify([...new Set(list)]));

try {
  localStorage.removeItem('known-chords');
  localStorage.removeItem('can-play-filter');
} catch {}

export function onShow(fn, signal) {
  fn();
  window.addEventListener('pageshow', (e) => e.persisted && fn(), { signal });
}
