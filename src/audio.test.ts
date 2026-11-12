import { beforeAll, describe, expect, it } from 'vitest';

// Load public/audio.js with stub globals. No AudioContext is made until a tap.
type Audio = { noteFor: (s: number, f: unknown, capo?: unknown) => number | null; parseFrets: (s: string) => (number | null)[] };
let audio: Audio;

beforeAll(async () => {
  const g = globalThis as any;
  g.window = {};
  g.document = { addEventListener() {} };
  // @ts-ignore plain JS file, no types
  await import('../public/audio.js');
  audio = g.window.chordAudio;
});

describe('audio note math', () => {
  it('maps open strings to standard tuning', () => {
    expect([0, 1, 2, 3, 4, 5].map((s) => audio.noteFor(s, 0))).toEqual([40, 45, 50, 55, 59, 64]);
  });

  it('gives G with no capo', () => {
    const frets = audio.parseFrets('3,2,0,0,0,3');
    expect(frets.map((f, s) => audio.noteFor(s, f))).toEqual([43, 47, 50, 55, 59, 67]);
  });

  it('adds the capo and skips muted strings', () => {
    const frets = audio.parseFrets('x,3,2,0,1,0');
    expect(frets[0]).toBeNull();
    expect(frets.map((f, s) => audio.noteFor(s, f, '2'))).toEqual([null, 50, 54, 57, 62, 66]);
    expect(audio.noteFor(0, 'x')).toBeNull();
  });
});
