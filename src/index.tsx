import { Hono } from 'hono';
import { chords } from './chords';
import { ChordDiagram } from './components/ChordDiagram';
import { Layout } from './components/Layout';
import { SongPage } from './pages/Song';
import { getSong } from './songs';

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

app.get('/songs/:slug', (c) => {
  const song = getSong(c.req.param('slug'));
  return song ? c.html(<SongPage song={song} />) : c.notFound();
});

// dev only, remove in CHD-4
app.get('/dev/diagrams', (c) => {
  const list = ['G', 'C', 'Fbarre', 'Bm', 'D6add9/F#', 'Em'].filter((k) => chords[k]).map((k) => chords[k]);
  // Bm shape moved up to fret 4, to show the fret number.
  list.push({ name: 'C#m', frets: [-1, 1, 3, 3, 2, 1], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 1, from: 1, to: 5 }, baseFret: 4 });
  return c.html(
    <Layout title="Diagrams">
      <h1>Diagrams</h1>
      <div class="inline inline-wrap">
        {list.map((ch) => (
          <ChordDiagram chord={ch} size="sm" />
        ))}
      </div>
      <div class="inline inline-wrap">
        {list.map((ch) => (
          <ChordDiagram chord={ch} size="lg" capo={ch.name === 'G' ? 2 : 0} strumButton />
        ))}
      </div>
    </Layout>,
  );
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
