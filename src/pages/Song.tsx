import { chords } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Layout } from '../components/Layout';
import { StarButton } from '../components/StarButton';
import type { Line, Segment, Song } from '../parse';
import { longestWord } from './SongsPage';

// Tap: strum (audio.js) and select in the panel (practice.js).
const ChordButton = ({ name, class: cls }: { name: string; class: string }) => (
  <button type="button" class={cls} data-strum={name}>
    {name}
  </button>
);

// Chord sits on top of the first word only, so the rest of the text can wrap.
const Seg = ({ seg }: { seg: Segment }) => {
  if (!seg.chord) return <>{seg.text}</>;
  const [, first, rest] = seg.text.match(/^(\S*)([\s\S]*)$/)!;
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
    // --len: longest chord name. CSS shrinks the row so it fits.
    <div class="bars" style={`--len: ${longestWord(line.bars.join(' '))}`}>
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

// "D - D U" -> one icon per eighth-note slot. Tap to hear it (practice.js).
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

// Hidden until practice.js runs. Play is outside panel-tools so the grid can place it.
export const Practice = ({ bpm = 80, strum }: { bpm?: number; strum?: string }) => (
  <>
    <button type="button" class="play-button" data-play="" aria-pressed="false" hidden>
      Play
    </button>
    <div class="panel-tools" id="practice-controls" data-bpm={bpm} hidden>
      <div class="speed-control" role="group" aria-label="Speed">
        <button type="button" data-speed="slow" aria-pressed="true">
          Slow
        </button>
        <button type="button" data-speed="normal" aria-pressed="false">
          Normal
        </button>
      </div>
      {strum && <Strum pattern={strum} />}
    </div>
  </>
);

// Selected chord diagram, song chord names, practice controls.
// Right side in landscape, docked at the bottom in portrait.
const ChordPanel = ({ song, list }: { song: Song; list: string[] }) => (
  <aside class="chord-panel" aria-label="Chords">
    <div class="panel-cards">
      {list.map((k, i) => (
        <div class="panel-card" data-chord-card={k} hidden={i > 0}>
          <ChordDiagram chord={chords[k]} size="lg" capo={song.capo} />
        </div>
      ))}
    </div>
    <div class="panel-names" role="group" aria-label="Song chords">
      {list.map((k, i) => (
        <button type="button" class="panel-name" data-strum={k} aria-pressed={String(i === 0)} aria-label={chords[k].name}>
          <ChordDiagram chord={chords[k]} capo={song.capo} />
        </button>
      ))}
    </div>
    <button type="button" class="panel-hide" data-hide="" aria-expanded="true" hidden>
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
            <a href="/" class="button back-link">
              ← Songs
            </a>
            <h1>{song.title}</h1>
            <StarButton slug={song.slug} title={song.title} />
            {song.artist && <p class="song-by">{song.artist}</p>}
            {song.capo > 0 && <span class="badge badge-capo">Capo {song.capo}</span>}
            {song.listen && (
              <a href={song.listen} class="button icon-button" target="_blank" rel="noopener" aria-label="Listen" title="Listen">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" />
                  <rect x="3" y="14" width="5" height="7" rx="2" />
                  <rect x="16" y="14" width="5" height="7" rx="2" />
                </svg>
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
