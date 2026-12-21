// ChordPro subset and pasted chord sheets. See PLAN.md "Song format".

export type Segment = { chord?: string; text: string };
// timing: bars of a lyric line, for play-along. Not shown.
// notes: [place in the bar 0-1, string (0 = low E), fret]
export type TabBar = { chords: string[]; rows: string[]; notes: [number, number, number][]; lyric?: string };
export type TabLine = { strings: string[]; tab: TabBar[] };
export type Line = { segments: Segment[]; timing?: string[] } | { bars: string[] } | TabLine;
export type Section = { label: string; lines: Line[] };
export type Time = '4/4' | '3/4' | '6/8';


export type Song = {
  slug: string;
  title: string;
  artist?: string;
  level: 1 | 2 | 3;
  bpm?: number; // 6/8: dotted-quarter beats
  time: Time;
  strum: string;
  capo: number;
  listen?: string;
  chords: string[]; // unique, in first-use order
  sections: Section[];
};

const SECTIONS = ['verse', 'chorus', 'bridge', 'intro', 'outro'];
// No {strum:} tag: down on each beat
const STRUM: Record<Time, string> = { '4/4': 'D - D - D - D -', '3/4': 'D - D - D -', '6/8': 'D - - D - -' };

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// "A[G]mazing [G7]grace"
function parseSegments(line: string): Segment[] {
  const segments: Segment[] = [];
  const re = /\[([^\]]*)\]/g;
  let last = 0;
  let chord: string | undefined;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    const text = line.slice(last, m.index);
    if (chord !== undefined || text) segments.push(chord ? { chord, text } : { text });
    chord = m[1].trim() || undefined;
    last = re.lastIndex;
  }
  const text = line.slice(last);
  if (chord !== undefined || text) segments.push(chord ? { chord, text } : { text });
  return segments;
}

// "| G | G D | Em |" -> ['G', 'G D', 'Em']
function parseBars(line: string): string[] {
  return line
    .split('|')
    .map((b) => b.trim().split(/\s+/).filter(Boolean).join(' '))
    .filter(Boolean);
}

// G, F#m7, Cadd9, Bbmaj7, D/F#
const CHORD = /^[A-G][#b]?(?:maj|min|m|dim|aug|sus|add|[#b]?\d)*(?:\/[A-G][#b]?)?$/;
// Allowed on a chord line: x2, (x2), N.C., -
const FILLER = /^(?:\(?x\d+\)?|N\.?C\.?|-+)$/i;
const NAMED = /^((?:pre-?chorus|verse|chorus|bridge|intro|outro|interlude|instrumental|solo|hook|refrain)(?:\s+\d+)?)\s*:$/i;

// Empty: not a chord line
function chordLine(line: string): string[] {
  const words = line.split(/\s+/).filter(Boolean);
  if (!words.every((w) => CHORD.test(w) || FILLER.test(w))) return [];
  return words.filter((w) => CHORD.test(w));
}

const TAB_ROW = /-{3}/;
const STRINGS = ['e', 'B', 'G', 'D', 'A', 'E'];

// Frets in a tab row. "10"-"15" is one fret, other digit runs are notes in turn ("023" = 0, 2, 3).
const frets = (row: string) => [...row.matchAll(/1[0-5]|\d/g)].map((m) => [m.index, Number(m[0])]);

// 6 tab rows (high e first). Optional: a chord line above, a lyric line below ("words | words", one part per bar).
// Bars split at "|" in the top row.
function parseTab(rows: string[], chordRow = '', lyricRow = ''): TabLine {
  const lyrics = lyricRow.split('|').map((w) => w.trim());
  const head = /^\s*([A-Ga-g][#b]?)?\s*[|:]?/;
  const strings = rows.map((r) => r.match(head)?.[1] ?? '');
  const offset = rows[0].match(head)![0].length;
  const body = rows.map((r) => {
    const b = r.replace(head, '');
    return b.includes('|') ? b.slice(0, b.lastIndexOf('|')) : b.trimEnd();
  });
  const ends = [...body[0].matchAll(/\|/g)].map((m) => m.index);
  ends.push(Math.max(...body.map((b) => b.length)));
  const tab: TabBar[] = [];
  let from = 0;
  for (const to of ends) {
    const slice = body.map((b) => b.slice(from, to));
    const width = to - from;
    const chords = chordRow.slice(offset + from, offset + to).split(/\s+/).filter((w) => CHORD.test(w));
    if (width > 0) {
      const notes = slice
        .flatMap((r, i) => frets(r).map(([at, f]): [number, number, number] => [at / width, 5 - i, f]))
        .sort((a, b) => a[0] - b[0]);
      const lyric = lyrics[tab.length];
      tab.push({ chords, rows: slice, notes, ...(lyric && { lyric }) });
    }
    from = to + 1;
  }
  return { strings: strings.every(Boolean) ? strings : STRINGS, tab };
}

// "G D Em C x2" -> 2
const repeats = (line: string) => clamp(Number(line.match(/\(?x(\d+)\)?\s*$/i)?.[1] ?? 1), 1, 8);

// "[Verse]", "[Chorus 2]" or "Verse:". "[G]" is a chord.
function sectionLabel(line: string): string | undefined {
  const label = line.match(/^\[([^\]]+)\]$/)?.[1].trim();
  if (label) return CHORD.test(label) ? undefined : label;
  return line.match(NAMED)?.[1];
}

const isLyric = (line: string) =>
  line !== '' &&
  !/^[#{|]/.test(line) &&
  !line.includes('[') &&
  sectionLabel(line) === undefined &&
  chordLine(line).length === 0;

// A chord above a space moves to the next word. A chord after the lyrics goes last.
function overLyrics(chordRow: string, lyricRow: string): Segment[] {
  const indent = lyricRow.length - lyricRow.trimStart().length;
  const lyric = lyricRow.trim();
  const segments: Segment[] = [];
  let last = 0;
  let chord: string | undefined;
  const push = (text: string) => {
    if (chord) segments.push({ chord, text: text || ' ' });
    else if (text) segments.push({ text });
  };
  for (const m of chordRow.matchAll(/\S+/g)) {
    if (!CHORD.test(m[0])) continue;
    let at = clamp(m.index - indent, last, lyric.length);
    while (lyric[at] === ' ') at++;
    push(lyric.slice(last, at));
    chord = m[0];
    last = at;
  }
  push(lyric.slice(last));
  return segments;
}

export function parse(slug: string, text: string): Song {
  const meta: Record<string, string> = {};
  const sections: Section[] = [{ label: '', lines: [] }];
  const chords: string[] = [];
  const addChord = (c: string) => {
    if (c && !chords.includes(c)) chords.push(c);
  };

  // Bar lines written with "|". In a section with lyrics, they are timing.
  const written = new Set<Line>();
  const rows = text.split(/\r?\n/).map((r) => r.replace(/\t/g, '    '));
  let inTab = false;
  let chordRow = '';

  for (let i = 0; i < rows.length; i++) {
    const line = rows[i].trim();
    if (!line || line.startsWith('#')) continue;

    if (inTab && !/^\{\s*(end_of_tab|eot)\s*\}$/i.test(line)) {
      if (!TAB_ROW.test(line)) {
        const row = rows[i].replace(/\|/g, ' '); // chord rows may mark bars with "|"
        chordRow = chordLine(row).length ? row : '';
        continue;
      }
      const group = [rows[i]];
      while (group.length < 6 && TAB_ROW.test(rows[i + 1] ?? '')) group.push(rows[++i]);
      if (group.length === 6) {
        const below = rows[i + 1]?.trim() ?? '';
        const lyricRow = below.includes('|') && !TAB_ROW.test(below) ? (i++, below) : '';
        const tab = parseTab(group, chordRow, lyricRow);
        tab.tab.forEach((b) => b.chords.forEach(addChord));
        sections[sections.length - 1].lines.push(tab);
      }
      chordRow = '';
      continue;
    }

    const tag = line.match(/^\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}$/);
    if (tag) {
      const name = tag[1].toLowerCase();
      const value = tag[2] ?? '';
      if (['start_of_tab', 'sot', 'end_of_tab', 'eot'].includes(name)) {
        inTab = name === 'start_of_tab' || name === 'sot';
        continue;
      }
      const kind = name.startsWith('start_of_') ? name.slice(9) : name;
      if (SECTIONS.includes(kind)) {
        const label = value || kind[0].toUpperCase() + kind.slice(1);
        sections.push({ label, lines: [] });
      } else if (!name.startsWith('end_of_')) {
        meta[name] = value;
      }
      continue;
    }

    const label = sectionLabel(line);
    if (label) {
      sections.push({ label, lines: [] });
      continue;
    }

    const current = sections[sections.length - 1];
    const names = chordLine(line);
    if (line.startsWith('|')) {
      const bars = parseBars(line);
      bars.forEach((b) => b.split(' ').forEach(addChord));
      const l = { bars };
      written.add(l);
      current.lines.push(l);
    } else if (names.length) {
      // Pasted sheet. No lyric line below: one bar per chord.
      names.forEach(addChord);
      const below = rows[i + 1] ?? '';
      if (isLyric(below.trim())) current.lines.push({ segments: overLyrics(rows[i], rows[++i]) });
      else for (let n = repeats(line); n > 0; n--) current.lines.push({ bars: names });
    } else {
      const segments = parseSegments(line);
      segments.forEach((s) => s.chord && addChord(s.chord));
      current.lines.push({ segments });
    }
  }

  if (!meta.title) throw new Error(`Song "${slug}" has no {title: ...} tag`);

  const level = Number.parseInt(meta.level, 10);
  const capo = Number.parseInt(meta.capo, 10);
  const bpm = Number.parseFloat(meta.bpm);
  const time = (['4/4', '3/4', '6/8'].includes(meta.time) ? meta.time : '4/4') as Time;
  // Lyric line timing: the "|" bar lines above it, else one bar per chord, else the held chord
  let held: string | undefined;
  const lastChord = (bars: string[]) => bars.at(-1)?.split(' ').at(-1) ?? held;
  for (const s of sections) {
    const lyric = s.lines.some((l) => 'segments' in l);
    let bars: string[] = [];
    const lines: Line[] = [];
    for (const l of s.lines) {
      if ('tab' in l) {
        held = lastChord(l.tab.flatMap((b) => b.chords));
        lines.push(l);
        continue;
      }
      if ('bars' in l) {
        held = lastChord(l.bars);
        if (lyric && written.has(l)) bars.push(...l.bars);
        else lines.push(l);
        continue;
      }
      const own = l.segments.flatMap((g) => (g.chord ? [g.chord] : []));
      const timing = bars.length ? bars : own.length ? own : held ? [held] : [];
      held = lastChord(timing);
      lines.push({ ...l, timing });
      bars = [];
    }
    s.lines = lines;
  }
  const kept = sections.filter((s) => s.lines.length > 0);

  return {
    slug,
    title: meta.title,
    ...(meta.artist && { artist: meta.artist }),
    level: (Number.isNaN(level) ? 1 : clamp(level, 1, 3)) as 1 | 2 | 3,
    ...(Number.isFinite(bpm) && bpm > 0 && { bpm }),
    time,
    strum: meta.strum || STRUM[time],
    capo: Number.isNaN(capo) ? 0 : clamp(capo, 0, 7),
    ...(meta.listen && { listen: meta.listen }),
    chords,
    sections: kept,
  };
}
