import { Hono } from 'hono';
import { Layout } from './components/Layout';
import { ChordsPage } from './pages/ChordsPage';

const app = new Hono();

app.get('/', (c) =>
  c.html(
    <Layout title="Chord Book" active="songs">
      <h1>Chord Book</h1>
      <p class="lead">Songs are coming soon.</p>
      <a href="/chords" class="button">See chords</a>
    </Layout>,
  ),
);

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
