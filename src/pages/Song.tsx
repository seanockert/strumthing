import { chords } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Layout } from '../components/Layout';
import { StarButton } from '../components/StarButton';
import type { Line, Segment, Song } from '../parse';

// Lyric and bar chords. Tap: strum (audio.js) and select in the panel (practice.js).
const ChordButton = ({ name, class: cls }: { name: string; class: string }) => (
  <button type="button" class={cls} data-strum={name}>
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

// Chunky strum arrows. D = down, U = up (same arrow turned), - = rest (dot).
const Stroke = ({ t }: { t: string }) => (
  <svg class="stroke" viewBox="0 0 24 32" aria-hidden="true">
    {t === '-' ? (
      <circle cx="12" cy="16" r="3.5" />
    ) : (
      <path d="M8 3h8v13h6L12 29 2 16h6z" transform={t === 'U' ? 'rotate(180 12 16)' : undefined} />
    )}
  </svg>
);

// "D - D U" -> one icon per eighth-note slot. Tap the pattern to hear it (practice.js, data-hear).
// practice.js lights up the slot that plays. Play icon turns to Stop while it plays.
const Strum = ({ pattern }: { pattern: string }) => (
  <button
    type="button"
    class="strum"
    data-hear=""
    aria-pressed="false"
    aria-label={`Hear the strum: ${pattern.replace(/-/g, 'rest')}`}
  >
    <svg class="strum-play" viewBox="0 0 24 24" aria-hidden="true">
      <path class="icon-play" d="M7 4l13 8-13 8z" />
      <rect class="icon-stop" x="5" y="5" width="14" height="14" rx="2" />
    </svg>
    {pattern.split(/\s+/).map((t, i) => (
      <span class={t === '-' ? 'strum-rest' : 'strum-beat'} data-stroke={t} data-slot={i}>
        <Stroke t={t} />
      </span>
    ))}
  </button>
);

// Slow is 70% of the song tempo
export const slowBpm = (bpm: number) => Math.round(bpm * 0.7);

// Practice controls. Hidden until practice.js runs. It reads the saved speed and sets the BPM text.
// Play is a separate grid item, so the portrait dock can put it next to the chord names.
export const Practice = ({ bpm = 80, strum }: { bpm?: number; strum?: string }) => (
  <>
    <button type="button" class="play-button" data-play="" aria-pressed="false" hidden>
      Play
    </button>
    <div class="panel-tools" id="practice-controls" data-bpm={bpm} hidden>
      <div class="speed-control" role="group" aria-label="Speed">
        <button type="button" class="button-quiet" data-speed="slow" aria-pressed="true">
          Slow
        </button>
        <button type="button" class="button-quiet" data-speed="normal" aria-pressed="false">
          Normal
        </button>
      </div>
      <p class="bpm-value">
        <span data-bpm-value="">{slowBpm(bpm)}</span> BPM
      </p>
      {strum && <Strum pattern={strum} />}
    </div>
  </>
);

// One panel: selected chord diagram, song chord names, practice controls.
// CSS puts it on the right (landscape) or docks it at the bottom (portrait).
const ChordPanel = ({ song, list }: { song: Song; list: string[] }) => (
  <aside class="chord-panel" aria-label="Chords">
    <div class="panel-cards">
      {list.map((k, i) => (
        <div class="panel-card" data-chord-card={k} hidden={i > 0}>
          <ChordDiagram chord={chords[k]} size="lg" capo={song.capo} />
        </div>
      ))}
    </div>
    {/* Small diagram of each song chord. Tap: select + strum. */}
    <div class="panel-names" role="group" aria-label="Song chords">
      {list.map((k, i) => (
        <button type="button" class="panel-name" data-strum={k} aria-pressed={String(i === 0)} aria-label={chords[k].name}>
          <ChordDiagram chord={chords[k]} capo={song.capo} />
        </button>
      ))}
    </div>
    <button type="button" class="button-quiet panel-hide" data-hide="" aria-expanded="true" hidden>
      Hide
    </button>
    <Practice bpm={song.bpm} strum={song.strum} />
  </aside>
);

export const SongPage = ({ song }: { song: Song }) => {
  const list = song.chords.filter((k) => chords[k]);
  return (
    <Layout title={song.title} bare>
      <div class="song-page">
        <article class="song">
          <header class="song-header">
            <a href="/" class="button button-quiet back-link">
              ← Songs
            </a>
            <h1>{song.title}</h1>
            <StarButton slug={song.slug} title={song.title} />
            {song.artist && <p class="song-by">{song.artist}</p>}
            {song.capo > 0 && <span class="badge badge-capo">Capo {song.capo}</span>}
            {song.listen && (
              <a href={song.listen} class="button button-quiet" target="_blank" rel="noopener">
                Listen
              </a>
            )}
          </header>

          {song.sections.map((s) => (
            <section class="song-section stack">
              {s.label && <h2 class="section-label">{s.label}</h2>}
              {s.lines.map((l) => (
                <SongLine line={l} />
              ))}
            </section>
          ))}
        </article>
        <ChordPanel song={song} list={list} />
      </div>
      <script src="/practice.js" defer></script>
      <script type="module" src="/stars.js"></script>
      <script type="module" src="/back.js"></script>
    </Layout>
  );
};
