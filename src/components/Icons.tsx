
export const Snail = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <mask id="snail-shell">
      <rect width="24" height="24" fill="#fff" />
      <path d="M10 12.5a1.2 1.2 0 1 1 1.6 1.4 2.8 2.8 0 1 1-3.6-3.4" fill="none" stroke="#000" stroke-width="1.4" stroke-linecap="round" />
    </mask>
    <circle cx="9.5" cy="12.5" r="6" mask="url(#snail-shell)" />
    <rect x="2" y="17.5" width="20" height="3" rx="1.5" />
    <rect x="16.5" y="11" width="3.5" height="8" rx="1.75" />
    <path d="M17.6 11.5 16.6 6.8M19 11.5l1.6-4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
  </svg>
);

export const Bolt = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M14 2 4.5 13.5h6.5L9.5 22 19.5 10H13z" />
  </svg>
);

export const Note = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <ellipse cx="8.5" cy="18" rx="3.8" ry="3" transform="rotate(-20 8.5 18)" />
    <rect x="10.4" y="3" width="2.2" height="15" rx="1" />
    <path d="M11.5 3c.5 3.5 6.5 4.5 6.5 9.5 0 1.3-.4 2.5-1 3.3.3-3.4-2.6-5.3-5.5-5.8z" />
  </svg>
);

export const Drum = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <mask id="drum-lines">
      <rect width="24" height="24" fill="#fff" />
      <path d="M3 11c0 2 4 3.5 9 3.5s9-1.5 9-3.5M5 15.5l3.5 4 3.5-4 3.5 4 3.5-4" fill="none" stroke="#000" stroke-width="1.2" stroke-linejoin="round" />
    </mask>
    <path d="M3 11c0-2 4-3.5 9-3.5s9 1.5 9 3.5v7.5c0 2-4 3.5-9 3.5s-9-1.5-9-3.5z" mask="url(#drum-lines)" />
    <path d="M5 2.5 10 8M19 2.5 14 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  </svg>
);

export const Search = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6" />
    <path d="m15.5 15.5 5.5 5.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
  </svg>
);

export const Stop = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="5" width="14" height="14" rx="2.5" />
  </svg>
);

export const Loop = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12a6 6 0 0 1 6-6h8M20 12a6 6 0 0 1-6 6H6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
    <path d="m15 2.5 4 3.5-4 3.5M9 14.5 5 18l4 3.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);
