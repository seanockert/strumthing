import { chords } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Bolt, Drum, Note, Loop, Snail, Stop } from '../components/Icons';
import { Layout } from '../components/Layout';
import { StarButton } from '../components/StarButton';
import { frets, type Line, type Segment, type Song, type TabLine, type Time } from '../parse';
import { longestWord } from '../text';

type ChordButtonProps = { name: string; class: string; bar?: number; change?: number };
const ChordButton = ({ name, class: cls, bar, change }: ChordButtonProps) => (
  <button type="button" class={cls} data-strum={name} data-bar={bar} data-change={change}>
    {name}
  </button>
);

const Seg = ({ seg, change }: { seg: Segment; change?: number }) => {
  if (!seg.chord) return <>{seg.text}</>;
  const [, first, rest] = seg.text.match(/^(\S*)([\s\S]*)$/)!;
  return (
    <>
      <span class="seg">
        <ChordButton name={seg.chord} class="chord-name" change={change} />
        <span class="seg-text">{first || '\u00a0'}</span>
      </span>
      {rest}
    </>
  );
};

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

type SongLineProps = { line: Line; first?: number; changes: Map<Segment, number>; timing?: [string, number][][] };
const TabRow = ({ row, notes, s, width }: { row: string; notes: TabLine['tab'][number]['notes']; s: number; width: number }) => {
  let from = 0;
  const out = [];
  for (const [at, f] of frets(row)) {
    const n = notes.findIndex(([pos, str]) => str === s && Math.round(pos * width) === at);
    out.push(row.slice(from, at), <b data-note={n}>{f}</b>);
    from = at + String(f).length;
  }
  return <>{[...out, row.slice(from)]}</>;
};

const Tab = ({ line }: { line: TabLine }) => (
  <div class="tab">
    {line.tab.map((b, i) => (
      <div class="tab-bar" data-tab={JSON.stringify(b.notes)} data-chords={b.chords.join(' ')}>
        <div class="tab-chords">
          {b.chords.map((c) => (
            <ChordButton name={c} class="chord-name" />
          ))}
        </div>
        <pre>
          {b.rows.map((r, n) => (
            <>
              {i === 0 && `${line.strings[n]} `}
              <TabRow row={r} notes={b.notes} s={5 - n} width={r.length} />
              {n < b.rows.length - 1 && '\n'}
            </>
          ))}
        </pre>
        {b.lyric && <p class="tab-lyric">{b.lyric}</p>}
      </div>
    ))}
  </div>
);

const SongLine = ({ line, first, changes, timing }: SongLineProps) =>
  'tab' in line ? (
    <Tab line={line} />
  ) : 'bars' in line ? (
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

const Stroke = ({ t }: { t: string }) => (
  <svg class="stroke" viewBox="0 0 24 32" aria-hidden="true">
    {t === '-' ? (
      <circle cx="12" cy="16" r="3.5" />
    ) : (
      <path d="M8 3h8v13h6L12 29 2 16h6z" transform={t === 'U' ? 'rotate(180 12 16)' : undefined} />
    )}
  </svg>
);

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

type PracticeProps = { bpm?: number; time?: Time; strum?: string; capo: number };
const Practice = ({ bpm = 80, time = '4/4', strum, capo }: PracticeProps) => (
  <>
    <div class="play-group">
      <button type="button" class="play-button" data-play="" aria-pressed="false" hidden>
        Play
      </button>
      <button type="button" class="loop-button" data-loop="" aria-pressed="false" aria-label="Loop" title="Loop the bar">
        <Loop />
      </button>
      <button type="button" class="stop-button" data-stop="" aria-label="Stop" title="Stop" hidden>
        <Stop />
      </button>
    </div>
    <div class="panel-tools" id="practice-controls" data-bpm={bpm} data-time={time} data-capo={capo} hidden>
      <div class="speed-control" role="group" aria-label="Speed">
        <button type="button" data-speed="slow" aria-pressed="true" aria-label="Slow" title="Slow">
          <Snail />
        </button>
        <button type="button" data-speed="normal" aria-pressed="false" aria-label="Normal speed" title="Normal speed">
          <Bolt />
        </button>
      </div>
      <div class="sound-control" role="group" aria-label="Play-along sound">
        <button type="button" data-sound="chords" aria-pressed="true" aria-label="Play the chords" title="Play the chords">
          <Note />
        </button>
        <button type="button" data-sound="click" aria-pressed="false" aria-label="Click only" title="Click only">
          <Drum />
        </button>
      </div>
      {strum && <Strum pattern={strum} />}
    </div>
  </>
);

const ChordPanel = ({ song, list }: { song: Song; list: string[] }) => (
  <aside class="chord-panel" aria-label="Chords">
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
    <Practice bpm={song.bpm} time={song.time} strum={song.strum} capo={song.capo} />
  </aside>
);

const playAlong = (song: Song) => {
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
    const segs = s.lines.flatMap((l) => ('segments' in l ? l.segments.filter((g) => g.chord) : []));
    segs.forEach((g, j) => changes.set(g, change + j));
    let p = -1;
    for (const l of s.lines) {
      if (!('segments' in l) || !l.timing) continue;
      const start = segs.findIndex((g) => l.segments.includes(g));
      if (start > 0) p = Math.max(p, start - 1);
      timing.set(
        l,
        l.timing.map((bar) =>
          bar.split(' ').map((c): [string, number] => {
            if (segs[p + 1]?.chord === c) p++;
            return [c, change + p];
          }),
        ),
      );
    }
    change += segs.length;
  }
  return { first, changes, timing };
};

export const SongPage = ({ song }: { song: Song }) => {
  const list = song.chords.filter((k) => chords[k]);
  const { first, changes, timing } = playAlong(song);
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
        <ChordPanel song={song} list={list} />
      </div>
      <script type="module" data-page src="/panel.js"></script>
      <script type="module" data-page src="/practice.js"></script>
      <script type="module" data-page src="/stars.js"></script>
      <script type="module" data-page src="/back.js"></script>
    </Layout>
  );
};
