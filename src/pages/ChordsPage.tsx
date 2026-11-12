import { chords, easyChords } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Layout } from '../components/Layout';

const moreChords = Object.keys(chords).filter((k) => !easyChords.includes(k));

// Note when the key is not the chord name: Fbarre -> "big barre".
const chordVariant = (key: string) => {
  const { name } = chords[key];
  if (key === name) return '';
  return key.endsWith('barre') ? 'big barre' : key;
};

const ChordCard = ({ id }: { id: string }) => {
  const variant = chordVariant(id);
  return (
    <li class="card stack chord-tile" data-chord-key={id}>
      <ChordDiagram chord={chords[id]} size="lg" />
      {variant && <p class="chord-note">{variant}</p>}
    </li>
  );
};

const Group = ({ title, ids }: { title: string; ids: string[] }) => (
  <section class="stack">
    <h2>{title}</h2>
    <ul class="chord-grid">
      {ids.map((id) => (
        <ChordCard id={id} />
      ))}
    </ul>
  </section>
);

export const ChordsPage = () => (
  <Layout title="Chords" active="chords">
    <h1>Chords</h1>
    <p class="lead">Tap a chord to hear it. Tap a string to hear one note.</p>
    <Group title="Easy chords" ids={easyChords} />
    <Group title="More chords" ids={moreChords} />
  </Layout>
);
