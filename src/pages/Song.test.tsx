import { describe, expect, it } from 'vitest';
import app from '../index';
import { Practice, slowBpm } from './Song';

const get = async (path: string) => {
  const res = await app.request(path);
  return { status: res.status, html: await res.text() };
};
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('GET /songs/:slug', () => {
  it('renders a lyric song', async () => {
    const { status, html } = await get('/songs/amazing-grace');
    expect(status).toBe(200);
    expect(html).toContain('<h1>Amazing Grace</h1>');
    expect(html).toContain('<button type="button" class="star-toggle" data-star="amazing-grace" aria-pressed="false" aria-label="Star Amazing Grace" hidden="">');
    expect(html).toContain('href="/" class="button button-quiet back-link"');
    expect(html).toContain('<script type="module" src="/back.js"></script>');
    // Song page has no global nav: the back link replaces it
    expect(html).not.toContain('class="nav ');
    expect(html).toContain('<main class="main-bare">');
    // Strum pattern shows once, in the panel
    expect(count(html, /class="strum"/g)).toBe(1);
    expect(html).not.toContain('badge-capo');
    // Chord above its syllable
    expect(html).toContain(
      '<span class="seg"><button type="button" class="chord-name" data-strum="G">G</button><span class="seg-text">mazing</span></span>',
    );
    expect(html).not.toContain('class="bar"');
  });

  it('renders one chord panel with one diagram per song chord and no popovers', async () => {
    const { html } = await get('/songs/amazing-grace');
    expect(html).not.toContain('popover');
    expect(html).not.toContain('chord-strip');
    expect(count(html, /<aside class="chord-panel"/g)).toBe(1);
    expect(count(html, /class="chord chord-lg"/g)).toBe(3);
    // First chord shows, others hidden (works with JS off)
    expect(html).toContain('<div class="panel-card" data-chord-card="G"><svg');
    expect(html).toContain('<div class="panel-card" data-chord-card="C" hidden="">');
    expect(html).toContain('<div class="panel-card" data-chord-card="D" hidden="">');
    expect(html).not.toContain('>Strum</button>');
    // Small diagram per chord: select + strum
    expect(count(html, /class="chord chord-sm"/g)).toBe(3);
    expect(html).toContain('<button type="button" class="panel-name" data-strum="G" aria-pressed="true" aria-label="G"><svg class="chord chord-sm"');
    expect(html).toContain('<button type="button" class="panel-name" data-strum="C" aria-pressed="false" aria-label="C"><svg');
    expect(html).toContain('data-hide="" aria-expanded="true" hidden="">Hide</button>');
    expect(html).toContain('id="practice-controls"');
  });

  it('keeps the global nav on other pages', async () => {
    const { html } = await get('/');
    expect(html).toContain('class="nav inline-half"');
  });

  it('renders a pop song as bar boxes with capo and listen', async () => {
    const { status, html } = await get('/songs/perfect');
    expect(status).toBe(200);
    expect(html).toContain('Capo 1');
    expect(html).toContain('data-capo="1"');
    expect(html).toMatch(/href="https:\/\/www\.youtube\.com\/[^"]+" class="button button-quiet" target="_blank" rel="noopener">Listen/);
    expect(html).toContain('<button type="button" class="bar" data-strum="Em">Em</button>');
    expect(html).not.toContain('class="seg"');
    expect(html).not.toContain('class="lyric-line"');
  });

  it('renders two-chord bars as two buttons', async () => {
    const { html } = await get('/songs/wonderwall');
    expect(html).toContain('class="bar bar-split"');
    expect(html).toContain('<button type="button" class="bar-chord" data-strum="Em7">Em7</button>');
  });

  it('returns 404 for an unknown slug', async () => {
    const { status, html } = await get('/songs/nope');
    expect(status).toBe(404);
    expect(html).toContain('not found');
  });
});

describe('practice controls', () => {
  it('renders hidden controls with Play, Slow / Normal and Hear the strum', async () => {
    const { html } = await get('/songs/amazing-grace');
    expect(html).toContain('<div class="panel-tools" id="practice-controls" data-bpm="80" hidden="">');
    expect(html).toContain('data-play="" aria-pressed="false" hidden="">Play</button>');
    expect(html).toContain('data-speed="slow" aria-pressed="true">Slow</button>');
    expect(html).toContain('data-speed="normal" aria-pressed="false">Normal</button>');
    // The strum pattern is the Hear button
    expect(html).toContain('<button type="button" class="strum" data-hear="" aria-pressed="false" aria-label="Hear the strum: D rest D U D U">');
    expect(html).not.toContain('>Hear the strum</button>');
    // Slow is the default: 70% of 80
    expect(html).toContain('<span data-bpm-value="">56</span> BPM');
    expect(html).not.toContain('data-bpm-step');
    expect(html).not.toContain('Fast');
    expect(count(html, /data-speed=/g)).toBe(2);
    expect(html).toContain('<script src="/practice.js" defer=""></script>');
  });

  it('renders one slot span per strum token', async () => {
    const { html } = await get('/songs/amazing-grace');
    // D - D U D U
    expect(count(html, /data-slot="\d+"/g)).toBe(6);
    expect(html).toContain('<span class="strum-beat" data-stroke="D" data-slot="0"><svg class="stroke"');
    expect(html).toContain('<span class="strum-rest" data-stroke="-" data-slot="1"><svg class="stroke"');
    expect(html).toContain('<span class="strum-beat" data-stroke="U" data-slot="5"><svg class="stroke"');
    expect(html).toContain('transform="rotate(180 12 16)"');
  });

  it('uses a different song bpm', async () => {
    const { html } = await get('/songs/perfect');
    const bpm = Number(html.match(/data-bpm="(\d+)" hidden=""/)![1]);
    expect(bpm).not.toBe(80);
    expect(html).toContain(`<span data-bpm-value="">${slowBpm(bpm)}</span>`);
  });

  it('starts at 80 when the song has no bpm, with no strum button when no strum', () => {
    const html = String(<Practice />);
    expect(html).toContain('data-bpm="80"');
    expect(html).toContain('<span data-bpm-value="">56</span>');
    expect(html).not.toContain('data-hear');
  });

  it('rounds Slow to 70%', () => {
    expect(slowBpm(80)).toBe(56);
    expect(slowBpm(95)).toBe(67);
  });
});
