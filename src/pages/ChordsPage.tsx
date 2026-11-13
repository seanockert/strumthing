import { chordGroups, chords, roots } from '../chords';
import { ChordDiagram } from '../components/ChordDiagram';
import { Layout } from '../components/Layout';

// Note when the key is not the chord name: Fbarre -> "big barre".
const chordVariant = (key: string) => {
  const { name } = chords[key];
  if (key === name) return '';
  return key.endsWith('barre') ? 'big barre' : key;
};

const ChordCard = ({ id }: { id: string }) => {
  const variant = chordVariant(id);
  return (
    <li class="card stack chord-tile" id={`chord-${id}`} data-chord-key={id}>
      <ChordDiagram chord={chords[id]} size="lg" />
      {variant && <p class="chord-note">{variant}</p>}
    </li>
  );
};

const Group = ({ title, note, ids }: { title: string; note?: string; ids: string[] }) => (
  <section class="stack chord-group">
    <div class="group-head">
      <h2>{title}</h2>
      {note && <p class="group-note">{note}</p>}
    </div>
    <ul class="chord-grid">
      {ids.map((id) => (
        <ChordCard id={id} />
      ))}
    </ul>
  </section>
);

// One row of the picker. Tap: hear the chord (audio.js, data-strum) and jump to its diagram.
// Label and chords join the picker grid, so the two rows line up.
const PickerRow = ({ label, suffix }: { label: string; suffix: string }) => (
  <>
    <h2 class="section-label picker-label">{label}</h2>
    {roots.map((r) => (
      <a href={`#chord-${r}${suffix}`} class={`button picker-chord${suffix ? ' is-minor' : ''}`} data-strum={`${r}${suffix}`}>
        {r}
        {suffix}
      </a>
    ))}
  </>
);

export const ChordsPage = () => (
  <Layout title="Chords" active="chords">
    <h1 class="sr-only">Chords</h1>
    <nav class="chord-picker" aria-label="Major and minor chords">
      <PickerRow label="Major" suffix="" />
      <PickerRow label="Minor" suffix="m" />
    </nav>
    {chordGroups.map((g) => (
      <Group {...g} />
    ))}
  </Layout>
);
