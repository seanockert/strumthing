// All songs. Each .cho file in songs/learner/ and songs/pop/ is bundled as text and parsed at startup.
// Slug = file name without .cho.
import { learnerFiles, popFiles } from './songs.gen';
import { parse, type Song } from './parse';

const byLevelThenTitle = (a: Song, b: Song) =>
  a.level - b.level || a.title.localeCompare(b.title);

const load = (files: Record<string, string>): Song[] =>
  Object.entries(files)
    .map(([slug, text]) => parse(slug, text))
    .sort(byLevelThenTitle);

// Easy songs a child knows. Public-domain songs have full lyrics.
// Songs in copyright have chords and sections only.
export const learnerSongs: Song[] = load(learnerFiles);

// Modern songs: chords, sections, capo and strum only. No lyrics (copyright).
export const popSongs: Song[] = load(popFiles);

// All songs, sorted by level then title.
export const songs: Song[] = [...learnerSongs, ...popSongs].sort(byLevelThenTitle);

export const getSong = (slug: string): Song | undefined => songs.find((s) => s.slug === slug);
