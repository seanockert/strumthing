// Parse a ChordPro subset (.cho) into a Song. See PLAN.md "Song format".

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

export function parse(slug: string, text: string): Song {
  const meta: Record<string, string> = {};
  const sections: Section[] = [{ label: '', lines: [] }];
  const chords: string[] = [];
  const addChord = (c: string) => {
    if (c && !chords.includes(c)) chords.push(c);
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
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

    const current = sections[sections.length - 1];
    if (line.startsWith('|')) {
      const bars = parseBars(line);
      bars.forEach((b) => b.split(' ').forEach(addChord));
      current.lines.push({ bars });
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
  // A section with lyrics: each bar line is the timing of the lyric line below it
  for (const s of sections) {
    if (!s.lines.some((l) => 'segments' in l)) continue;
    let bars: string[] = [];
    const lines: Line[] = [];
    for (const l of s.lines) {
      if ('bars' in l) {
        bars.push(...l.bars);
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
