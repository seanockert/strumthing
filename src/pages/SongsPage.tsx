import { Layout } from '../components/Layout';
import { StarButton } from '../components/StarButton';
import type { Song } from '../parse';
import { groups } from '../songs';
import { longestWord } from '../text';

const LevelDots = ({ level }: { level: number }) => (
  <span class="level-dots" role="img" aria-label={`Level ${level}`}>
    {[1, 2, 3].map((n) => (
      <span class={n <= level ? 'dot is-on' : 'dot'} />
    ))}
  </span>
);

// Star sits outside the link: a button cannot be inside a link.
const SongCard = ({ song, home }: { song: Song; home: string }) => (
  <div class="song-item" data-home={home} data-search={`${song.title} ${song.artist ?? ''}`.toLowerCase()}>
    <a class="card song-card" href={`/songs/${song.slug}`}>
      <h3 class="song-title" style={`--long: ${longestWord(song.title)}`}>
        {song.title}
      </h3>
      {song.artist && <p class="song-artist">{song.artist}</p>}
      <div class="inline-half inline-wrap">
        <LevelDots level={song.level} />
        {song.capo > 0 && <span class="badge">Capo {song.capo}</span>}
      </div>
      <div class="inline-half inline-wrap">
        {song.chords.map((c) => (
          <span class="chip">{c}</span>
        ))}
      </div>
    </a>
    <StarButton slug={song.slug} title={song.title} />
  </div>
);

const Group = ({ title, id, list }: { title: string; id: string; list: Song[] }) => (
  <section class="stack song-group">
    <h2>{title}</h2>
    <div class="song-grid" id={id}>
      {list.map((song) => (
        <SongCard song={song} home={id} />
      ))}
    </div>
  </section>
);

export const SongsPage = () => (
  <Layout title="Strumthing" active="songs">
    <h1 class="sr-only">Songs</h1>
    <div id="search" class="search" hidden>
      <input type="search" placeholder="Search songs" aria-label="Search songs" autocomplete="off" />
    </div>
    <p class="search-empty" hidden>
      No songs found
    </p>
    {/* Starred songs. Filled by song-list.js. */}
    <section class="stack song-group learning-group" hidden>
      <h2>Learning</h2>
      <div class="song-grid" id="grid-learning"></div>
    </section>
    {groups.map((g) => (
      <Group title={g.title} id={`grid-${g.id}`} list={g.songs} />
    ))}
    <script type="module" data-page src="/song-list.js"></script>
    <script type="module" data-page src="/stars.js"></script>
  </Layout>
);
