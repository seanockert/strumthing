import { describe, expect, it } from 'vitest';
import { chords } from '../chords';
import { ChordDiagram } from './ChordDiagram';

const render = (el: unknown) => String(el);
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('ChordDiagram', () => {
  it('renders C with label, frets and markers', () => {
    const svg = render(<ChordDiagram chord={chords.C} />);
    expect(svg).toContain('class="chord chord-sm"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="C chord"');
    expect(svg).toContain('data-chord="C"');
    expect(svg).toContain('data-frets="x,3,2,0,1,0"');
    expect(svg).not.toContain('data-capo');
    expect(count(svg, /chord-x"/g)).toBe(1);
    expect(count(svg, /chord-o"/g)).toBe(2);
    expect(count(svg, /class="chord-dot"/g)).toBe(3);
    expect(svg).toContain('class="chord-nut"');
    expect(count(svg, /string-hit/g)).toBe(0);
  });

  it('adds 6 hit rects in lg size', () => {
    const svg = render(<ChordDiagram chord={chords.C} size="lg" capo={2} />);
    expect(svg).toContain('class="chord chord-lg"');
    expect(svg).toContain('data-capo="2"');
    expect(count(svg, /<rect class="string-hit"/g)).toBe(6);
    for (let s = 0; s < 6; s++) expect(svg).toContain(`class="string-hit" data-string="${s}"`);
  });

  it('adds a Strum button in a chord card only when asked', () => {
    const html = render(<ChordDiagram chord={chords.G} size="lg" strumButton />);
    expect(html).toMatch(/^<div class="chord-card stack-half" data-chord-card/);
    expect(html).toContain('data-strum="G"');
    expect(html).toContain('data-chord="G"');
    expect(render(<ChordDiagram chord={chords.G} size="lg" />)).not.toContain('data-strum');
    expect(render(<ChordDiagram chord={chords.G} strumButton />)).not.toContain('data-strum');
  });

  it('draws a barre with no own dots under it', () => {
    const svg = render(<ChordDiagram chord={chords.Fbarre} />);
    expect(svg).toContain('data-frets="1,3,3,2,1,1"');
    expect(count(svg, /class="chord-barre"/g)).toBe(1);
    expect(count(svg, /class="chord-dot"/g)).toBe(3);
  });

  it('shows the fret number when baseFret > 1', () => {
    const csm = { name: 'C#m', frets: [-1, 1, 3, 3, 2, 1], fingers: [0, 1, 3, 4, 2, 1], barre: { fret: 1, from: 1, to: 5 }, baseFret: 4 };
    const svg = render(<ChordDiagram chord={csm} />);
    expect(svg).toContain('data-frets="x,4,6,6,5,4"');
    expect(svg).toMatch(/class="chord-basefret"[^>]*>4</);
    expect(svg).not.toContain('chord-nut');
  });
});
