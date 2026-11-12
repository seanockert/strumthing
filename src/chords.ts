// Chord shapes for guitar, standard tuning, right-handed.
// Shapes copied by hand from @tombatossals/chords-db v0.5.1 (MIT License,
// Copyright (c) 2016 David Rubert). Some fingers changed to common beginner
// fingering. The package is not a dependency.

export type Chord = {
  name: string;
  // Index 0 = low E string, 5 = high E string.
  // -1 = muted, 0 = open, n = fret relative to baseFret (1 = first fret shown).
  frets: number[];
  // 0 = no finger, 1 = index to 4 = little finger.
  fingers: number[];
  // One finger across strings `from` to `to` (string indexes) at `fret`.
  barre?: { fret: number; from: number; to: number };
  // Fret number of the top row. 1 = nut.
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
  return barre ? { name, frets, fingers, barre, baseFret } : { name, frets, fingers, baseFret };
}

export const chords: Record<string, Chord> = {
  // Easy group
  Em: chord('Em', [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]),
  C: chord('C', [X, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]),
  G: chord('G', [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]),
  D: chord('D', [X, X, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]),
  A: chord('A', [X, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]),
  E: chord('E', [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]),
  Am: chord('Am', [X, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]),
  Dm: chord('Dm', [X, X, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]),

  // Sevenths
  G7: chord('G7', [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]),
  C7: chord('C7', [X, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]),
  D7: chord('D7', [X, X, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]),
  A7: chord('A7', [X, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]),
  E7: chord('E7', [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]),
  B7: chord('B7', [X, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]),
  Am7: chord('Am7', [X, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]),
  Em7: chord('Em7', [0, 2, 2, 0, 3, 0], [0, 2, 3, 0, 4, 0]),
  Fmaj7: chord('Fmaj7', [X, X, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0]),

  // Sus and add
  Dsus2: chord('Dsus2', [X, X, 0, 2, 3, 0], [0, 0, 0, 1, 3, 0]),
  Dsus4: chord('Dsus4', [X, X, 0, 2, 3, 3], [0, 0, 0, 1, 2, 3]),
  Asus2: chord('Asus2', [X, 0, 2, 2, 0, 0], [0, 0, 1, 2, 0, 0]),
  Asus4: chord('Asus4', [X, 0, 2, 2, 3, 0], [0, 0, 1, 2, 3, 0]),
  A7sus4: chord('A7sus4', [X, 0, 2, 0, 3, 0], [0, 0, 2, 0, 3, 0]),
  Cadd9: chord('Cadd9', [X, 3, 2, 0, 3, 0], [0, 2, 1, 0, 3, 0]),

  // Slash chords
  'D/F#': chord('D/F#', [2, 0, 0, 2, 3, 2], [1, 0, 0, 2, 4, 3]),
  // Horse with No Name
  'D6add9/F#': chord('D6add9/F#', [2, 0, 0, 2, 0, 0], [1, 0, 0, 2, 0, 0]),

  // Barre chords
  F: chord('F', [X, X, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1], { fret: 1, from: 4, to: 5 }),
  Fbarre: chord('F', [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1], { fret: 1, from: 0, to: 5 }),
  Bm: chord('Bm', [X, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1], { fret: 2, from: 1, to: 5 }),
};

// First chords to learn, in teaching order.
export const easyChords: string[] = ['Em', 'C', 'G', 'D', 'A', 'E', 'Am', 'Dm'];
