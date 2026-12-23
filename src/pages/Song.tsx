import type { Child } from 'hono/jsx';
import { type Chord, findChord } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Back, Bolt, Close, Headphones, Loop, Metronome, Note, Options, Pause, Play, Snail, Stop } from '../components/Icons';
import { Layout } from '../components/Layout';
import { StarButton } from '../components/StarButton';
import { frets, type Line, type Segment, type Song, type TabLine } from '../parse';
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

const tabSize = (line: TabLine) => {
  const width = Math.max(...line.tab.map((b) => b.rows[0].length));
  return { width, fit: width <= 10 ? 'short' : width <= 20 ? 'medium' : 'long' };
};

const Tab = ({ line }: { line: TabLine }) => {
  const { width, fit } = tabSize(line);
  return (
    <div class={`tab tab-${fit}`} style={`--chars: ${width}`}>
      {line.tab.map((b) => (
        <div class="tab-bar" data-tab={JSON.stringify(b.notes)} data-chords={b.chords.join(' ')}>
          {b.chords.length > 0 && (
            <div class="tab-chords">
              {b.chords.map((c) => (
                <ChordButton name={c} class="chord-name" />
              ))}
            </div>
          )}
          <pre data-strings={line.strings.join('\n')}>
            {b.rows.map((r, n) => (
              <>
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
};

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
      <path d="M12.2 12.5c2 .1 3.4 1.6 3.3 3.6-.1 2-1.7 3.4-3.6 3.3-2-.1-3.4-1.7-3.3-3.6.1-1.9 1.6-3.4 3.6-3.3z" />
    ) : (
      <path d="M8.2 3.3c2.6-.4 5.2-.3 7.7-.1-.2 4.3.2 8.6.1 12.9 2 .1 3.9-.2 5.9-.1-3.1 4.5-6.5 8.7-9.8 13C8.7 24.8 5.3 20.5 2.2 16.1c1.9-.2 3.9 0 5.9-.1-.2-4.2.2-8.5.1-12.7z" transform={t === 'U' ? 'rotate(180 12 16)' : undefined} />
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

type ChoiceProps = { label: string; name: 'speed' | 'sound'; options: { value: string; text: string; icon: Child }[] };
const Choice = ({ label, name, options }: ChoiceProps) => (
  <div class="choice" role="group" aria-label={label}>
    <span class="section-label">{label}</span>
    <div class="segments">
      {options.map((o) => (
        <button type="button" {...{ [`data-${name}`]: o.value }} aria-pressed="false">
          {o.icon}
          {o.text}
        </button>
      ))}
    </div>
  </div>
);

const Practice = ({ song }: { song: Song }) => (
  <div class="practice" data-bpm={song.bpm} data-time={song.time} data-capo={song.capo} hidden>
    <Strum pattern={song.strum} />
    <div class="play-group">
      <button type="button" class="play-button" data-play="" aria-pressed="false">
        <Play />
        <Pause />
        <span data-play-label="">Play</span>
      </button>
      <button type="button" class="tool-button" data-stop="" aria-label="Stop" title="Stop" hidden>
        <Stop />
      </button>
      <button type="button" class="tool-button" data-loop="" aria-pressed="false" aria-label="Loop" title="Loop the bar">
        <Loop />
      </button>
      <button type="button" class="tool-button" data-options="" aria-haspopup="dialog" aria-label="Speed and sound" title="Speed and sound">
        <Options />
      </button>
    </div>
    <dialog class="options" aria-label="Speed and sound">
      <form method="dialog" class="options-body">
        <button class="icon-button options-close" aria-label="Close" title="Close">
          <Close />
        </button>
        <Choice
          label="Speed"
          name="speed"
          options={[
            { value: 'slow', text: 'Slow', icon: <Snail /> },
            { value: 'normal', text: 'Normal', icon: <Bolt /> },
          ]}
        />
        <Choice
          label="Sound"
          name="sound"
          options={[
            { value: 'chords', text: 'Chords', icon: <Note /> },
            { value: 'click', text: 'Click', icon: <Metronome /> },
          ]}
        />
      </form>
    </dialog>
  </div>
);

const ChordPanel = ({ song, list }: { song: Song; list: [string, Chord][] }) => (
  <aside class="chord-panel" aria-label="Chords">
    <button type="button" class="panel-handle" data-hide="" aria-expanded="true" aria-label="Hide chord tools" hidden></button>
    <div class="panel-cards">
      {list.map(([k, chord], i) => (
        <div class="panel-card" data-chord-card={k} hidden={i > 0}>
          <ChordDiagram chord={chord} size="lg" capo={song.capo} />
        </div>
      ))}
    </div>
    <div class="panel-names" role="group" aria-label="Song chords">
      {list.map(([k, chord], i) => (
        <button type="button" class="panel-name" data-strum={k} aria-pressed={String(i === 0)} aria-label={chord.name}>
          <span class="panel-label">{chord.name}</span>
          <ChordDiagram chord={chord} capo={song.capo} />
        </button>
      ))}
    </div>
    <Practice song={song} />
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
  const list = song.chords.flatMap((k): [string, Chord][] => {
    const chord = findChord(k);
    return chord ? [[k, chord]] : [];
  });
  const { first, changes, timing } = playAlong(song);
  return (
    <Layout title={song.title} bare awake>
      <div class="song-page">
        <article class="song">
          <header class="song-header">
            <a href="/" class="icon-button back-link" aria-label="Songs" title="Songs">
              <Back />
            </a>
            <div class="song-heading">
              <h1>{song.title}</h1>
              {(song.artist || song.capo > 0) && (
                <p class="song-meta">
                  {song.artist && <span class="song-by">{song.artist}</span>}
                  {song.capo > 0 && <span class="tag">Capo {song.capo}</span>}
                </p>
              )}
            </div>
            {song.listen && (
              <a href={song.listen} class="icon-button" target="_blank" rel="noopener" aria-label="Listen" title="Listen">
                <Headphones />
              </a>
            )}
            <StarButton slug={song.slug} title={song.title} />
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
