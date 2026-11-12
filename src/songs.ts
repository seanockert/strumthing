// All songs. Each .cho file is bundled as text and parsed at startup.
import { parse, type Song } from './parse';

import amazingGrace from '../songs/amazing-grace.cho';
import downInTheValley from '../songs/down-in-the-valley.cho';
import happyBirthday from '../songs/happy-birthday.cho';
import houseOfTheRisingSun from '../songs/house-of-the-rising-sun.cho';
import jingleBells from '../songs/jingle-bells.cho';
import oldMacdonald from '../songs/old-macdonald.cho';
import ohWhenTheSaints from '../songs/oh-when-the-saints.cho';
import rowRowRowYourBoat from '../songs/row-row-row-your-boat.cho';
import scarboroughFair from '../songs/scarborough-fair.cho';
import twinkleTwinkle from '../songs/twinkle-twinkle.cho';
import waltzingMatilda from '../songs/waltzing-matilda.cho';

import countOnMe from '../songs/count-on-me.cho';
import horseWithNoName from '../songs/horse-with-no-name.cho';
import imYours from '../songs/im-yours.cho';
import justTheWayYouAre from '../songs/just-the-way-you-are.cho';
import perfect from '../songs/perfect.cho';
import photograph from '../songs/photograph.cho';
import riptide from '../songs/riptide.cho';
import shapeOfYou from '../songs/shape-of-you.cho';
import standByMe from '../songs/stand-by-me.cho';
import theLazySong from '../songs/the-lazy-song.cho';
import thinkingOutLoud from '../songs/thinking-out-loud.cho';
import threeLittleBirds from '../songs/three-little-birds.cho';
import wonderwall from '../songs/wonderwall.cho';

// Slug = file name without .cho.
const learnerFiles: Record<string, string> = {
  'amazing-grace': amazingGrace,
  'down-in-the-valley': downInTheValley,
  'happy-birthday': happyBirthday,
  'house-of-the-rising-sun': houseOfTheRisingSun,
  'jingle-bells': jingleBells,
  'old-macdonald': oldMacdonald,
  'oh-when-the-saints': ohWhenTheSaints,
  'row-row-row-your-boat': rowRowRowYourBoat,
  'scarborough-fair': scarboroughFair,
  'twinkle-twinkle': twinkleTwinkle,
  'waltzing-matilda': waltzingMatilda,
};

const popFiles: Record<string, string> = {
  'count-on-me': countOnMe,
  'horse-with-no-name': horseWithNoName,
  'im-yours': imYours,
  'just-the-way-you-are': justTheWayYouAre,
  perfect,
  photograph,
  riptide,
  'shape-of-you': shapeOfYou,
  'stand-by-me': standByMe,
  'the-lazy-song': theLazySong,
  'thinking-out-loud': thinkingOutLoud,
  'three-little-birds': threeLittleBirds,
  wonderwall,
};

const byLevelThenTitle = (a: Song, b: Song) =>
  a.level - b.level || a.title.localeCompare(b.title);

const load = (files: Record<string, string>): Song[] =>
  Object.entries(files)
    .map(([slug, text]) => parse(slug, text))
    .sort(byLevelThenTitle);

// Public-domain songs with full lyrics.
export const learnerSongs: Song[] = load(learnerFiles);

// Modern songs: chords, sections, capo and strum only. No lyrics (copyright).
export const popSongs: Song[] = load(popFiles);

// All songs, sorted by level then title.
export const songs: Song[] = [...learnerSongs, ...popSongs].sort(byLevelThenTitle);

export const getSong = (slug: string): Song | undefined => songs.find((s) => s.slug === slug);
