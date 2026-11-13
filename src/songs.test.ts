import { describe, expect, it } from 'vitest';
import { chords } from './chords';
import { barSlots, type Song } from './parse';
import { getSong, learnerSongs, popSongs, songs } from './songs';

const hasLyrics = (song: Song) =>
  song.sections.some((s) => s.lines.some((l) => 'segments' in l && l.segments.some((seg) => seg.text.trim())));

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

      // One slot per eighth note: the pattern fills exactly one bar.
      it('has a strum pattern that fills one bar', () => {
        expect(song.strum!.split(/\s+/)).toHaveLength(barSlots[song.time]);
        expect(song.strum).toMatch(/^[DU-]( [DU-])*$/);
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

  it.each([
    ['row-row-row-your-boat', ['C', 'G']],
    ['old-macdonald', ['C', 'D', 'G']],
    ['jingle-bells', ['C', 'D', 'G']],
    ['waltzing-matilda', ['C', 'D', 'Em', 'G']],
  ])('%s uses the expected chords', (slug, expected) => {
    expect([...(getSong(slug)?.chords ?? [])].sort()).toEqual(expected);
  });

  it.each([
    ['amazing-grace', '3/4'],
    ['happy-birthday', '3/4'],
    ['perfect', '6/8'],
    ['jingle-bells', '4/4'],
  ])('%s is in %s time', (slug, time) => {
    expect(getSong(slug)?.time).toBe(time);
  });

  // Play-along steps through the timing and lights the lyric chords in turn
  it('learner song sections have bar timing in the same chord order as the lyrics', () => {
    const runs = (cs: string[]) => cs.filter((c, i) => c !== cs[i - 1]);
    for (const song of learnerSongs) {
      for (const s of song.sections) {
        const lyric = s.lines.flatMap((l) => ('segments' in l ? l.segments.flatMap((g) => (g.chord ? [g.chord] : [])) : []));
        const bars = (s.timing ?? []).flatMap((b) => b.split(' '));
        expect(runs(bars), `${song.slug} ${s.label}`).toEqual(runs(lyric));
      }
    }
  });

  it('learner songs have lyrics', () => {
    for (const song of learnerSongs) expect(hasLyrics(song), song.slug).toBe(true);
  });
});

describe('pop songs', () => {
  it('loads all 13 pop songs', () => {
    expect(popSongs).toHaveLength(13);
  });

  it('are all in songs', () => {
    for (const song of popSongs) expect(getSong(song.slug)).toBe(song);
  });

  for (const song of popSongs) {
    describe(song.slug, () => {
      // Lyrics are copyrighted. Bar lines only.
      it('has no lyrics', () => {
        expect(hasLyrics(song)).toBe(false);
        for (const s of song.sections) {
          for (const line of s.lines) expect('bars' in line, s.label).toBe(true);
        }
      });

      it('has artist, bpm, strum and listen', () => {
        expect(song.artist).toBeTruthy();
        expect(song.bpm).toBeGreaterThan(0);
        expect(song.strum).toBeTruthy();
        expect(song.listen).toMatch(/^https:\/\/www\.youtube\.com\/(watch\?v=|results\?search_query=)/);
      });

      it('has max 4 chords if level 1 or 2', () => {
        if (song.level <= 2) expect(song.chords.length).toBeLessThanOrEqual(4);
      });
    });
  }
});
