// In-app links: fetch the page and swap the body, no full page load. The audio context lives on, so a tap
// on a link unlocks audio for the next page (iOS needs a tap, a swipe does not count).
// Page scripts: <script type="module" data-page src>. Each exports init(signal). The router calls it for
// each page. The signal aborts when the page goes: remove document and window listeners, stop audio.
// history.state: { from: path of the page before, y: scroll position to restore }.
let page;
let path = location.pathname; // page on show. Back or forward to the same path is a jump in the page.

async function start() {
  page = new AbortController();
  for (const s of document.querySelectorAll('script[data-page]')) (await import(s.src)).default(page.signal);
}

// Show url. push: a new history entry (link), else back or forward (y = scroll position).
async function go(url, push, y = 0) {
  let doc;
  try {
    const res = await fetch(url);
    if (!res.ok || !res.headers.get('content-type')?.includes('text/html')) throw 0;
    doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  } catch {
    return location.assign(url); // offline with no cache, or not a page
  }
  history.scrollRestoration = 'manual'; // go() puts the scroll back. Not before: a reload keeps it.
  if (push) history.pushState({ from: location.pathname }, '', url);
  page.abort();
  path = location.pathname;
  document.title = doc.title;
  document.body.replaceWith(doc.body); // its scripts do not run: start() runs the page scripts
  await start(); // first: page scripts can change the height (song-list.js)
  const target = !push || !location.hash ? null : document.getElementById(decodeURIComponent(location.hash.slice(1)));
  target ? target.scrollIntoView() : scrollTo(0, y);
}

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.target || a.hasAttribute('download')) return;
  const url = new URL(a.href);
  // Other sites and jumps in this page: the browser does it
  if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
  e.preventDefault();
  history.replaceState({ ...history.state, y: scrollY }, '');
  go(url.href, true);
});
addEventListener('popstate', (e) => location.pathname !== path && go(location.href, false, e.state?.y));
start();
