import { describe, expect, it } from 'vitest';
import { chords, easyChords } from './chords';
import app from './index';

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('GET /chords', () => {
  it('shows all chords, easy first, each with a toggle', async () => {
    const res = await app.request('/chords');
    expect(res.status).toBe(200);
    const html = await res.text();

    for (const key of easyChords) expect(html).toContain(`class="button known-toggle" data-chord="${key}"`);
    expect(count(html, /class="button known-toggle"/g)).toBe(Object.keys(chords).length);
    expect(count(html, /aria-pressed="false"/g)).toBe(Object.keys(chords).length);
    expect(count(html, /class="chord chord-lg"/g)).toBe(Object.keys(chords).length);

    // Easy group comes before the rest.
    expect(html.indexOf('Easy chords')).toBeLessThan(html.indexOf('More chords'));
    expect(html.indexOf('data-chord="Dm" aria-pressed')).toBeLessThan(html.indexOf('data-chord="G7" aria-pressed'));
  });

  it('tells F and Fbarre apart', async () => {
    const html = await (await app.request('/chords')).text();
    expect(html).toContain('aria-label="I know F"');
    expect(html).toContain('aria-label="I know F (big barre)"');
    expect(html).toContain('data-chord="Fbarre"');
  });

  it('has no dev route', async () => {
    expect((await app.request('/dev/diagrams')).status).toBe(404);
  });
});
