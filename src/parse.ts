// Parse a ChordPro subset (.cho) into a Song. See PLAN.md "Song format".
// Also reads pasted chord sheets: a line of chord names above a lyric line.

export type Segment = { chord?: string; text: string };
// timing: the bars of a lyric line, for play-along. Not shown.
export type Line = { segments: Segment[]; timing?: string[] } | { bars: string[] };
export type Section = { label: string; lines: Line[] };
export type Time = '4/4' | '3/4' | '6/8';

// Eighth-note strum slots in one bar.
export const barSlots: Record<Time, number> = { '4/4': 8, '3/4': 6, '6/8': 6 };

export type Song = {
  slug: string;
  title: string;
  artist?: string;
  level: 1 | 2 | 3;
  bpm?: number; // 6/8: dotted-quarter beats
  time: Time;
  strum?: string;
  capo: number;
  listen?: string;
  chords: string[]; // unique, in first-use order
  sections: Section[];
};

const SECTIONS = ['verse', 'chorus', 'bridge', 'intro', 'outro'];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// Parse "A[G]mazing [G7]grace" into segments. No empty first segment.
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

// Parse "| G | G D | Em |" into ['G', 'G D', 'Em'].
function parseBars(line: string): string[] {
  return line
    .split('|')
    .map((b) => b.trim().split(/\s+/).filter(Boolean).join(' '))
    .filter(Boolean);
}

// A chord name on a chord sheet: G, F#m7, Cadd9, Bbmaj7, D/F#.
const CHORD = /^[A-G][#b]?(?:maj|min|m|dim|aug|sus|add|[#b]?\d)*(?:\/[A-G][#b]?)?$/;
// Not a chord, but allowed on a chord line: x2, (x2), N.C., -
const FILLER = /^(?:\(?x\d+\)?|N\.?C\.?|-+)$/i;
const NAMED = /^((?:pre-?chorus|verse|chorus|bridge|intro|outro|interlude|instrumental|solo|hook|refrain)(?:\s+\d+)?)\s*:$/i;

// Chord names of a chord-only line ("G    D/F#   Em"). Empty: not a chord line.
function chordLine(line: string): string[] {
  const words = line.split(/\s+/).filter(Boolean);
  if (!words.every((w) => CHORD.test(w) || FILLER.test(w))) return [];
  return words.filter((w) => CHORD.test(w));
}

// "G D Em C x2": how many times to play the line. 1 with no "x" word.
const repeats = (line: string) => clamp(Number(line.match(/\(?x(\d+)\)?\s*$/i)?.[1] ?? 1), 1, 8);

// Section label of "[Verse]", "[Chorus 2]" or "Verse:". "[G]" is a chord, not a label.
function sectionLabel(line: string): string | undefined {
  const label = line.match(/^\[([^\]]+)\]$/)?.[1].trim();
  if (label) return CHORD.test(label) ? undefined : label;
  return line.match(NAMED)?.[1];
}

// A plain lyric line: text with no tag, label, bar line or chords.
const isLyric = (line: string) =>
  line !== '' &&
  !/^[#{|]/.test(line) &&
  !line.includes('[') &&
  sectionLabel(line) === undefined &&
  chordLine(line).length === 0;

// Put each chord of a chord line on the lyric character below it.
// A chord above a space moves to the next word. A chord after the end of the lyrics goes last.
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

  for (let i = 0; i < rows.length; i++) {
    const line = rows[i].trim();
    if (!line || line.startsWith('#')) continue;

    const tag = line.match(/^\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}$/);
    if (tag) {
      const name = tag[1].toLowerCase();
      const value = tag[2] ?? '';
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
      // Pasted sheet. Lyric line below: chords above the words. No lyric line: one bar for each chord.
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
  const time = (Object.hasOwn(barSlots, meta.time ?? '') ? meta.time : '4/4') as Time;
  // A section with lyrics: each "|" bar line is the timing of the lyric line below it
  for (const s of sections) {
    if (!s.lines.some((l) => 'segments' in l)) continue;
    let bars: string[] = [];
    const lines: Line[] = [];
    for (const l of s.lines) {
      if ('bars' in l && written.has(l)) {
        bars.push(...l.bars);
        continue;
      }
      if ('bars' in l) {
        lines.push(l); // pasted chord line: shown
        continue;
      }
      lines.push(bars.length ? { ...l, timing: bars } : l);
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
    ...(meta.strum && { strum: meta.strum }),
    capo: Number.isNaN(capo) ? 0 : clamp(capo, 0, 7),
    ...(meta.listen && { listen: meta.listen }),
    chords,
    sections: kept,
  };
}
