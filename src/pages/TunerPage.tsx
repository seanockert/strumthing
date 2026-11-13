import { Layout } from '../components/Layout';

// Low E to high E. Index = string index in public/pitch.js OPEN.
const STRINGS = [
  { name: 'E', note: 'low' },
  { name: 'A', note: '' },
  { name: 'D', note: '' },
  { name: 'G', note: '' },
  { name: 'B', note: '' },
  { name: 'E', note: 'high' },
];

// Needle position: --cents on [data-tuner], set by tuner.js.
export const TunerPage = () => (
  <Layout title="Tuner" active="tuner">
    <h1>Tuner</h1>
    <p class="lead">Tap Start. Play one string. Turn its peg until it says In tune.</p>
    <div class="card stack tuner" data-tuner="">
      <div class="tuner-note" data-note="" aria-hidden="true">
        -
      </div>
      <div class="tuner-meter" aria-hidden="true">
        <div class="tuner-needle"></div>
      </div>
      <p class="tuner-hint" data-hint="" aria-live="polite">
        Tap Start
      </p>
      <button type="button" class="tuner-start" data-start="" aria-pressed="false" hidden>
        Start
      </button>
    </div>
    <section class="stack">
      <h2>Hear a string</h2>
      <div class="tuner-strings" role="group" aria-label="Hear a string">
        {STRINGS.map((s, i) => (
          <button type="button" data-tune-string={i} aria-label={`${s.note} ${s.name} string`.trim()}>
            {s.name}
            {s.note && <small>{s.note}</small>}
          </button>
        ))}
      </div>
    </section>
    <script type="module" src="/tuner.js"></script>
  </Layout>
);
