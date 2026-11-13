import { describe, expect, it } from 'vitest';
import { parse } from './parse';

const lyricSong = `{title: Amazing Grace}
{artist: Traditional}
{level: 1}
{bpm: 80}
{strum: D - D U - U D U}

{verse}
A[G]mazing [G7]grace, how [C]sweet the [G]sound
That [G]saved a wretch like [D]me

{chorus}
I [G]once was lost
`;

const barSong = `{title: Some Modern Song}
{artist: Some Artist}
{level: 2}
{capo: 1}
{bpm: 95}
{strum: D - D U - U D U}
{listen: https://www.youtube.com/watch?v=abc}

{verse}
| G | Em | C | D |

{chorus}
| C | G D | Am |
`;

describe('parse', () => {
  it('parses a full lyric song', () => {
    expect(parse('amazing-grace', lyricSong)).toEqual({
      slug: 'amazing-grace',
      title: 'Amazing Grace',
      artist: 'Traditional',
      level: 1,
      bpm: 80,
      time: '4/4',
      strum: 'D - D U - U D U',
      capo: 0,
      chords: ['G', 'G7', 'C', 'D'],
      sections: [
        {
          label: 'Verse',
          lines: [
            {
              segments: [
                { text: 'A' },
                { chord: 'G', text: 'mazing ' },
                { chord: 'G7', text: 'grace, how ' },
                { chord: 'C', text: 'sweet the ' },
                { chord: 'G', text: 'sound' },
              ],
            },
            {
              segments: [
                { text: 'That ' },
                { chord: 'G', text: 'saved a wretch like ' },
                { chord: 'D', text: 'me' },
              ],
            },
          ],
        },
        { label: 'Chorus', lines: [{ segments: [{ text: 'I ' }, { chord: 'G', text: 'once was lost' }] }] },
      ],
    });
  });

  it('parses a full bar-line song', () => {
    expect(parse('modern', barSong)).toEqual({
      slug: 'modern',
      title: 'Some Modern Song',
      artist: 'Some Artist',
      level: 2,
      bpm: 95,
      time: '4/4',
      strum: 'D - D U - U D U',
      capo: 1,
      listen: 'https://www.youtube.com/watch?v=abc',
      chords: ['G', 'Em', 'C', 'D', 'Am'],
      sections: [
        { label: 'Verse', lines: [{ bars: ['G', 'Em', 'C', 'D'] }] },
        { label: 'Chorus', lines: [{ bars: ['C', 'G D', 'Am'] }] },
      ],
    });
  });

  it('gives no empty first segment for a leading chord', () => {
    const song = parse('s', '{title: T}\n[G]Hello [C]world');
    expect(song.sections[0].lines[0]).toEqual({
      segments: [
        { chord: 'G', text: 'Hello ' },
        { chord: 'C', text: 'world' },
      ],
    });
  });

  it('keeps a trailing chord with empty text', () => {
    const song = parse('s', '{title: T}\nGo [G]home [D]');
    expect(song.sections[0].lines[0]).toEqual({
      segments: [{ text: 'Go ' }, { chord: 'G', text: 'home ' }, { chord: 'D', text: '' }],
    });
  });

  it('puts 2 chords in one bar and counts them', () => {
    const song = parse('s', '{title: T}\n|  G   D | Em |');
    expect(song.sections[0].lines[0]).toEqual({ bars: ['G D', 'Em'] });
    expect(song.chords).toEqual(['G', 'D', 'Em']);
  });

  it('gives unique chords in first-use order across lyrics and bars', () => {
    const song = parse('s', '{title: T}\n{verse}\n[C]a [G]b [C]c\n{chorus}\n| Am | G | F C |');
    expect(song.chords).toEqual(['C', 'G', 'Am', 'F']);
  });

  it('supports section labels and long forms, ignores end tags', () => {
    const text = `{title: T}
{verse: Verse 2}
[G]a
{start_of_chorus}
[C]b
{end_of_chorus}
{start_of_bridge: Middle}
[D]c
{end_of_bridge}
{intro}
| G |
{outro}
| C |`;
    expect(parse('s', text).sections.map((s) => s.label)).toEqual([
      'Verse 2',
      'Chorus',
      'Middle',
      'Intro',
      'Outro',
    ]);
  });

  it('puts lines before any section in a section with label ""', () => {
    const song = parse('s', '{title: T}\n[G]first\n{verse}\n[C]second');
    expect(song.sections.map((s) => s.label)).toEqual(['', 'Verse']);
    expect(song.sections[0].lines).toEqual([{ segments: [{ chord: 'G', text: 'first' }] }]);
  });

  it('drops blank lines and empty sections', () => {
    const song = parse('s', '{title: T}\n{intro}\n\n{verse}\n[G]a\n\n[C]b\n{chorus}\n');
    expect(song.sections).toEqual([
      {
        label: 'Verse',
        lines: [{ segments: [{ chord: 'G', text: 'a' }] }, { segments: [{ chord: 'C', text: 'b' }] }],
      },
    ]);
  });

  it('clamps level to 1..3 with default 1', () => {
    expect(parse('s', '{title: T}').level).toBe(1);
    expect(parse('s', '{title: T}\n{level: 0}').level).toBe(1);
    expect(parse('s', '{title: T}\n{level: 2}').level).toBe(2);
    expect(parse('s', '{title: T}\n{level: 9}').level).toBe(3);
    expect(parse('s', '{title: T}\n{level: x}').level).toBe(1);
  });

  it('clamps capo to 0..7 with default 0', () => {
    expect(parse('s', '{title: T}').capo).toBe(0);
    expect(parse('s', '{title: T}\n{capo: -2}').capo).toBe(0);
    expect(parse('s', '{title: T}\n{capo: 3}').capo).toBe(3);
    expect(parse('s', '{title: T}\n{capo: 12}').capo).toBe(7);
  });

  it('parses bpm as a number and leaves out bad bpm', () => {
    expect(parse('s', '{title: T}\n{bpm: 120}').bpm).toBe(120);
    expect(parse('s', '{title: T}\n{bpm: fast}')).not.toHaveProperty('bpm');
  });

  it('keeps bar lines in a lyric section as timing, not lines', () => {
    const song = parse('s', '{title: T}\n{verse}\n| G | G |\n| C G |\n[G]a [C]b [G]c\n{chorus}\n| C | D |');
    expect(song.sections).toEqual([
      { label: 'Verse', lines: [{ segments: [{ chord: 'G', text: 'a ' }, { chord: 'C', text: 'b ' }, { chord: 'G', text: 'c' }] }], timing: ['G', 'G', 'C G'] },
      { label: 'Chorus', lines: [{ bars: ['C', 'D'] }] },
    ]);
  });

  it('reads the time signature with default 4/4', () => {
    expect(parse('s', '{title: T}\n{time: 3/4}').time).toBe('3/4');
    expect(parse('s', '{title: T}\n{time: 6/8}').time).toBe('6/8');
    expect(parse('s', '{title: T}').time).toBe('4/4');
    expect(parse('s', '{title: T}\n{time: 5/4}').time).toBe('4/4');
    expect(parse('s', '{title: T}\n{time: toString}').time).toBe('4/4');
  });

  it('leaves out optional fields when not set', () => {
    const song = parse('s', '{title: T}');
    for (const key of ['artist', 'bpm', 'strum', 'listen']) expect(song).not.toHaveProperty(key);
  });

  it('ignores unknown tags and # comments', () => {
    const song = parse('s', '{title: T}\n{key: G}\n{comment: hi}\n# a note\n{tempo}\n[G]a');
    expect(song.sections).toEqual([{ label: '', lines: [{ segments: [{ chord: 'G', text: 'a' }] }] }]);
    expect(song).not.toHaveProperty('key');
  });

  it('throws a clear error when title is missing', () => {
    expect(() => parse('no-title', '{artist: A}\n[G]a')).toThrow(/no-title.*title/);
    expect(() => parse('empty', '{title: }')).toThrow(Error);
  });
});
