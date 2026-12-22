import type { Child } from 'hono/jsx';

// Most shapes are from Lucide. ISC License, Copyright (c) Lucide Contributors.
const Icon = ({ solid, class: cls = '', children }: { solid?: boolean; class?: string; children: Child }) => (
  <svg class={`icon ${solid ? 'icon-solid' : ''} ${cls}`.trim()} viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const Back = () => (
  <Icon>
    <path d="m15 18-6-6 6-6" />
  </Icon>
);

export const Search = () => (
  <Icon>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Icon>
);

export const Star = () => (
  <Icon>
    <path d="m12 2.5 2.94 5.95 6.56.95-4.75 4.63 1.12 6.54L12 17.48l-5.87 3.09 1.12-6.54L2.5 9.4l6.56-.95z" />
  </Icon>
);

export const Headphones = () => (
  <Icon>
    <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
  </Icon>
);

export const Play = () => (
  <Icon solid class="icon-play">
    <path d="M7 4.5v15l12-7.5z" />
  </Icon>
);

export const Pause = () => (
  <Icon solid class="icon-pause">
    <path d="M7.5 5.5v13M16.5 5.5v13" stroke-width="5" />
  </Icon>
);

export const Stop = () => (
  <Icon solid>
    <rect x="6" y="6" width="12" height="12" rx="1.5" />
  </Icon>
);

export const Loop = () => (
  <Icon>
    <path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3" />
  </Icon>
);

export const Options = () => (
  <Icon>
    <path d="M3 8h9M18 8h3M3 16h3M12 16h9" />
    <circle cx="15" cy="8" r="3" />
    <circle cx="9" cy="16" r="3" />
  </Icon>
);

export const Snail = () => (
  <Icon>
    <path d="M2 13a6 6 0 1 0 12 0 4 4 0 1 0-8 0 2 2 0 0 0 4 0" />
    <circle cx="10" cy="13" r="8" />
    <path d="M2 21h12c4.4 0 8-3.6 8-8V7a2 2 0 1 0-4 0v6M18 3l1.1 2.2M22 3l-1.1 2.2" />
  </Icon>
);

export const Bolt = () => (
  <Icon>
    <path d="M13 2 3 14h9l-1 8 10-12h-9z" />
  </Icon>
);

export const Note = () => (
  <Icon>
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </Icon>
);

export const Lyrics = () => (
  <Icon>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM8 12a2 2 0 0 0 2-2V8H8M14 12a2 2 0 0 0 2-2V8h-2" />
  </Icon>
);

export const Close = () => (
  <Icon>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

export const Metronome = () => (
  <Icon>
    <path d="M9.5 3h5L19 21H5zM6.5 15h11M12 15l7-9" />
  </Icon>
);

export const Grid = () => (
  <Icon>
    <path d="M4 4h16M4 4v17M12 4v17M20 4v17M4 12.5h16M4 21h16" />
  </Icon>
);

export const Fork = () => (
  <Icon>
    <path d="M8 3v6a4 4 0 0 0 8 0V3M12 13v8" />
  </Icon>
);
