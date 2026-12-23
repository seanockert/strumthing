import type { Chord } from '../chords';

type Props = { chord: Chord; size?: 'sm' | 'lg'; capo?: number };

const GAP = 40;
const LEFT = 40;
const NUT = 92;
const FRET = 48;
const FRETS = 5;
const W = LEFT + GAP * 5 + 30;
const H = NUT + FRET * FRETS + 14;
const R = 17;
const HIT_TOP = NUT - 40;

const sx = (s: number) => LEFT + s * GAP;
const fy = (f: number) => NUT + (f - 0.5) * FRET;

// Small fixed offsets make the lines look hand-drawn. Same input, same drawing.
const wonk = (n: number, amp: number) => Math.round(Math.sin(n * 12.9898 + 4.1) * amp * 10) / 10;

const fretLine = (i: number) => {
  const y = NUT + i * FRET;
  const mid = sx(2.5) + wonk(i, 40);
  return `M${sx(0) - 2 + wonk(i + 1, 2)} ${y + wonk(i + 2, 1.5)}Q${mid} ${y + wonk(i + 3, 3)} ${sx(5) + 2 + wonk(i + 4, 2)} ${y + wonk(i + 5, 1.5)}`;
};

// A round shape from x1 to x2 (centers) that is not a perfect circle or bar
const blob = (x1: number, x2: number, y: number, r: number, seed: number) => {
  const w = (n: number) => wonk(seed + n, r * 0.09);
  const k = r * 0.56;
  const [l, t, rt, b] = [x1 - r + w(1), y - r + w(2), x2 + r + w(3), y + r + w(4)];
  return `M${x1} ${t}L${x2} ${t + w(5)}C${x2 + k} ${t + w(5)} ${rt} ${y - k} ${rt} ${y}C${rt} ${y + k} ${x2 + k} ${b} ${x2} ${b}L${x1} ${b + w(6)}C${x1 - k} ${b + w(6)} ${l} ${y + k} ${l} ${y}C${l} ${y - k} ${x1 - k} ${t} ${x1} ${t}z`;
};

const absFrets = (c: Chord) =>
  c.frets.map((f) => (f < 0 ? 'x' : f === 0 ? '0' : String(c.baseFret - 1 + f))).join(',');

export const ChordDiagram = ({ chord, size = 'sm', capo = 0 }: Props) => {
  const { name, frets, fingers, barre, baseFret } = chord;
  const inBarre = (s: number) =>
    !!barre && s >= barre.from && s <= barre.to && frets[s] === barre.fret;

  return (
    <svg
      class={`chord chord-${size}`}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${name} chord`}
      data-chord={name}
      data-frets={absFrets(chord)}
      data-capo={capo > 0 ? String(capo) : undefined}
    >
      <text class="chord-name" x={sx(2.5)} y={40} text-anchor="middle">
        {name}
      </text>

      {Array.from({ length: FRETS + 1 }, (_, i) => (
        <path
          class={i === 0 && baseFret === 1 ? 'chord-nut' : 'chord-fret'}
          d={fretLine(i)}
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
        />
      ))}
      {baseFret > 1 && (
        <text class="chord-basefret" x={LEFT - R - 6} y={fy(1)} text-anchor="end" dominant-baseline="central">
          {baseFret}
        </text>
      )}

      {frets.map((f, s) => (
        <g class="chord-string" data-string={String(s)} data-muted={f < 0 ? '' : undefined}>
          <path
            d={`M${sx(s)} ${NUT}Q${sx(s) + wonk(s + 7, 3)} ${NUT + (FRET * FRETS) / 2} ${sx(s)} ${NUT + FRET * FRETS}`}
            fill="none"
            stroke="currentColor"
          />
          {f < 0 && (
            <text class="chord-mark chord-x" x={sx(s)} y={NUT - 20} text-anchor="middle" dominant-baseline="central">
              X
            </text>
          )}
          {f === 0 && <path class="chord-mark chord-o" d={blob(sx(s), sx(s), NUT - 20, 9, s)} fill="none" stroke="currentColor" />}
          {f > 0 && !inBarre(s) && (
            <g class="chord-dot">
              <path d={blob(sx(s), sx(s), fy(f), R, s + f)} />
              <text x={sx(s)} y={fy(f)} text-anchor="middle" dominant-baseline="central">
                {fingers[s] || ''}
              </text>
            </g>
          )}
        </g>
      ))}

      {barre && (
        <g class="chord-barre">
          <path d={blob(sx(barre.from), sx(barre.to), fy(barre.fret), R, 3)} />
          <text x={(sx(barre.from) + sx(barre.to)) / 2} y={fy(barre.fret)} text-anchor="middle" dominant-baseline="central">
            {fingers[barre.from] || ''}
          </text>
        </g>
      )}

      {size === 'lg' &&
        frets.map((_, s) => {
          const x = s === 0 ? 0 : sx(s) - GAP / 2;
          const right = s === 5 ? W : sx(s) + GAP / 2;
          return <rect class="string-hit" data-string={String(s)} x={x} y={HIT_TOP} width={right - x} height={H - HIT_TOP} fill="transparent" />;
        })}
    </svg>
  );
};
