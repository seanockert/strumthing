import { html } from 'hono/html';
import type { Child } from 'hono/jsx';
import { Search } from './Icons';

// bare: no nav (song page has a back link). awake: keep the screen on (pwa.js).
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
      <script src="/audio.js" defer></script>
      <script src="/strings.js" defer></script>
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
          <a href="/#search" class="nav-link nav-search" data-search-toggle aria-label="Search songs" title="Search songs">
            <Search />
          </a>
        </nav>
      )}
      <main class={bare ? 'main-bare' : 'main stack-2x'}>{children}</main>
    </body>
  </html>
)}`;
