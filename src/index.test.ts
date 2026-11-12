import { describe, expect, it } from 'vitest';
import { chords, easyChords } from './chords';
import app from './index';
import { songs } from './songs';
import { longestWord } from './pages/SongsPage';

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('GET /chords', () => {
  it('shows all chords, easy first', async () => {
    const res = await app.request('/chords');
    expect(res.status).toBe(200);
    const html = await res.text();

    for (const key of easyChords) expect(html).toContain(`class="card stack chord-tile" data-chord-key="${key}"`);
    expect(count(html, /class="card stack chord-tile"/g)).toBe(Object.keys(chords).length);
    expect(count(html, /class="chord chord-lg"/g)).toBe(Object.keys(chords).length);

    // Easy group comes before the rest.
    expect(html.indexOf('Easy chords')).toBeLessThan(html.indexOf('More chords'));
    expect(html.indexOf('data-chord-key="Dm"')).toBeLessThan(html.indexOf('data-chord-key="G7"'));
  });

  it('tells F and Fbarre apart', async () => {
    const html = await (await app.request('/chords')).text();
    expect(html).toContain('data-chord-key="F"');
    expect(html).toContain('data-chord-key="Fbarre"');
    expect(html).toContain('<p class="chord-note">big barre</p>');
  });
});

describe('GET /', () => {
  // Hono escapes ' and & in text.
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#39;');

  it('shows a card for every song in two groups', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    for (const song of songs) expect(html).toContain(esc(song.title));
    expect(count(html, /class="card song-card"/g)).toBe(songs.length);
    expect(html.indexOf('Learner songs')).toBeLessThan(html.indexOf('Pop songs'));
    expect(html).toContain('href="/chords"');
  });

  it('has a star next to each card and a hidden Learning group at the top', async () => {
    const html = await (await app.request('/')).text();
    for (const song of songs) {
      expect(html).toContain(`data-star="${song.slug}" aria-pressed="false" aria-label="Star ${esc(song.title)}" hidden=""`);
    }
    // Star is outside the card link
    expect(html).not.toMatch(/<a [^>]*song-card[^>]*>(?:(?!<\/a>)[\s\S])*data-star/);
    expect(html).toContain('<section class="stack song-group learning-group" hidden="">');
    expect(html.indexOf('id="grid-learning"')).toBeLessThan(html.indexOf('id="grid-learner"'));
    expect(count(html, /class="song-item" data-home="grid-(learner|pop)"/g)).toBe(songs.length);
  });

  it('tells CSS the longest word of each title', async () => {
    const html = await (await app.request('/')).text();
    expect(html).toContain('<h3 class="song-title" style="--long: 10">Wonderwall</h3>');
    expect(longestWord('House of the Rising Sun')).toBe(6);
  });

  it('puts level and capo on each card', async () => {
    const html = await (await app.request('/')).text();
    expect(html).toContain('aria-label="Level 1"');

    const capo = songs.find((s) => s.capo > 0)!;
    const card = html.slice(html.indexOf(`href="/songs/${capo.slug}"`));
    expect(card.slice(0, card.indexOf('</a>'))).toContain(`Capo ${capo.capo}`);
    expect(count(html, /class="badge"/g)).toBe(songs.filter((s) => s.capo > 0).length);
  });
});
