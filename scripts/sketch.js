// Makes public/sketch.css: hand-drawn borders (border-image), fills and doodles (masks).
// Run `bun run sketch` after a change. The output is the same each time.
import { writeFileSync } from 'node:fs';

const THEMES = {
  light: { ink: '#3a342d', primary: '#0f766e', paper: '#fdf6ea', text: '#201b14' },
  dark: { ink: '#b9ad9b', primary: '#5fd3c4', paper: '#1c1712', text: '#fbf4e9' },
};

const SIZE = 72;
const SCALE = 3; // Large intrinsic size: Safari scales border images as bitmaps
const INSET = 4;
const OUTSET = 3;

const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const noise = (rnd, waves) => {
  const parts = waves.map(([n, amp]) => [n, amp, rnd() * Math.PI * 2]);
  return (t) => parts.reduce((sum, [n, amp, p]) => sum + amp * Math.sin(t * n * Math.PI * 2 + p), 0);
};

// Point and outward normal at t (0-1) on a rounded square. t = 0 is in the top left corner.
const outline = (r) => {
  const lo = INSET + r;
  const hi = SIZE - INSET - r;
  const side = hi - lo;
  const arc = (Math.PI / 2) * r;
  const corners = [[lo, lo], [hi, lo], [hi, hi], [lo, hi]];
  const total = 4 * (side + arc);
  return (t) => {
    let d = ((((t % 1) + 1) % 1) * total + arc / 2) % total;
    const i = Math.floor(d / (side + arc));
    d -= i * (side + arc);
    const start = Math.PI + (i * Math.PI) / 2;
    const a = start + Math.min(d / arc, 1) * (Math.PI / 2);
    const along = Math.max(0, d - arc);
    const [cx, cy] = corners[i];
    const n = [Math.cos(a), Math.sin(a)];
    return { x: cx + r * n[0] - n[1] * along, y: cy + r * n[1] + n[0] * along, n };
  };
};

const f = (n) => String(Math.round(n * 10) / 10).replace(/^(-?)0\./, '$1.');
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}z`;

// One pencil line: its width changes, and its ends cross in the corner and do not meet.
const line = (rnd, { r, width, wobble, drift = 0.7, from = -0.012, to = 1.02, steps = 76 }) => {
  const at = outline(r);
  const move = noise(rnd, [[2, wobble * 0.5], [5, wobble * 0.4], [9, wobble * 0.25]]);
  const thick = noise(rnd, [[3, 0.18], [7, 0.16], [13, 0.12]]);
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const t = from + (to - from) * k;
    const p = at(t);
    const o = move(t) + drift * (k - 0.5) * 2;
    const w = (width / 2) * (1 + thick(t)) * Math.min(1, 0.3 + 10 * Math.min(k, 1 - k));
    outer.push([p.x + p.n[0] * (o + w), p.y + p.n[1] * (o + w)]);
    inner.unshift([p.x + p.n[0] * (o - w), p.y + p.n[1] * (o - w)]);
  }
  return poly([...outer, ...inner]);
};

const frame = (seed, { r = 14, width = 1.7, wobble = 0.8 } = {}) => {
  const rnd = random(seed);
  const main = line(rnd, { r, width, wobble });
  const second = line(rnd, { r: r - 1, width: width * 0.5, wobble: wobble * 1.3, from: 0.1, to: 0.72, steps: 50 });
  return (c) => `<g fill="${c}"><path d="${main}"/><path d="${second}" opacity=".5"/></g>`;
};

// A shape filled in with a pencil: rough edge, thin scratches of paper
const fill = (seed, r = 15) => {
  const rnd = random(seed);
  const at = outline(r);
  const move = noise(rnd, [[3, 0.4], [8, 0.35], [17, 0.3], [29, 0.2]]);
  const body = poly(
    Array.from({ length: 110 }, (_, i) => {
      const t = i / 110;
      const p = at(t);
      return [p.x + p.n[0] * (move(t) + 0.8), p.y + p.n[1] * (move(t) + 0.8)];
    }),
  );
  const edge = line(rnd, { r, width: 0.9, wobble: 1.6 });
  const scratches = Array.from({ length: 15 }, () => {
    const x = 7 + rnd() * 50;
    const y = 9 + rnd() * 54;
    const len = 4 + rnd() * 9;
    return `M${f(x)} ${f(y)}q${f(len / 2)} ${f(-len * 0.35 + rnd())} ${f(len)} ${f(-len * 0.6)}`;
  }).join('');
  return (c, paper) =>
    `<path fill="${c}" d="${body}"/><path fill="${c}" d="${edge}"/><path d="${scratches}" fill="none" stroke="${paper}" stroke-width=".7" stroke-linecap="round" opacity=".28"/>`;
};

const PILL = SIZE / 2 - INSET - 1;
const shapes = {
  'line-a': [frame(11), 'ink'],
  'line-b': [frame(29), 'ink'],
  'line-c': [frame(47), 'ink'],
  'line-pill': [frame(5, { r: PILL, width: 2.1, wobble: 1 }), 'ink', SIZE / 2 - 1],
  'line-pill-b': [frame(83, { r: PILL, width: 2.1, wobble: 1 }), 'ink', SIZE / 2 - 1],
  'line-on': [frame(61, { width: 2.8, wobble: 0.8 }), 'primary'],
  'fill-ink': [fill(3), 'text'],
  'fill-primary': [fill(8), 'primary'],
};

const uri = (svg) =>
  `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
const px = SIZE * SCALE;

const borders = (theme) =>
  Object.entries(shapes)
    .map(([name, [draw, color, slice = 24]]) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${SIZE} ${SIZE}">${draw(theme[color], theme.paper)}</svg>`;
      return `  --${name}: ${uri(svg)} ${slice * SCALE}${name.startsWith('fill') ? ' fill' : ''} / ${slice}px / ${OUTSET}px;`;
    })
    .join('\n');

const doodles = {
  note: ['24 32', 'M9 26.5c-.4-2-3-2.6-4.9-1.2-1.8 1.4-1.7 3.6.1 4.3 2.3.8 5-.8 4.9-3.3C8.9 18.5 9.2 10.8 9 3c1.4 3.8 4.7 5.2 7.7 7.7 2.5 2.2 2.9 5.2 1.2 8.3', 'M4.5 27.5l3-1.5M5.5 28.6l2.6-1.7'],
  beam: ['34 32', 'M10 25.5c-.5-1.9-3-2.4-4.8-1.1-1.7 1.3-1.6 3.5.2 4.1 2.2.8 4.7-.7 4.6-3C9.8 18.7 10.3 12 10 5.5 16 4.6 22 3.6 28.2 2.3c-.2 6.7.2 13.2 0 19.8-.6-1.9-3-2.3-4.7-1.1-1.7 1.3-1.6 3.4.1 4.1 2.2.7 4.7-.7 4.6-3', 'M10.2 10.2C16 9.3 22.2 8.2 28 7M5.5 26.3l2.8-1.5M23.8 23l2.8-1.5'],
  clef: ['26 48', 'M14.5 32.5c-3.5.6-5.8-2.2-4.9-5 1-3 5-4.2 8-2.4 3.7 2.2 3.7 7.6.2 10.2-4.5 3.3-11.3 1.7-13.3-3.5-2.3-6 1.7-10.8 6-15 3.5-3.5 6.2-7 5-12-.5-2.2-2-2.5-3.3-.6-2 3-1.6 7-1 10.4 1.3 8 2.9 16 3.8 24 .4 3.5-1.7 6-4.6 5.7-2.5-.3-3.7-2.5-2.6-4.3'],
  pick: ['28 30', 'M14.2 27.3C9.5 23.5 4.2 15.2 3 8.5 2.6 5.6 4 4.3 6.5 3.7c5-1.2 10.3-1.2 15.3 0 2.6.6 3.7 2 3.2 4.8-1.2 6.8-5.9 14.8-10.8 18.8z', 'M9 9.5c2.3-.8 4.7-1 7-.8M10 13c1.3-.4 2.5-.5 3.8-.4'],
  waves: ['30 28', 'M4 11.5c1.3 1.7 1.3 3.7.1 5.4M10.5 7.8c3 3.8 3 8.9.2 12.7M17.5 4.3c5 5.8 5 13.8.3 19.8'],
  swoosh: ['120 16', 'M3 13.2C32 8 66 4.3 116.5 2.6 88 5 62 8.2 42 13.3c18-2.7 33-3.7 49-3.9'],
  rays: ['26 26', 'M21.5 6.8c.3-1.6.2-3.2 0-4.8M12.8 11.5C10.9 9.3 9 7.3 6.8 5.6M9.3 19.7c-2.2-.4-4.4-.6-6.6-.6'],
  under: ['60 8', 'M2.5 5.3C17 3 36 2 57.5 2.8 45 3.2 33 4 22 5.9'],
};
const masks = Object.entries(doodles)
  .map(([name, [vb, d, thin]]) => {
    const more = thin ? `<path d="${thin}" stroke-width="1.1"/>` : '';
    return `  --d-${name}: ${uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb}" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/>${more}</svg>`)} center / contain no-repeat;`;
  })
  .join('\n');

const grain = (gain, cut) => uri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .42 0 0 0 0 .3 ${gain} 0 0 0 -${cut}"/></filter><rect width="220" height="220" filter="url(#n)"/></svg>`,
);

writeFileSync(
  new URL('../public/sketch.css', import.meta.url),
  `/* Generated by scripts/sketch.js. Do not edit. */
:root {
${borders(THEMES.light)}
${masks}
  --grain: ${grain(0.5, 0.21)};
}

@media (prefers-color-scheme: dark) {
  :root {
${borders(THEMES.dark)}
    --grain: ${grain(0.25, 0.1)};
  }
}
`,
);
