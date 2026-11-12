import { chords } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Layout } from '../components/Layout';
import type { Line, Segment, Song } from '../parse';

// Safe popover id for a chord key. "D/F#" -> "chord-D-Fsharp".
export const chordId = (key: string) =>
  `chord-${key.replace(/#/g, 'sharp').replace(/[^A-Za-z0-9_-]+/g, '-')}`;

const ChordButton = ({ name, class: cls }: { name: string; class: string }) => (
  <button type="button" class={cls} popovertarget={chordId(name)} data-strum={name}>
    {name}
  </button>
);

// Chord sits on top of the first word only, so the rest of the text can wrap.
const Seg = ({ seg }: { seg: Segment }) => {
  if (!seg.chord) return <>{seg.text}</>;
  const [, first, rest] = seg.text.match(/^(\S*)([\s\S]*)$/) ?? ['', '', seg.text];
  return (
    <>
      <span class="seg">
        <ChordButton name={seg.chord} class="chord-name" />
        <span class="seg-text">{first}</span>
      </span>
      {rest}
    </>
  );
};

const Bar = ({ bar }: { bar: string }) => {
  const names = bar.split(' ');
  if (names.length === 1) return <ChordButton name={names[0]} class="bar" />;
  // Two chords in one bar: one button for each.
  return (
    <div class="bar bar-split">
      {names.map((n) => (
        <ChordButton name={n} class="bar-chord" />
      ))}
    </div>
  );
};

const SongLine = ({ line }: { line: Line }) =>
  'bars' in line ? (
    <div class="bars">
      {line.bars.map((b) => (
        <Bar bar={b} />
      ))}
    </div>
  ) : (
    <p class="lyric-line">
      {line.segments.map((s) => (
        <Seg seg={s} />
      ))}
    </p>
  );

// "D - D U" -> big spaced tokens. "-" is a rest.
const Strum = ({ pattern }: { pattern: string }) => (
  <p class="strum" aria-label={`Strum: ${pattern}`}>
    {pattern.split(/\s+/).map((t) => (
      <span class={t === '-' ? 'strum-rest' : 'strum-beat'}>{t === '-' ? '–' : t}</span>
    ))}
  </p>
);

// Scroll speeds in px per second
const SPEEDS = [
  ['Slow', 15],
  ['Med', 30],
  ['Fast', 55],
] as const;

// Practice controls. Hidden until practice.js runs.
export const Practice = ({ bpm = 80 }: { bpm?: number }) => (
  <div class="strip-controls" id="practice-controls" data-bpm={bpm} hidden>
    <button type="button" class="play-button" data-play="" aria-pressed="false">
      Play
    </button>
    <div class="bpm-control" role="group" aria-label="Speed in beats per minute">
      <button type="button" class="button-quiet" data-bpm-step="-5" aria-label="Slower">
        −
      </button>
      <p class="bpm-value">
        <span data-bpm-value="">{bpm}</span>
        <small>BPM</small>
      </p>
      <button type="button" class="button-quiet" data-bpm-step="5" aria-label="Faster">
        +
      </button>
    </div>
    <div class="scroll-control" role="group" aria-label="Scroll speed">
      <span class="scroll-label">Scroll</span>
      {SPEEDS.map(([name, px]) => (
        <button type="button" class="button-quiet" data-speed={px} aria-pressed={name === 'Med' ? 'true' : 'false'}>
          {name}
        </button>
      ))}
    </div>
  </div>
);

export const SongPage = ({ song }: { song: Song }) => {
  const list = song.chords.filter((k) => chords[k]);
  return (
    <Layout title={song.title} active="songs">
      <article class="song stack-2x">
        <div class="breakout song-body">
          <header class="song-header stack">
            <a href="/" class="button button-quiet back-link">
              ← Songs
            </a>
            <h1>{song.title}</h1>
            {song.artist && <p class="lead">{song.artist}</p>}
            <div class="inline-wrap song-info">
              {song.capo > 0 && <span class="badge badge-capo">Capo {song.capo}</span>}
              {song.bpm && <span class="bpm">{song.bpm} BPM</span>}
              {song.listen && (
                <a href={song.listen} class="button button-quiet" target="_blank" rel="noopener">
                  Listen
                </a>
              )}
            </div>
            {song.strum && <Strum pattern={song.strum} />}
          </header>

          {song.sections.map((s) => (
            <section class="song-section stack">
              {s.label && <h2 class="section-label">{s.label}</h2>}
              {s.lines.map((l) => (
                <SongLine line={l} />
              ))}
            </section>
          ))}
        </div>

        {list.map((k) => (
          <div popover="auto" id={chordId(k)} class="chord-card" data-chord-card="">
            <ChordDiagram chord={chords[k]} size="lg" capo={song.capo} />
            <button type="button" class="button button-big" data-strum={k}>
              Strum
            </button>
            <button
              type="button"
              class="button button-quiet"
              popovertarget={chordId(k)}
              popovertargetaction="hide"
            >
              Close
            </button>
          </div>
        ))}

        <div class="chord-strip">
          <div class="strip-chords">
            {list.map((k) => (
              <button
                type="button"
                class="strip-chord"
                data-chord-card=""
                data-strum={k}
                popovertarget={chordId(k)}
                aria-label={`${k} chord`}
              >
                <ChordDiagram chord={chords[k]} size="sm" capo={song.capo} />
              </button>
            ))}
          </div>
          <Practice bpm={song.bpm} />
        </div>
      </article>
      <script src="/practice.js" defer></script>
    </Layout>
  );
};
