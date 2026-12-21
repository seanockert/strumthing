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

## Changes from the first draft

| Draft | Plan | Why |
|---|---|---|
| SVGuitar library (client JS) | Own `<ChordDiagram>` JSX component, server-rendered SVG | ~60 lines. No client dependency. Works without JS. |
| Own text format (`Verse: G \| D`) | ChordPro subset | Standard format. Easy to parse. Many free songs already use it. |
| Static PWA **or** Hono API | Hono on Workers, server-rendered HTML | One deploy. Pages are plain HTML, so they cache well for offline. |
| Separate progress screen | Star songs to learn (Learning list). No chord ticks | One less screen. "I know this" ticks were removed (CHD-24): not used. |
| Modal for chord diagram | Native `popover` attribute | No JS. Safari 17+ supports it. |
| Metronome + auto-scroll | Play-along: each bar in time, chord lit | Every song with chords gets play-along. 2-beat count-in. Pause (or Space) keeps the bar; Play goes on from it with no count-in; Stop resets. Tap a tab bar or lyric line: it plays once and becomes the start point (during Play: jump there). Loop repeats the tapped bar or line, or the bar that plays. |

## Stack

- **Hono** on Cloudflare Workers. `hono/jsx` for server-rendered pages.
- **Bun** for packages and scripts: `bun install`, `bun run dev`, `bun run deploy`, `bun run typecheck`.
- **Workers Static Assets** for CSS, JS, icons, manifest, service worker.
- **No database in v1.** Songs are `.cho` files in the repo, imported at build time. Add a song = put its file in a folder in `songs/`, then commit + `wrangler deploy`. Each folder is a group on the song list.
- **localStorage** for starred songs. One device, so no sync.
- **Chord data:** `@tombatossals/chords-db` (MIT, check before ship). Copy only the ~30 open chords into `src/chords.ts` to keep the bundle small.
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
| `GET /practice` | Metronome only (optional, phase 3) |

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
  capo: number; listen?: string; hasLyrics: boolean;
  chords: string[];          // unique, in first-use order
  sections: {
    label: string;
    lines: ({ segments: { chord?: string; text: string }[] } | { bars: string[] })[];
  }[];
};
```

Parse supports only: `title`, `artist`, `bpm`, `strum`, `capo`, `listen`, section tags, `[Chord]`, `| bar |` lines. Ignore other tags.

## UI rules (for a kid)

- Base font 20px. Titles and chord names bold, 2rem or more.
- Buttons and tap targets min 56×56px. Play/Pause min 72px.
- Few controls per screen. Big words, not small icons.
- High contrast. Dark mode supported.
- iPad first. Fluid type with `clamp()`. Works from 360px phone to desktop.

## Screens

### 1. Song list (`/`)
- Two groups: "Learner songs" and "Pop songs".
- Card for each song: title (large, bold), artist, "Lyrics", "Tab" and "Capo N" badges when they apply. Learner songs also show chord chips. Whole card is the tap target.
- Chord chips are plain (no known / unknown colours).
- Star button on each card. Starred songs show first, in a "Learning" group, and stay in their own group too.
- Sort by title.
- Layout: `.grid-inline` (cards collapse to one column on small screens).

### 2. Song view (`/songs/:slug`)
- Compact header row: back link, title, artist, Capo badge, strum pattern (text), Listen. No global nav.
- Body: sections with chord names above words. Large type (min 1.5rem).
- Bar-line songs show a grid of big chord boxes (4 per row) in place of lyric lines.
- Each chord name is a `<button data-strum="G">`. Tap strums the chord and selects it in the chord panel. The selected chord is highlighted in the song.
- One chord panel (`aside.chord-panel`): selected chord large diagram (tap a string to hear it, big "Strum" button), song chord names (select + strum), practice controls (Play, Slow/Normal, Hear the strum with the strum pattern).
- Landscape (min 56rem): panel is a sticky right column at full height. Portrait / narrow: panel docks at the bottom. "Hide" folds the diagram (localStorage).
- Wake lock on while playing so the screen stays on.

### 3. Chord library (`/chords`)
- Grid of diagrams, grouped: Easy (Em, C, G, D, A, E, Am, Dm), then the rest.
- Tap a chord to hear it. Tap a string to hear one note.
- Layout: `.grid-blocks-4` (2 per row on small screens).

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
- Karplus-Strong: render a ~1.5s `AudioBuffer` per MIDI note, cache it.
- Standard tuning MIDI 40 45 50 55 59 64. Note = open + fret + capo.
- `pluck(midi)`: one note. `strum(frets, capo)`: non-muted strings low to high, 35ms apart.
- Metronome uses the same context.

## CSS

Start from `styles.css` (css-layouts). Changes:

- Remove demo `background-color` from `.header`, `.content`, `.sidebar`.
- Remove `.grid-acb`, `.grid-sidebar` and its parts. Not used.
- Keep: `stack-*`, `inline-*`, `.grid-inline`, `.grid-blocks-*`, `.breakout`.
- Add `app.css` for: colours, type scale, buttons (min 56×56px touch target), cards, chord chips, sticky strip, popover style, `prefers-color-scheme: dark`.
- Set `--content: min(60ch, ...)` in `.breakout` for wider lyric lines on iPad landscape.

## Client JS (`public/*.js`)

Plain JS, no build step, no framework. One file per job. Each file under ~200 lines.

| File | Loaded on | Job |
|---|---|---|
| `audio.js` | all pages | Karplus-Strong sound, tap to strum / pluck |
| `store.js` | (imported) | Saved lists in localStorage, `onShow` |
| `song-list.js` | `/` | Learning group (starred songs), search |
| `stars.js` | `/`, song page | Star buttons (`starred-songs`), sends `stars-change` |
| `practice.js` | song page | Play-along, speed, Chords / Click, strum preview |

Page scripts are ES modules (`type="module"`). `audio.js` and `practice.js` are classic deferred scripts.

## PWA / offline

- `manifest.webmanifest`: `display: standalone`, `orientation: any`, icons 192 and 512, plus `apple-touch-icon`.
- `sw.js`: cache-first for assets. Network-first for HTML, fall back to cache. Pre-cache `/`, `/chords`, and all song URLs (list them in the SW at build, or fetch `/` and cache linked songs on install).

## File structure

```
strumthing/
  src/
    index.tsx           # Hono app + routes
    chords.ts           # chord shapes (from chords-db)
    songs.ts            # parses the .cho files, exports Song[]
    songs.gen.ts        # generated: one import for each .cho file (not in git)
    parse.ts            # ChordPro subset parser
    components/
      Layout.tsx
      ChordDiagram.tsx
      SongCard.tsx
  songs/<group>/*.cho  # one folder per song list group
  scripts/song-index.js  # writes src/songs.gen.ts
  public/
    styles.css  app.css  *.js  sw.js  manifest.webmanifest  icons/
  wrangler.jsonc
  package.json
```

Import `.cho` files as text with a wrangler `rules` entry (`type: "Text"`, `globs: ["**/*.cho"]`).
The wrangler `build` command runs `scripts/song-index.js` before `dev` and `deploy`, and again in dev when `songs/` changes.
The script also fixes common problems in place: file name (lower-case, `.cho`), short ChordPro tags (`{t:}`, `{st:}`, `{soc}`, `{c: Chorus}`), Windows line ends, a missing title (from the file name).
A file that still does not parse is skipped with a warning. The build does not fail.
Each folder in `songs/` is a group. `2-rock/` shows as "Rock songs", in order 2. The file name sets the slug: the same name in two folders is skipped.

## Seed songs

**Learner songs** (easy songs a child knows):
- Full lyrics: Row Row Row Your Boat, Old MacDonald Had a Farm, Jingle Bells, Twinkle Twinkle, Oh When the Saints, Happy Birthday, If You're Happy and You Know It, Mary Had a Little Lamb, This Old Man, Incy Wincy Spider, Waltzing Matilda
- Chords only: You Are My Sunshine, Kookaburra, Home Among the Gumtrees

**Pop songs** (chords only, beginner versions with capo):
- Ed Sheeran: Perfect, Thinking Out Loud, Photograph, Shape of You (simplified)
- Bruno Mars: Count on Me, The Lazy Song, Just the Way You Are (simplified)
- Others: Let It Go, Golden, Down Under, Riptide, Three Little Birds, Horse with No Name, Wonderwall, I'm Yours, Stand By Me

## Build phases

1. **Chord library.** Hono app, Layout, ChordDiagram, `/chords`, "I know this" ticks. Deploy to Workers. *Done when:* page opens on iPad and shows 8 easy chords correctly.
2. **Songs.** Parser, song list with chips and filter, song view with popovers and chord strip. *Done when:* 6 seed songs render and the filter works.
3. **Practice.** Metronome, auto-scroll, wake lock. *Done when:* metronome stays in time for 5 min and the screen does not sleep.
4. **Offline.** Manifest, service worker, Home Screen icon. *Done when:* app opens in airplane mode.

## Open questions

- Which songs is he learning now, and which chords does he know?
