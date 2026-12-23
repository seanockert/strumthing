# Strumthing: plan

A simple chord and song viewer for one beginner on one iPad. No login, no ads, works offline.

## Goals

- Show songs with chord names above the lyrics.
- Tap a chord to see a large finger-position diagram and hear it strummed. Tap a string to hear that note.
- Star the songs he is learning now. They show at the top of the song list.
- Run full-screen from the iPad Home Screen. Work offline.

## Not in scope (v1)

- Accounts and login.
- Mic feedback on his playing (the tuner is the only mic use), games, video lessons. Use JustinGuitar for lessons.
- Left-handed diagrams.
- A song API. None is usable (see "Song source").

## Stack

- **Hono** on Cloudflare Workers. `hono/jsx` for server-rendered pages.
- **Bun** for packages and scripts: `bun install`, `bun run dev`, `bun run deploy`, `bun run typecheck`.
- **Workers Static Assets** for CSS, JS, icons, manifest, service worker.
- **No database in v1.** Songs are `.cho` files in the repo, imported at build time. Add a song = put its file in a folder in `songs/`, then commit + `wrangler deploy`. Each folder is a group on the song list.
- **localStorage** for starred songs. One device, so no sync.
- **Chord data:** `@tombatossals/chords-db` (MIT, check before ship). Copy only the chords we use into `src/chords.ts` to keep the bundle small.
- **Client JS:** small plain files in `public/`, one per job (see "Client JS"). No build step, no framework.
- **Audio:** Web Audio Karplus-Strong synthesis (plucked string from a noise burst and a feedback delay). No sample files, so it works offline with zero download.

## Song source

No API works:
- Ultimate Guitar, Chordify, Songsterr: no public API. Terms forbid scraping.
- Hooktheory API: needs login. Gives progressions, not full songs.

So we write the songs ourselves:
- **Learner songs** (easy songs a child knows): full lyrics with chords.
- **Pop songs** (Ed Sheeran, Bruno Mars, others): chords with or without lyrics, sections, capo, strum and a Listen link. He plays along with the recording.
- You check pop chord sheets by ear before they go live.

## Routes

| Route | Page |
|---|---|
| `GET /` | Song list |
| `GET /songs/:slug` | Song view |
| `GET /chords` | Chord library |
| `GET /tuner` | Tuner |

All routes return full HTML. No JSON API in v1.

## Song format (ChordPro subset)

```
{title: Amazing Grace}
{artist: Traditional}
{bpm: 80}
{time: 3/4}
{strum: D - D U D U}

{verse}
A[G]mazing [G7]grace, how [C]sweet the [G]sound
That [G]saved a wretch like [D]me

{chorus}
...
```

`time`: 4/4 (default), 3/4 or 6/8. In 6/8, `bpm` counts dotted-quarter beats.
`strum`: one token per eighth note for one bar (8 for 4/4, 6 for 3/4 and 6/8). D = down, U = up, - = rest.

In a lyric section, a bar line gives the bars of the lyric line below it, for play-along. The page does not show it.
Optional. Its chord order must match the line's chords (a chord held from the line before is not a new chord).
No bar line: each chord in the line is one bar. A line with no chords is one bar of the held chord.

`bars`: chords that share a bar, for songs with no bar lines. `{bars: D Cadd9 | F C}`: D and Cadd9 are one bar together, F and C also. All other chords stay one bar each. A bar can go on into the next line. A line with no chords then adds no bar: it is sung in the bar before it. An empty row ends this.
`bpm` missing: 80. Set `bpm` (and `bars`) on each pasted song, or play-along does not match the singing.

`strum` missing: down on each beat (`D - D - D - D -` in 4/4).

Tab (finger-picking). Six rows, high e first, between `{sot}` and `{eot}`. Row labels (`e|`) are optional.
"|" in the top row splits bars. Optional chord line above (names over their bar, "|" allowed).
Optional lyric line below, one part per bar split by "|". Text in the block after the tab rows ("End V1.") is ignored.
In play-along each tab bar is one bar: its notes play at their place in the bar. "10"-"15" is one fret; other digit runs are notes in turn.

```
{sot}
 Am              |C
 0-------0-------|0-------0-------|
 --1-------1-----|--1-------1-----|
 ----2-------2---|----0-------0---|
 ----------------|----------------|
 0-------0-------|3-------3-------|
 ----------------|----------------|
 first words | next words
{eot}
```

`bun run songs:combine <out.cho> <a.cho> [b.cho ...]`: one file from many. Tags from all files (first value wins), then each body in order, with the build fixes.

Pasted chord sheet (the common web format). The user pastes it under the tags of a `.cho` file. Tags still work.

```
{title: Some Song}
{capo: 2}

[Verse 1]
G             D
Words of the first line
     Em           C
  words of the next line

Chorus:
G  D  Em  C  x2
```

- A line with only chord names, then a lyric line: each chord goes on the character below it. A chord above a space moves to the next word.
- A chord line with no lyric line below it shows as bars, one chord per bar. `x2` at the end shows the line 2 times.
- `[Verse]`, `[Chorus 2]` or `Verse:` on its own line starts a section. `[G]` on its own line is a chord.
- Other spellings find the same chord: `Gb` = `F#`, `Bmin` = `Bm`, `Dsus` = `Dsus4`, `Gaug` = `G+`.
- A chord that is not in `src/chords.ts` shows its name only: no diagram, no sound.

Chords-only song. One chord per bar:

```
{title: Some Modern Song}
{artist: Some Artist}
{capo: 1}
{bpm: 95}
{strum: D - D U - U D U}
{listen: https://www.youtube.com/watch?v=...}

{verse}
| G | Em | C | D |

{chorus}
| C | G | D | D |
```

Parser output:

```ts
type Song = {
  slug: string; title: string; artist?: string;
  bpm?: number; time: '4/4' | '3/4' | '6/8'; strum?: string;
  capo: number; listen?: string;
  chords: string[];          // unique, in first-use order
  sections: {
    label: string;
    lines: ({ segments: { chord?: string; text: string }[] } | { bars: string[] })[];
  }[];
};
```

Parse supports only: `title`, `artist`, `bpm`, `bars`, `strum`, `capo`, `listen`, section tags, `[Chord]`, `| bar |` lines. Ignore other tags.

## UI rules (for a kid)

- Base font 17-20px. Titles and chord names bold.
- Tap targets: 56px on iPad, 48px on phones. Chord names 44px or more.
- Few controls per screen. Controls that he seldom changes go in a sheet.
- High contrast. Dark mode supported.
- Fluid type with `clamp()`. Works from 320px phone to desktop.
- Icons: one 24px outline set (Lucide shapes, drawn by hand) in `Icons.tsx`. Play, Pause and Stop are solid.

## Look: pencil sketch

- Font: Allo Medium and Bold (SIL OFL 1.1) in `public/fonts/`, with `ss01` (single-storey a) and `cv03` (tailed l). Tab stays monospace.
- `scripts/sketch.js` makes `public/sketch.css`: borders, pencil fills, doodles. Run `bun run sketch` after a change. Do not edit the output.
- Borders are `border-image`, so the line keeps its width at all sizes. Use `border-image: var(--line-a)` (also `-b`, `-pill`, `-on`) on an element with a 2px transparent border. Set it after `border`: `border` resets it.
- Doodles are masks: `mask: var(--d-note)`. `--doodle` sets the color. Keep them few: a note and an underline on each heading, rays on the nav, notes on the tuner.
- No live SVG filters on elements: slow on iPad.
- The theme colors are in `app.css` and `sketch.js`. Change both.

## Screens

### Song list (`/`)
- One group per folder in `songs/`, sorted by title. Starred songs also show first, in "Learning".
- Card: title, artist, then a lyrics icon, "Tab" and "Capo N" as plain text (not pills: they look like buttons). Learner songs also show chord chips.
- Search filters by title and artist. The term is in `?q`.

### Song view (`/songs/:slug`)
- One header row: back, title with artist and capo below, Listen, star. No global nav.
- Lyrics: chord names above words. Bar songs: 4 boxes per row, 2 on phones.
- Tab: 4 bars per row, 2 on phones. Short bars (10 characters or less) are always 4 per row. The font shrinks to fit.
- A tap on a chord strums it and shows it in the chord panel. With touch, chords sound on release, so a scroll makes no sound.
- Chord panel: large diagram, song chords, strum pattern (tap to hear), Play, Loop, options. Landscape (min 56rem): right column. Other sizes: bottom dock that folds to one row.
- Options sheet (modal `<dialog>`, closes with X or a tap outside): speed (Slow / Normal), sound (Chords / Click). Saved in localStorage.
- Play-along: each bar in time, chord lit, 2-beat count-in. Pause (or Space) keeps the bar. Play goes on from it with no count-in. Stop resets.
- Tap a tab bar or lyric line: it plays once and becomes the start point. During Play: jump there. Loop repeats the tapped bar or line, or the bar that plays.
- The click is at 30% while chords or notes play. It is at full level in the count-in and in Click mode.

### Chord library (`/chords`)
- Major and minor picker, then diagrams in groups. Tap a chord to hear it. Tap a string to hear one note.

### Tuner (`/tuner`)
- Microphone pitch with a needle. Tap a string name to hear it.

## Chord diagram component

`src/components/ChordDiagram.tsx`. Input: `{ name, frets: number[6], fingers: number[6], barre?, baseFret }`.

- 6 vertical lines (strings), 5 horizontal lines (frets).
- Dot with finger number (1–4) inside.
- `O` above open strings, `X` above muted strings.
- Fret number at the side when `baseFret > 1`.
- Sizes: small and large (chord panel, library). Same SVG, scaled with CSS.
- `data-chord` and `data-frets` on the `<svg>`. In large size, a tall invisible `<rect data-string>` per string as a tap area.

## Audio (`public/audio.js`)

- One shared `AudioContext`, made on first tap (iOS needs a user gesture).
- `navigator.audioSession.type = 'playback'` when present, so sound plays with the silent switch on.
- Karplus-Strong: render a 2-3s `AudioBuffer` per MIDI note, cache it.
- Standard tuning MIDI 40 45 50 55 59 64. Note = open + fret + capo.
- `pluck(midi)`: one note. `strum(frets, capo)`: non-muted strings low to high, 35ms apart.
- Metronome uses the same context.

## Client JS (`public/*.js`)

Plain JS, no build step, no framework. One file per job.
`nav.js` swaps the page body in place, so the audio stays unlocked on iOS. It runs the default export of each `script[data-page]` with an abort signal.
`audio.js` and `strings.js` are classic deferred scripts. The page scripts are ES modules.

## PWA / offline

- `manifest.webmanifest`: `display: standalone`, `orientation: any`, icons 192 and 512, plus `apple-touch-icon`.
- `sw.js`: network-first. Use the cache when offline or after 3 seconds. Pre-cache all pages and assets (list in `src/sw.ts`).

## Song build

Import `.cho` files as text with a wrangler `rules` entry (`type: "Text"`, `globs: ["**/*.cho"]`).
The wrangler `build` command runs `scripts/song-index.js` before `dev` and `deploy`, and again in dev when `songs/` changes.
The script also fixes common problems in place: file name (lower-case, `.cho`), short ChordPro tags (`{t:}`, `{st:}`, `{soc}`, `{c: Chorus}`), Windows line ends, a missing title (from the file name).
A file that still does not parse is skipped with a warning. The build does not fail.
Each folder in `songs/` is a group. `2-rock/` shows as "Rock songs", in order 2. The file name sets the slug: the same name in two folders is skipped.
