import { html } from 'hono/html';
import type { Child } from 'hono/jsx';

// Page slide like iOS: into a song = push (in from the right), back to a tab = pop. Tab to tab = fade (app.css).
// Inline in <head>: pagereveal fires before the first paint, so a deferred script is too late.
// The new page reads the last path from sessionStorage. Depth: tabs = 1, /songs/x = 2.
const SLIDE = `{
  const depth = (p) => (p.startsWith('/songs/') ? 2 : 1);
  const leave = () => sessionStorage.setItem('from', location.pathname);
  addEventListener('pageswap', leave);
  addEventListener('pagehide', leave);
  addEventListener('pagereveal', (e) => {
    const from = sessionStorage.getItem('from');
    if (!e.viewTransition || !from || from === location.pathname) return;
    const d = depth(location.pathname) - depth(from);
    if (d) e.viewTransition.types.add(d > 0 ? 'push' : 'pop');
  });
}`;

// bare: no nav or page frame (song page has its own back link).
// awake: keep the screen on while the page shows (pwa.js).
type Props = { title: string; active?: 'songs' | 'chords' | 'tuner'; bare?: boolean; awake?: boolean; children: Child };

export const Layout = ({ title, active, bare, awake, children }: Props) => html`<!doctype html>${(
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
      <meta name="theme-color" content="#fff8ee" media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content="#1c1712" media="(prefers-color-scheme: dark)" />
      <title>{title === 'Strumthing' ? title : `${title} · Strumthing`}</title>
      <link rel="manifest" href="/manifest.webmanifest" />
      <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content="Strumthing" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
      <link rel="stylesheet" href="/app.css" />
      <script dangerouslySetInnerHTML={{ __html: SLIDE }} />
      <script src="/audio.js" defer></script>
      <script src="/pwa.js" defer></script>
      <script type="module" src="/nav.js"></script>
    </head>
    <body data-awake={awake ? '' : undefined}>
      {!bare && (
        <nav class="nav inline-none">
          <a href="/" class="nav-link" aria-current={active === 'songs' ? 'page' : undefined}>
            Songs
          </a>
          <a href="/chords" class="nav-link" aria-current={active === 'chords' ? 'page' : undefined}>
            Chords
          </a>
          <a href="/tuner" class="nav-link" aria-current={active === 'tuner' ? 'page' : undefined}>
            Tuner
          </a>
        </nav>
      )}
      <main class={bare ? 'main-bare' : 'main stack-2x'}>{children}</main>
    </body>
  </html>
)}`;
