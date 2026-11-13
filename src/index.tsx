import { Hono } from 'hono';
import { Layout } from './components/Layout';
import { ChordsPage } from './pages/ChordsPage';
import { SongsPage } from './pages/SongsPage';
import { SongPage } from './pages/Song';
import { TunerPage } from './pages/TunerPage';
import { getSong, songs } from './songs';
import { swScript } from './sw';

const app = new Hono();

app.get('/', (c) => c.html(<SongsPage />));

app.get('/chords', (c) => c.html(<ChordsPage />));

app.get('/tuner', (c) => c.html(<TunerPage />));

app.get('/sw.js', (c) =>
  c.body(swScript(['/', '/chords', '/tuner', ...songs.map((s) => `/songs/${s.slug}`)]), 200, {
    'Content-Type': 'text/javascript; charset=utf-8',
    'Cache-Control': 'no-cache',
  }),
);

app.get('/songs/:slug', (c) => {
  const song = getSong(c.req.param('slug'));
  return song ? c.html(<SongPage song={song} />) : c.notFound();
});

app.notFound((c) =>
  c.html(
    <Layout title="Not found">
      <h1>Oops, page not found</h1>
      <a href="/" class="button">Back to songs</a>
    </Layout>,
    404,
  ),
);

export default app;
