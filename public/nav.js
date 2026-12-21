let page;
let path = location.pathname;
let last = 0;
const depth = (p) => (p.startsWith('/songs/') ? 2 : 1);

async function start() {
  const { signal } = (page = new AbortController());
  const mods = await Promise.all([...document.querySelectorAll('script[data-page]')].map((s) => import(s.src)));
  if (signal.aborted) return;
  for (const m of mods) m.default(signal);
}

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
    return n === last && location.assign(url);
  }
  if (n !== last) return;
  history.scrollRestoration = 'manual';
  if (push) history.pushState({ from: location.pathname }, '', url);
  const d = depth(location.pathname) - depth(path);
  let done;
  const update = async () => {
    done = true;
    page.abort();
    path = location.pathname;
    document.title = doc.title;
    document.body.replaceWith(doc.body);
    dispatchEvent(new Event('pagechange'));
    await start();
    const target = !push || !location.hash ? null : document.getElementById(decodeURIComponent(location.hash.slice(1)));
    target ? target.scrollIntoView() : scrollTo(0, y);
  };
  try {
    const vt = document.startViewTransition({ update, types: d ? [d > 0 ? 'push' : 'pop'] : [] });
    vt.ready.catch(() => {});
    await vt.updateCallbackDone;
  } catch {
    if (!done) await update();
  }
}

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
