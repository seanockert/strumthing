import { beforeAll, describe, expect, it } from 'vitest';

// Load public/audio.js with stub globals. No AudioContext is made until a tap.
type Audio = {
  noteFor: (s: number, f: unknown, capo?: unknown) => number | null;
  parseFrets: (s: string) => (number | null)[];
  strum: (frets: (number | null)[], capo?: unknown, opts?: { up?: boolean; gain?: number; when?: number }) => void;
};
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

describe('strum', () => {
  // Stub AudioContext: log each note start time and gain.
  const log: { when: number; gain: number; buf: unknown }[] = [];
  beforeAll(() => {
    const node = () => ({ connect: (n: any) => n, gain: { value: 1 }, frequency: {}, type: '' });
    (globalThis as any).window.AudioContext = class {
      sampleRate = 8000;
      currentTime = 1;
      state = 'running';
      destination = node();
      createGain = () => node();
      createBiquadFilter = () => node();
      createDynamicsCompressor = () => node();
      createBuffer = (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) });
      createBufferSource() {
        const src: any = node();
        src.connect = (g: any) => ((src.vol = g), g);
        src.start = (when: number) => log.push({ when, gain: src.vol.gain.value, buf: src.buffer });
        return src;
      }
    };
  });

  it('strums down at once by default', () => {
    log.length = 0;
    audio.strum(audio.parseFrets('x,3,2,0,1,0'));
    expect(log).toHaveLength(5);
    expect(log[0].when).toBeCloseTo(1.01);
    expect(log.every((n) => n.gain === 1)).toBe(true);
  });

  it('plays up strums high to low, at a set time and gain', () => {
    const top = [null, null, 0, 0, 0, 0];
    log.length = 0;
    audio.strum(top);
    const down = log.map((n) => n.buf);
    log.length = 0;
    audio.strum(top, 0, { up: true, gain: 0.6, when: 2 });
    expect(log.map((n) => down.indexOf(n.buf))).toEqual([3, 2, 1, 0]);
    expect(log.map((n) => n.when)).toEqual([2, 2.035, 2.07, 2.105].map((t) => expect.closeTo(t, 6)));
    expect(log.every((n) => n.gain === 0.6)).toBe(true);
  });
});
