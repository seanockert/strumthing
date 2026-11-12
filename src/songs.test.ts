import { describe, expect, it } from 'vitest';
import { chords } from './chords';
import { getSong, learnerSongs, songs } from './songs';

describe('songs', () => {
  it('loads all 11 learner songs', () => {
    expect(learnerSongs).toHaveLength(11);
  });

  it('sorts by level then title', () => {
    const keys = songs.map((s) => [s.level, s.title] as const);
    const sorted = [...keys].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
    expect(keys).toEqual(sorted);
  });

  it('has unique slugs', () => {
    const slugs = songs.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('finds a song by slug', () => {
    expect(getSong('amazing-grace')?.title).toBe('Amazing Grace');
    expect(getSong('nope')).toBeUndefined();
  });

  for (const song of songs) {
    describe(song.slug, () => {
      it('has title, level, bpm and strum', () => {
        expect(song.title).toBeTruthy();
        expect([1, 2, 3]).toContain(song.level);
        expect(song.bpm).toBeGreaterThan(0);
        expect(song.strum).toBeTruthy();
      });

      it('has at least one section with chords', () => {
        expect(song.sections.length).toBeGreaterThan(0);
        expect(song.chords.length).toBeGreaterThan(0);
      });

      it('uses only chords from chords.ts', () => {
        const missing = song.chords.filter((c) => !chords[c]);
        expect(missing).toEqual([]);
      });
    });
  }

  it('learner songs have lyrics', () => {
    for (const song of learnerSongs) expect(song.hasLyrics, song.slug).toBe(true);
  });
});
