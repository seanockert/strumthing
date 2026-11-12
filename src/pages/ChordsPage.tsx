import { chords, easyChords } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Layout } from '../components/Layout';

// Easy chords first, then all other keys in data order.
const moreChords = Object.keys(chords).filter((k) => !easyChords.includes(k));

// Extra words when the key is not the chord name, e.g. Fbarre -> "big barre".
export const chordVariant = (key: string) => {
  const { name } = chords[key];
  if (key === name) return '';
  return key.endsWith('barre') ? 'big barre' : key;
};

const ChordCard = ({ id }: { id: string }) => {
  const variant = chordVariant(id);
  const label = variant ? `${chords[id].name} (${variant})` : chords[id].name;
  return (
    <li class="card stack known-card">
      <ChordDiagram chord={chords[id]} size="lg" />
      {variant && <p class="known-note">{variant}</p>}
      <button class="button known-toggle" data-chord={id} aria-pressed="false" aria-label={`I know ${label}`}>
        I know this
      </button>
    </li>
  );
};

const Group = ({ title, ids }: { title: string; ids: string[] }) => (
  <section class="stack">
    <h2>{title}</h2>
    <ul class="grid-blocks-4 chord-grid">
      {ids.map((id) => (
        <ChordCard id={id} />
      ))}
    </ul>
  </section>
);

export const ChordsPage = () => (
  <Layout title="Chords" active="chords">
    <h1>Chords</h1>
    <p class="lead">Tap “I know this” when you can play it.</p>
    <Group title="Easy chords" ids={easyChords} />
    <Group title="More chords" ids={moreChords} />
    <script type="module" src="/chords-page.js"></script>
  </Layout>
);
