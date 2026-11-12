import { Hono } from 'hono';
import { Layout } from './components/Layout';
import { ChordsPage } from './pages/ChordsPage';
import { SongsPage } from './pages/SongsPage';

const app = new Hono();

app.get('/', (c) => c.html(<SongsPage />));

app.get('/chords', (c) => c.html(<ChordsPage />));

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
