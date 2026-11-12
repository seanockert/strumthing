import { describe, expect, it } from 'vitest';
import { chords, easyChords } from './chords';

// MIDI notes of open strings, low E to high E.
const OPEN = [40, 45, 50, 55, 59, 64];
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Intervals from root for each chord quality.
const QUALITY: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  add9: [0, 2, 4, 7],
  '6add9': [0, 2, 4, 7, 9],
};

function pitchClass(note: string): number {
  const base = PC[note[0]];
  const acc = note[1] === '#' ? 1 : note[1] === 'b' ? -1 : 0;
  return (base + acc + 12) % 12;
}

// Parse "D6add9/F#" into root, allowed pitch classes and bass.
function parseName(name: string) {
  const m = name.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);
  if (!m) throw new Error(`Bad name ${name}`);
  const [, root, quality, bass] = m;
  const intervals = QUALITY[quality];
  if (!intervals) throw new Error(`Unknown quality ${quality}`);
  const r = pitchClass(root);
  const allowed = new Set(intervals.map((i) => (r + i) % 12));
  const bassPc = bass ? pitchClass(bass) : r;
  allowed.add(bassPc);
  return { root: r, allowed, bass: bassPc };
}

function notes(c: (typeof chords)[string]): number[] {
  return c.frets.flatMap((f, s) => (f < 0 ? [] : [OPEN[s] + (f === 0 ? 0 : c.baseFret - 1 + f)]));
}

describe('chords', () => {
  for (const [key, c] of Object.entries(chords)) {
    describe(key, () => {
      it('has 6 frets and 6 fingers', () => {
        expect(c.frets).toHaveLength(6);
        expect(c.fingers).toHaveLength(6);
      });

      it('has valid frets and fingers', () => {
        expect(c.baseFret).toBeGreaterThanOrEqual(1);
        c.frets.forEach((f, s) => {
          const finger = c.fingers[s];
          expect(f).toBeGreaterThanOrEqual(-1);
          expect(f).toBeLessThanOrEqual(5);
          expect(finger).toBeGreaterThanOrEqual(0);
          expect(finger).toBeLessThanOrEqual(4);
          if (f <= 0) expect(finger, `string ${s}`).toBe(0);
          else expect(finger, `string ${s}`).toBeGreaterThan(0);
        });
      });

      it('has a valid barre', () => {
        if (!c.barre) return;
        const { fret, from, to } = c.barre;
        expect(from).toBeLessThan(to);
        expect(from).toBeGreaterThanOrEqual(0);
        expect(to).toBeLessThanOrEqual(5);
        const barreFinger = c.fingers[from];
        expect(c.frets[from]).toBe(fret);
        expect(c.frets[to]).toBe(fret);
        for (let s = from; s <= to; s++) {
          expect(c.frets[s], `string ${s}`).toBeGreaterThanOrEqual(fret);
          if (c.frets[s] === fret) expect(c.fingers[s]).toBe(barreFinger);
        }
      });

      it('plays plausible notes', () => {
        const { root, allowed, bass } = parseName(c.name);
        const pcs = notes(c).map((n) => n % 12);
        expect(pcs.length).toBeGreaterThanOrEqual(3);
        expect(pcs).toContain(root);
        for (const pc of pcs) expect(allowed.has(pc), `pitch class ${pc}`).toBe(true);
        expect(Math.min(...notes(c)) % 12, 'bass note').toBe(bass);
      });
    });
  }

  it('has every easy chord', () => {
    expect(easyChords).toEqual(['Em', 'C', 'G', 'D', 'A', 'E', 'Am', 'Dm']);
    for (const k of easyChords) expect(chords[k], k).toBeDefined();
  });

  it('has the required chords', () => {
    const required = [
      'G7', 'C7', 'D7', 'A7', 'E7', 'B7', 'Am7', 'Em7', 'Dsus2', 'Dsus4', 'Asus2',
      'Asus4', 'A7sus4', 'Cadd9', 'F', 'Fbarre', 'Bm', 'D/F#',
    ];
    for (const k of required) expect(chords[k], k).toBeDefined();
  });
});
