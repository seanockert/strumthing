// Most shapes from @tombatossals/chords-db v0.5.1. MIT License, Copyright (c) 2016 David Rubert.

export type Chord = {
  name: string;
  frets: number[];
  fingers: number[];
  barre?: { fret: number; from: number; to: number };
  baseFret: number;
};

const X = -1;

function chord(
  name: string,
  frets: number[],
  fingers: number[],
  barre?: Chord['barre'],
  baseFret = 1,
): Chord {
  return { name, frets, fingers, barre, baseFret };
}

export const chords: Record<string, Chord> = {
  Em: chord('Em', [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]),
  C: chord('C', [X, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]),
  G: chord('G', [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]),
  D: chord('D', [X, X, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]),
  A: chord('A', [X, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]),
  E: chord('E', [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]),
  Am: chord('Am', [X, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]),
  Dm: chord('Dm', [X, X, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]),

  G7: chord('G7', [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]),
  C7: chord('C7', [X, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]),
  D7: chord('D7', [X, X, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]),
  A7: chord('A7', [X, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]),
  E7: chord('E7', [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]),
  B7: chord('B7', [X, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]),
  Am7: chord('Am7', [X, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]),
  Em7: chord('Em7', [0, 2, 2, 0, 3, 0], [0, 2, 3, 0, 4, 0]),
  Fmaj7: chord('Fmaj7', [X, X, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0]),
  Cmaj7: chord('Cmaj7', [X, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0]),
  Dmaj7: chord('Dmaj7', [X, X, 0, 2, 2, 2], [0, 0, 0, 1, 2, 3]),
  Ebmaj7: chord('Ebmaj7', [X, X, 1, 3, 3, 3], [0, 0, 1, 2, 3, 4]),
  Emaj7: chord('Emaj7', [0, 2, 1, 1, 0, 0], [0, 3, 1, 2, 0, 0]),
  Gmaj7: chord('Gmaj7', [3, 2, 0, 0, 0, 2], [3, 1, 0, 0, 0, 2]),
  Amaj7: chord('Amaj7', [X, 0, 2, 1, 2, 0], [0, 0, 2, 1, 3, 0]),
  Bm7: chord('Bm7', [X, 2, 0, 2, 0, 2], [0, 1, 0, 2, 0, 3]),
  Dm7: chord('Dm7', [X, X, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1], { fret: 1, from: 4, to: 5 }),
  Cm7: chord('Cm7', [X, 1, 3, 1, 2, 1], [0, 1, 3, 1, 2, 1], { fret: 1, from: 1, to: 5 }, 3),
  'C#m7': chord('C#m7', [X, 1, 3, 1, 2, 1], [0, 1, 3, 1, 2, 1], { fret: 1, from: 1, to: 5 }, 4),
  'F#m7': chord('F#m7', [2, 4, 2, 2, 2, 2], [1, 3, 1, 1, 1, 1], { fret: 2, from: 0, to: 5 }),
  Gm7: chord('Gm7', [1, 3, 1, 1, 1, 1], [1, 3, 1, 1, 1, 1], { fret: 1, from: 0, to: 5 }, 3),
  F7: chord('F7', [1, 3, 1, 2, 1, 1], [1, 3, 1, 2, 1, 1], { fret: 1, from: 0, to: 5 }),
  'F#7': chord('F#7', [2, 4, 2, 3, 2, 2], [1, 3, 1, 2, 1, 1], { fret: 2, from: 0, to: 5 }),

  Dsus2: chord('Dsus2', [X, X, 0, 2, 3, 0], [0, 0, 0, 1, 3, 0]),
  Dsus4: chord('Dsus4', [X, X, 0, 2, 3, 3], [0, 0, 0, 1, 2, 3]),
  Asus2: chord('Asus2', [X, 0, 2, 2, 0, 0], [0, 0, 1, 2, 0, 0]),
  Asus4: chord('Asus4', [X, 0, 2, 2, 3, 0], [0, 0, 1, 2, 3, 0]),
  A7sus4: chord('A7sus4', [X, 0, 2, 0, 3, 0], [0, 0, 2, 0, 3, 0]),
  Cadd9: chord('Cadd9', [X, 3, 2, 0, 3, 0], [0, 2, 1, 0, 3, 0]),
  Csus2: chord('Csus2', [X, 3, 0, 0, 3, 3], [0, 1, 0, 0, 2, 3]),
  Esus4: chord('Esus4', [0, 2, 2, 2, 0, 0], [0, 2, 3, 4, 0, 0]),
  E7sus4: chord('E7sus4', [0, 2, 0, 2, 0, 0], [0, 2, 0, 3, 0, 0]),
  Gsus4: chord('Gsus4', [3, 3, 0, 0, 1, 3], [2, 3, 0, 0, 1, 4]),
  Fadd9: chord('Fadd9', [X, X, 3, 2, 1, 3], [0, 0, 3, 2, 1, 4]),
  Gadd9: chord('Gadd9', [3, 0, 0, 2, 0, 3], [2, 0, 0, 1, 0, 3]),

  'D/F#': chord('D/F#', [2, 0, 0, 2, 3, 2], [1, 0, 0, 2, 4, 3]),
  'G/B': chord('G/B', [X, 2, 0, 0, 0, 3], [0, 1, 0, 0, 0, 3]),
  'D/A': chord('D/A', [X, 0, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]),
  'G#+': chord('G#+', [4, X, 2, 1, 1, 0], [3, 0, 2, 1, 1, 0], { fret: 1, from: 3, to: 4 }),
  'D6add9/F#': chord('D6add9/F#', [2, 0, 0, 2, 0, 0], [1, 0, 0, 2, 0, 0]),
  'C/G': chord('C/G', [3, 3, 2, 0, 1, 0], [3, 4, 2, 0, 1, 0]),
  'C/E': chord('C/E', [0, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]),
  'C/B': chord('C/B', [X, 2, 2, 0, 1, 0], [0, 2, 3, 0, 1, 0]),
  'D/C': chord('D/C', [X, 3, 0, 2, 3, 2], [0, 3, 0, 1, 4, 2]),
  'G/F#': chord('G/F#', [2, 2, 0, 0, 0, 3], [1, 2, 0, 0, 0, 3]),
  'Am/G': chord('Am/G', [3, 0, 2, 2, 1, 0], [4, 0, 2, 3, 1, 0]),
  'A/C#': chord('A/C#', [X, 4, 2, 2, 2, 0], [0, 4, 1, 2, 3, 0]),
  'F/C': chord('F/C', [X, 3, 3, 2, 1, 1], [0, 3, 4, 2, 1, 1], { fret: 1, from: 4, to: 5 }),
  'Bb/D': chord('Bb/D', [X, X, 0, 3, 3, 1], [0, 0, 0, 3, 4, 1]),
  'Eb/F': chord('Eb/F', [X, X, 3, 3, 4, 3], [0, 0, 1, 1, 2, 1], { fret: 3, from: 2, to: 5 }),

  F: chord('F', [X, X, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1], { fret: 1, from: 4, to: 5 }),
  Fbarre: chord('F', [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1], { fret: 1, from: 0, to: 5 }),
  Bm: chord('Bm', [X, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1], { fret: 2, from: 1, to: 5 }),
  B: chord('B', [X, 2, 4, 4, 4, 2], [0, 1, 2, 3, 4, 1], { fret: 2, from: 1, to: 5 }),
  Cm: chord('Cm', [X, 1, 3, 3, 2, 1], [0, 1, 3, 4, 2, 1], { fret: 1, from: 1, to: 5 }, 3),
  'F#': chord('F#', [2, 4, 4, 3, 2, 2], [1, 3, 4, 2, 1, 1], { fret: 2, from: 0, to: 5 }),
  Fm: chord('Fm', [1, 3, 3, 1, 1, 1], [1, 3, 4, 1, 1, 1], { fret: 1, from: 0, to: 5 }),
  Gm: chord('Gm', [1, 3, 3, 1, 1, 1], [1, 3, 4, 1, 1, 1], { fret: 1, from: 0, to: 5 }, 3),
  Ab: chord('Ab', [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1], { fret: 1, from: 0, to: 5 }, 4),
  Bb: chord('Bb', [X, 1, 3, 3, 3, 1], [0, 1, 2, 3, 4, 1], { fret: 1, from: 1, to: 5 }),
  'C#': chord('C#', [X, 1, 3, 3, 3, 1], [0, 1, 2, 3, 4, 1], { fret: 1, from: 1, to: 5 }, 4),
  Eb: chord('Eb', [X, 1, 3, 3, 3, 1], [0, 1, 2, 3, 4, 1], { fret: 1, from: 1, to: 5 }, 6),
  Bbm: chord('Bbm', [X, 1, 3, 3, 2, 1], [0, 1, 3, 4, 2, 1], { fret: 1, from: 1, to: 5 }),
  'C#m': chord('C#m', [X, 1, 3, 3, 2, 1], [0, 1, 3, 4, 2, 1], { fret: 1, from: 1, to: 5 }, 4),
  Ebm: chord('Ebm', [X, 1, 3, 3, 2, 1], [0, 1, 3, 4, 2, 1], { fret: 1, from: 1, to: 5 }, 6),
  'F#m': chord('F#m', [2, 4, 4, 2, 2, 2], [1, 3, 4, 1, 1, 1], { fret: 2, from: 0, to: 5 }),
  'G#m': chord('G#m', [1, 3, 3, 1, 1, 1], [1, 3, 4, 1, 1, 1], { fret: 1, from: 0, to: 5 }, 4),
};

const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// One key for all spellings: Gb = F#, Bmin = Bm, Dsus = Dsus4, Gaug = G+
const chordKey = (name: string) =>
  name
    .replace(/min/, 'm')
    .replace(/aug/, '+')
    .replace(/sus(?!\d)/, 'sus4')
    .replace(/([A-G])([#b]?)/g, (_, n, a) => `${(PITCH[n] + (a === '#' ? 1 : a === 'b' ? 11 : 0)) % 12}.`);

const byKey = new Map(Object.entries(chords).map(([id, c]) => [chordKey(id), c]));

// Keeps the spelling from the song, so the diagram and the lyrics match.
export function findChord(name: string): Chord | undefined {
  if (Object.hasOwn(chords, name)) return chords[name];
  const found = byKey.get(chordKey(name));
  return found && { ...found, name };
}

export const roots = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

export const chordGroups: { title: string; note?: string; ids: string[] }[] = [
  { title: 'Basic chords', ids: ['Em', 'C', 'G', 'D', 'A', 'E', 'Am', 'Dm'] },
  { title: 'Sevenths', note: 'A bluesy sound. Good at the end of a line.', ids: ['G7', 'C7', 'D7', 'A7', 'E7', 'B7', 'Am7', 'Em7', 'Bm7', 'Dm7', 'Fmaj7', 'Cmaj7', 'Dmaj7', 'Gmaj7'] },
  { title: 'Sus, add and plus', note: 'Dreamy sounds. Lift, add or move one finger.', ids: ['Dsus2', 'Dsus4', 'Asus2', 'Asus4', 'A7sus4', 'Esus4', 'Cadd9', 'G#+'] },
  { title: 'Slash chords', note: 'A different low note.', ids: ['D/F#', 'G/B', 'D/A', 'C/G', 'Am/G', 'D6add9/F#'] },
  { title: 'Barre chords', note: 'One finger presses many strings.', ids: ['B', 'Bm', 'Bb', 'Cm', 'C#m', 'F', 'Fbarre', 'F#', 'F#m', 'Fm', 'Gm'] },
];
