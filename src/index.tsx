import { Hono } from 'hono';
import { Layout } from './components/Layout';
import { ChordsPage } from './pages/ChordsPage';
import { SongsPage } from './pages/SongsPage';
import { SongPage } from './pages/Song';
import { getSong } from './songs';

const app = new Hono();

app.get('/', (c) => c.html(<SongsPage />));

app.get('/chords', (c) => c.html(<ChordsPage />));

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
