import { html } from 'hono/html';
import type { Child } from 'hono/jsx';

type Props = { title: string; active?: 'songs' | 'chords'; children: Child };

export const Layout = ({ title, active, children }: Props) => html`<!doctype html>${(
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="theme-color" content="#fff8ee" media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content="#1c1712" media="(prefers-color-scheme: dark)" />
      <title>{title === 'Chord Book' ? title : `${title} · Chord Book`}</title>
      <link rel="stylesheet" href="/styles.css" />
      <link rel="stylesheet" href="/app.css" />
      <script src="/audio.js" defer></script>
      <script src="/app.js" defer></script>
    </head>
    <body>
      <nav class="nav inline-half">
        <a href="/" class="nav-link" aria-current={active === 'songs' ? 'page' : undefined}>
          Songs
        </a>
        <a href="/chords" class="nav-link" aria-current={active === 'chords' ? 'page' : undefined}>
          Chords
        </a>
      </nav>
      <main class="main stack-2x">{children}</main>
    </body>
  </html>
)}`;
