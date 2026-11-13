import type { Chord } from '../chords';

// Tap to strum (audio.js). lg: tap a string to pluck it, or swipe across strings to strum them.
type Props = { chord: Chord; size?: 'sm' | 'lg'; capo?: number };

// Geometry in viewBox units. CSS sets the real width.
const GAP = 40; // space between strings
const LEFT = 40; // x of low E string (room for fret number)
const NUT = 92; // y of nut / top fret line
const FRET = 48; // space between frets
const FRETS = 5;
const W = LEFT + GAP * 5 + 30;
const H = NUT + FRET * FRETS + 14;
const R = 17; // dot radius
const HIT_TOP = NUT - 40; // string tap areas start under the chord name

const sx = (s: number) => LEFT + s * GAP;
// Center y of a dot at relative fret f.
const fy = (f: number) => NUT + (f - 0.5) * FRET;

// Absolute frets for audio: x = muted, 0 = open.
export const absFrets = (c: Chord) =>
  c.frets.map((f) => (f < 0 ? 'x' : f === 0 ? '0' : String(c.baseFret - 1 + f))).join(',');

export const ChordDiagram = ({ chord, size = 'sm', capo = 0 }: Props) => {
  const { name, frets, fingers, barre, baseFret } = chord;
  // Strings that the barre covers at its fret get no own dot.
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

      {/* Fret lines. Thick nut when baseFret = 1. */}
      {Array.from({ length: FRETS + 1 }, (_, i) => (
        <line
          class={i === 0 && baseFret === 1 ? 'chord-nut' : 'chord-fret'}
          x1={sx(0)}
          x2={sx(5)}
          y1={NUT + i * FRET}
          y2={NUT + i * FRET}
          stroke="currentColor"
          stroke-linecap="round"
        />
      ))}
      {baseFret > 1 && (
        <text class="chord-basefret" x={LEFT - R - 6} y={fy(1)} text-anchor="end" dominant-baseline="central">
          {baseFret}
        </text>
      )}

      {/* data-string: audio.js flashes the string on pluck. A path, so audio.js can bend it to vibrate.
          data-muted: the string is not played, so a strum does not light it. */}
      {frets.map((f, s) => (
        <g class="chord-string" data-string={String(s)} data-muted={f < 0 ? '' : undefined}>
          <path
            d={`M${sx(s)} ${NUT}Q${sx(s)} ${NUT + (FRET * FRETS) / 2} ${sx(s)} ${NUT + FRET * FRETS}`}
            fill="none"
            stroke="currentColor"
          />
          {f < 0 && (
            <text class="chord-mark chord-x" x={sx(s)} y={NUT - 20} text-anchor="middle" dominant-baseline="central">
              X
            </text>
          )}
          {f === 0 && <circle class="chord-mark chord-o" cx={sx(s)} cy={NUT - 20} r={9} fill="none" stroke="currentColor" />}
          {f > 0 && !inBarre(s) && (
            <g class="chord-dot">
              <circle cx={sx(s)} cy={fy(f)} r={R} />
              <text x={sx(s)} y={fy(f)} text-anchor="middle" dominant-baseline="central">
                {fingers[s] || ''}
              </text>
            </g>
          )}
        </g>
      ))}

      {/* Barre after strings, so lines do not cover its number. */}
      {barre && (
        <g class="chord-barre">
          <rect
            x={sx(barre.from) - R}
            y={fy(barre.fret) - R}
            width={sx(barre.to) - sx(barre.from) + 2 * R}
            height={2 * R}
            rx={R}
          />
          <text x={(sx(barre.from) + sx(barre.to)) / 2} y={fy(barre.fret)} text-anchor="middle" dominant-baseline="central">
            {fingers[barre.from] || ''}
          </text>
        </g>
      )}

      {/* String tap areas below the name. Last, so they are on top.
          The outer strings' areas go to the svg edges, so a swipe can start outside the strings. */}
      {size === 'lg' &&
        frets.map((_, s) => {
          const x = s === 0 ? 0 : sx(s) - GAP / 2;
          const right = s === 5 ? W : sx(s) + GAP / 2;
          return <rect class="string-hit" data-string={String(s)} x={x} y={HIT_TOP} width={right - x} height={H - HIT_TOP} fill="transparent" />;
        })}
    </svg>
  );
};
