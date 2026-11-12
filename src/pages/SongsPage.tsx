import { Layout } from '../components/Layout';
import type { Song } from '../parse';
import { learnerSongs, popSongs } from '../songs';

const LevelDots = ({ level }: { level: number }) => (
  <span class="level-dots" role="img" aria-label={`Level ${level}`}>
    {[1, 2, 3].map((n) => (
      <span class={n <= level ? 'dot is-on' : 'dot'} />
    ))}
  </span>
);

// Whole card is one link. app.js reads data-chords and data-level.
const SongCard = ({ song }: { song: Song }) => (
  <a class="card song-card" href={`/songs/${song.slug}`} data-chords={song.chords.join(' ')} data-level={song.level}>
    <h3 class="song-title">{song.title}</h3>
    {song.artist && <p class="song-artist">{song.artist}</p>}
    <div class="inline-half inline-wrap">
      <LevelDots level={song.level} />
      {song.capo > 0 && <span class="badge">Capo {song.capo}</span>}
    </div>
    <div class="inline-half inline-wrap">
      {song.chords.map((c) => (
        <span class="chip" data-chord={c}>
          {c}
        </span>
      ))}
    </div>
  </a>
);

const Group = ({ title, list }: { title: string; list: Song[] }) => (
  <section class="stack song-group">
    <h2>{title}</h2>
    <div class="grid-inline song-grid">
      {list.map((song) => (
        <SongCard song={song} />
      ))}
    </div>
  </section>
);

export const SongsPage = () => (
  <Layout title="Chord Book" active="songs">
    <div class="inline-between inline-wrap">
      <h1>Songs</h1>
      {/* Hidden until app.js runs. Without JS all songs show. */}
      <button id="can-play-toggle" class="button can-play" aria-pressed="false" hidden>
        Songs I can play
      </button>
    </div>
    <div class="stack song-empty" hidden>
      <p class="lead">No songs yet. You need to know more chords.</p>
      <a href="/chords" class="button">
        Learn some chords first
      </a>
    </div>
    <Group title="Learner songs" list={learnerSongs} />
    <Group title="Pop songs" list={popSongs} />
  </Layout>
);
