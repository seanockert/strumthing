import { chords } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Bolt, Drum, Note, Snail } from '../components/Icons';
import { Layout } from '../components/Layout';
import { StarButton } from '../components/StarButton';
import type { Line, Segment, Song, Time } from '../parse';
import { longestWord } from './SongsPage';

// Tap: strum (audio.js) and select in the panel (panel.js).
type ChordButtonProps = { name: string; class: string; bar?: number; change?: number };
const ChordButton = ({ name, class: cls, bar, change }: ChordButtonProps) => (
  <button type="button" class={cls} data-strum={name} data-bar={bar} data-change={change}>
    {name}
  </button>
);

// Chord sits on top of the first word only, so the rest of the text can wrap.
// change: chord change number, for play-along (practice.js).
const Seg = ({ seg, change }: { seg: Segment; change?: number }) => {
  if (!seg.chord) return <>{seg.text}</>;
  const [, first, rest] = seg.text.match(/^(\S*)([\s\S]*)$/)!;
  return (
    <>
      <span class="seg">
        <ChordButton name={seg.chord} class="chord-name" change={change} />
        {/* No word under the chord (chord after the last word): keep the chord above the text line */}
        <span class="seg-text">{first || '\u00a0'}</span>
      </span>
      {rest}
    </>
  );
};

// data-bar: index in song order, for play-along (practice.js).
const Bar = ({ bar, index }: { bar: string; index?: number }) => {
  const names = bar.split(' ');
  if (names.length === 1) return <ChordButton name={names[0]} class="bar" bar={index} />;
  return (
    <div class="bar bar-split" data-bar={index}>
      {names.map((n) => (
        <ChordButton name={n} class="bar-chord" />
      ))}
    </div>
  );
};

// first: song-order index of the line's first bar. changes: change number of lyric chords.
// timing: for each bar of a lyric line, [chord, change number] for each chord in it.
type SongLineProps = { line: Line; first?: number; changes: Map<Segment, number>; timing?: [string, number][][] };
const SongLine = ({ line, first, changes, timing }: SongLineProps) =>
  'bars' in line ? (
    // --len: longest chord name. CSS shrinks the row so it fits.
    <div class="bars" style={`--len: ${longestWord(line.bars.join(' '))}`}>
      {line.bars.map((b, i) => (
        <Bar bar={b} index={first === undefined ? undefined : first + i} />
      ))}
    </div>
  ) : (
    <p class="lyric-line" data-timing={timing && JSON.stringify(timing)}>
      {line.segments.map((s) => (
        <Seg seg={s} change={changes.get(s)} />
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
    {pattern.split(/\s+/).map((t, i) => (
      <span class={t === '-' ? 'strum-rest' : 'strum-beat'} data-stroke={t} data-slot={i}>
        <Stroke t={t} />
      </span>
    ))}
  </button>
);

// Hidden until practice.js runs. Play is outside panel-tools so the grid can place it.
// bars: the song has bar timing. Play is play-along, with a Chords / Click choice.
type PracticeProps = { bpm?: number; time?: Time; strum?: string; bars?: boolean };
export const Practice = ({ bpm = 80, time = '4/4', strum, bars = false }: PracticeProps) => (
  <>
    <button type="button" class="play-button" data-play="" aria-pressed="false" hidden>
      Play
    </button>
    <div class="panel-tools" id="practice-controls" data-bpm={bpm} data-time={time} hidden>
      <div class="speed-control" role="group" aria-label="Speed">
        <button type="button" data-speed="slow" aria-pressed="true" aria-label="Slow" title="Slow">
          <Snail />
        </button>
        <button type="button" data-speed="normal" aria-pressed="false" aria-label="Normal speed" title="Normal speed">
          <Bolt />
        </button>
      </div>
      {bars && (
        <div class="sound-control" role="group" aria-label="Play-along sound">
          <button type="button" data-sound="chords" aria-pressed="true" aria-label="Play the chords" title="Play the chords">
            <Note />
          </button>
          <button type="button" data-sound="click" aria-pressed="false" aria-label="Click only" title="Click only">
            <Drum />
          </button>
        </div>
      )}
      {strum && <Strum pattern={strum} />}
    </div>
  </>
);

// Selected chord diagram, song chord names, practice controls.
// Right side in landscape, docked at the bottom in portrait.
const ChordPanel = ({ song, list, bars }: { song: Song; list: string[]; bars: boolean }) => (
  <aside class="chord-panel" aria-label="Chords">
    {/* Tap or swipe down to fold the docked panel. Swipe up to open it (panel.js). */}
    <button type="button" class="panel-handle" data-hide="" aria-expanded="true" aria-label="Hide chord tools" hidden></button>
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
    <Practice bpm={song.bpm} time={song.time} strum={song.strum} bars={bars} />
  </aside>
);

// Play-along data.
// Bar-line songs: song-order index of each line's first bar.
// Lyric songs: number each chord change in song order. A run of one chord in a section is one change.
// The first lyric chord of each run gets the number. Each line's timing gives the chord and number for each bar.
// A lyric line with no timing (pasted sheet): no play-along. Play is the metronome and auto-scroll.
const playAlong = (song: Song) => {
  const timed = song.sections.every((s) => s.lines.every((l) => 'bars' in l || l.timing));
  if (!timed) return { first: new Map<Line, number>(), changes: new Map<Segment, number>(), timing: new Map<Line, [string, number][][]>(), on: false };
  let bars = 0;
  let change = 0;
  const first = new Map<Line, number>();
  const changes = new Map<Segment, number>();
  const timing = new Map<Line, [string, number][][]>();
  for (const s of song.sections) {
    for (const l of s.lines) {
      first.set(l, bars);
      if ('bars' in l) bars += l.bars.length;
    }
    let prev: string | undefined;
    let k = change - 1;
    for (const l of s.lines) {
      if ('bars' in l) continue;
      for (const seg of l.segments) {
        if (!seg.chord || seg.chord === prev) continue;
        changes.set(seg, ++k);
        prev = seg.chord;
      }
    }
    const next = k + 1; // the lyric chords set the numbers
    prev = undefined;
    k = change - 1;
    for (const l of s.lines) {
      if ('bars' in l || !l.timing) continue;
      timing.set(
        l,
        l.timing.map((bar) => bar.split(' ').map((c): [string, number] => [c, c === prev ? k : ((prev = c), ++k)])),
      );
    }
    change = next;
  }
  return { first, changes, timing, on: bars > 0 || timing.size > 0 };
};

export const SongPage = ({ song }: { song: Song }) => {
  const list = song.chords.filter((k) => chords[k]);
  const { first, changes, timing, on } = playAlong(song);
  return (
    <Layout title={song.title} bare awake>
      <div class="song-page">
        <article class="song">
          <header class="song-header">
            <a href="/" class="button back-link" aria-label="Songs" title="Songs">
              ←
            </a>
            <h1>{song.title}</h1>
            <StarButton slug={song.slug} title={song.title} />
            {(song.artist || song.capo > 0 || song.listen) && (
              <div class="song-meta">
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
              </div>
            )}
          </header>

          {song.sections.map((s) => (
            <section class="song-section stack">
              {s.label && <h2 class="section-label">{s.label}</h2>}
              {s.lines.map((l) => (
                <SongLine line={l} first={first.get(l)} changes={changes} timing={timing.get(l)} />
              ))}
            </section>
          ))}
        </article>
        <ChordPanel song={song} list={list} bars={on} />
      </div>
      <script type="module" data-page src="/panel.js"></script>
      <script type="module" data-page src="/practice.js"></script>
      <script type="module" data-page src="/stars.js"></script>
      <script type="module" data-page src="/back.js"></script>
    </Layout>
  );
};
