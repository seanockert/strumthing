export type Segment = { chord?: string; text: string };
export type TabBar = { chords: string[]; rows: string[]; notes: [number, number, number][]; lyric?: string };
export type TabLine = { strings: string[]; tab: TabBar[] };
export type Line = { segments: Segment[]; timing?: string[] } | { bars: string[] } | TabLine;
export type Section = { label: string; lines: Line[] };
export type Time = '4/4' | '3/4' | '6/8';

export type Song = {
  slug: string;
  title: string;
  artist?: string;
  bpm?: number;
  time: Time;
  strum: string;
  capo: number;
  listen?: string;
  chords: string[];
  sections: Section[];
};

const SECTIONS = ['verse', 'chorus', 'bridge', 'intro', 'outro'];
const STRUM: Record<Time, string> = { '4/4': 'D - D - D - D -', '3/4': 'D - D - D -', '6/8': 'D - - D - -' };

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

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

function parseBars(line: string): string[] {
  return line
    .split('|')
    .map((b) => b.trim().split(/\s+/).filter(Boolean).join(' '))
    .filter(Boolean);
}

const CHORD = /^[A-G][#b]?(?:maj|min|m|dim|aug|sus|add|\+|[#b]?\d)*(?:\/[A-G][#b]?)?$/;
const FILLER = /^(?:\(?x\d+\)?|N\.?C\.?|-+)$/i;
const NAMED = /^((?:pre-?chorus|verse|chorus|bridge|intro|outro|interlude|instrumental|solo|hook|refrain)(?:\s+\d+)?)\s*:$/i;

function chordLine(line: string): string[] {
  const words = line.split(/\s+/).filter(Boolean);
  if (!words.every((w) => CHORD.test(w) || FILLER.test(w))) return [];
  return words.filter((w) => CHORD.test(w));
}

const TAB_ROW = /-{3}/;
const STRINGS = ['e', 'B', 'G', 'D', 'A', 'E'];

export const frets = (row: string) => [...row.matchAll(/1[0-5]|\d/g)].map((m) => [m.index, Number(m[0])]);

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

// Bars for each line. Chords in `shared` groups are one bar together, also across lines. Other chords are one bar each.
function groupBars(lines: string[][], shared: string[][]): string[][] {
  const all = lines.flat();
  let at = 0;
  let end = 0;
  return lines.map((own) => {
    end += own.length;
    const bars: string[] = [];
    while (at < end) {
      const group = shared.find((g) => g.every((c, k) => all[at + k] === c)) ?? [all[at]];
      bars.push(group.join(' '));
      at += group.length;
    }
    return bars;
  });
}

const repeats = (line: string) => clamp(Number(line.match(/\(?x(\d+)\)?\s*$/i)?.[1] ?? 1), 1, 8);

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

  const written = new Set<Line>();
  const rows = text.split(/\r?\n/).map((r) => r.replace(/\t/g, '    '));
  const stanzas = new Set<Line>(); // First lyric lines after an empty row
  let gap = false;
  let inTab = false;
  let chordRow = '';

  for (let i = 0; i < rows.length; i++) {
    const line = rows[i].trim();
    if (!line) gap = true;
    if (!line || line.startsWith('#')) continue;
    const afterGap = gap;
    gap = false;

    if (inTab && !/^\{\s*(end_of_tab|eot)\s*\}$/i.test(line)) {
      if (!TAB_ROW.test(line)) {
        const row = rows[i].replace(/\|/g, ' ');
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
      names.forEach(addChord);
      const below = rows[i + 1] ?? '';
      if (isLyric(below.trim())) current.lines.push({ segments: overLyrics(rows[i], rows[++i]) });
      else for (let n = repeats(line); n > 0; n--) current.lines.push({ bars: names });
    } else {
      const segments = parseSegments(line);
      segments.forEach((s) => s.chord && addChord(s.chord));
      const l = { segments };
      if (afterGap) stanzas.add(l);
      current.lines.push(l);
    }
  }

  if (!meta.title) throw new Error(`Song "${slug}" has no {title: ...} tag`);

  const capo = Number.parseInt(meta.capo, 10);
  const bpm = Number.parseFloat(meta.bpm);
  const time = (['4/4', '3/4', '6/8'].includes(meta.time) ? meta.time : '4/4') as Time;
  const shared = parseBars(meta.bars ?? '')
    .map((b) => b.split(' '))
    .sort((a, b) => b.length - a.length);
  let held: string | undefined;
  const lastChord = (bars: string[]) => bars.at(-1)?.split(' ').at(-1) ?? held;
  for (const s of sections) {
    const lyric = s.lines.some((l) => 'segments' in l);
    const own = s.lines.map((l) => ('segments' in l ? l.segments.flatMap((g) => (g.chord ? [g.chord] : [])) : []));
    const guess = groupBars(own, s.lines.some((l) => written.has(l)) ? [] : shared);
    let sung = false;
    let bars: string[] = [];
    const lines: Line[] = [];
    for (const [i, l] of s.lines.entries()) {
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
      sung = own[i].length > 0 || (sung && !stanzas.has(l));
      // With {bars}, a line with no chords is sung in the bar before it
      const guessed = own[i].length > 0 || (shared.length > 0 && sung);
      const timing = bars.length ? bars : guessed ? guess[i] : held ? [held] : [];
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
    ...(Number.isFinite(bpm) && bpm > 0 && { bpm }),
    time,
    strum: meta.strum || STRUM[time],
    capo: Number.isNaN(capo) ? 0 : clamp(capo, 0, 7),
    ...(meta.listen && { listen: meta.listen }),
    chords,
    sections: kept,
  };
}
