// In-app links: fetch the page and swap the body, no full page load. The audio context lives on, so a tap
// on a link unlocks audio for the next page (iOS needs a tap, a swipe does not count).
// Page scripts (<script data-page>) export init(signal). signal aborts when the page goes.
// history.state: { from: path of the page before, y: scroll position to restore }.
let page;
let path = location.pathname; // page on show. Back or forward to the same path is a jump in the page.
let last = 0; // number of the newest page change. Only it may show its page.
const depth = (p) => (p.startsWith('/songs/') ? 2 : 1); // tabs = 1, a song = 2

// Keep this page's signal: a fast second page change can replace page during the await.
async function start() {
  const { signal } = (page = new AbortController());
  const mods = await Promise.all([...document.querySelectorAll('script[data-page]')].map((s) => import(s.src)));
  if (signal.aborted) return; // the page went: do not start its scripts on the next page
  for (const m of mods) m.default(signal);
}

// Fetch starts on pointerdown, so the page is often here by the click
let pre;
const load = (url) => {
  if (pre?.url !== url) {
    const text = fetch(url).then((res) => {
      if (!res.ok || !res.headers.get('content-type')?.includes('text/html')) throw 0;
      return res.text();
    });
    text.catch(() => {});
    pre = { url, text };
  }
  return pre.text;
};

async function go(url, push, y = 0) {
  const n = ++last;
  let doc;
  try {
    const text = await load(url);
    pre = null;
    doc = new DOMParser().parseFromString(text, 'text/html');
  } catch {
    pre = null;
    return n === last && location.assign(url); // offline with no cache, or not a page
  }
  if (n !== last) return; // a newer tap: its page shows
  history.scrollRestoration = 'manual'; // go() puts the scroll back. Not before: a reload keeps it.
  if (push) history.pushState({ from: location.pathname }, '', url);
  const d = depth(location.pathname) - depth(path);
  let done;
  const update = async () => {
    done = true;
    page.abort();
    path = location.pathname;
    document.title = doc.title;
    document.body.replaceWith(doc.body); // its scripts do not run: start() runs the page scripts
    dispatchEvent(new Event('pagechange')); // pwa.js: screen wake lock
    await start(); // first: page scripts can change the height (song-list.js)
    const target = !push || !location.hash ? null : document.getElementById(decodeURIComponent(location.hash.slice(1)));
    target ? target.scrollIntoView() : scrollTo(0, y);
  };
  // Slide like iOS (app.css): into a song = push, back to a tab = pop, tab to tab = fade.
  // Old browsers: no startViewTransition, or it throws on the types form. Then no animation.
  try {
    const vt = document.startViewTransition({ update, types: d ? [d > 0 ? 'push' : 'pop'] : [] });
    vt.ready.catch(() => {}); // a fast next page change skips this animation: not an error
    await vt.updateCallbackDone;
  } catch {
    if (!done) await update();
  }
}

// In-app page link of event e, or null
const linkOf = (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  if (a.target || a.hasAttribute('download')) return null;
  const url = new URL(a.href);
  if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return null;
  return url;
};

document.addEventListener('pointerdown', (e) => {
  const url = linkOf(e);
  if (url) load(url.href);
});
document.addEventListener('click', (e) => {
  const url = linkOf(e);
  if (!url) return;
  e.preventDefault();
  history.replaceState({ ...history.state, y: scrollY }, '');
  go(url.href, true);
});
addEventListener('popstate', (e) => location.pathname !== path && go(location.href, false, e.state?.y));
start();
