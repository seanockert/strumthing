import { songGroups } from './songs.gen';
import { parse, type Song } from './parse';

const byLevelThenTitle = (a: Song, b: Song) =>
  a.level - b.level || a.title.localeCompare(b.title);

// song-index.js already skips bad files. This is a second guard.
const load = (files: Record<string, string>): Song[] =>
  Object.entries(files)
    .flatMap(([slug, text]) => {
      try {
        return [parse(slug, text)];
      } catch (e) {
        console.error(e);
        return [];
      }
    })
    .sort(byLevelThenTitle);

export const groups = songGroups.map(({ id, title, files }) => ({ id, title, songs: load(files) }));

export const songs: Song[] = groups.flatMap((g) => g.songs).sort(byLevelThenTitle);

export const getSong = (slug: string): Song | undefined => songs.find((s) => s.slug === slug);
