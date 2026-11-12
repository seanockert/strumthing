import { html } from 'hono/html';
import type { Child } from 'hono/jsx';

// bare: no nav and no page frame. The song page has its own back link.
type Props = { title: string; active?: 'songs' | 'chords'; bare?: boolean; children: Child };

export const Layout = ({ title, active, bare, children }: Props) => html`<!doctype html>${(
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="theme-color" content="#fff8ee" media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content="#1c1712" media="(prefers-color-scheme: dark)" />
      <title>{title === 'Chord Book' ? title : `${title} · Chord Book`}</title>
      {/* Home Screen app (CHD-10) */}
      <link rel="manifest" href="/manifest.webmanifest" />
      <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content="Chord Book" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <link rel="stylesheet" href="/styles.css" />
      <link rel="stylesheet" href="/app.css" />
      {/* Page scripts (modules) are added by each page */}
      <script src="/audio.js" defer></script>
      <script src="/pwa.js" defer></script>
    </head>
    <body>
      {!bare && (
        <nav class="nav inline-half">
          <a href="/" class="nav-link" aria-current={active === 'songs' ? 'page' : undefined}>
            Songs
          </a>
          <a href="/chords" class="nav-link" aria-current={active === 'chords' ? 'page' : undefined}>
            Chords
          </a>
        </nav>
      )}
      <main class={bare ? 'main-bare' : 'main stack-2x'}>{children}</main>
    </body>
  </html>
)}`;
