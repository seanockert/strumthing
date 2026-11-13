import { describe, expect, it } from 'vitest';
import app from '../index';
import { Practice } from './Song';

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
    expect(html).toContain('href="/" class="button back-link"');
    expect(html).toContain('<script type="module" src="/back.js"></script>');
    // Song page has no global nav: the back link replaces it
    expect(html).not.toContain('class="nav ');
    expect(html).toContain('<main class="main-bare">');
    // Strum pattern shows once, in the panel
    expect(count(html, /class="strum"/g)).toBe(1);
    expect(html).not.toContain('badge-capo');
    // Chord above its syllable
    expect(html).toContain(
      '<span class="seg"><button type="button" class="chord-name" data-strum="G" data-change="0">G</button><span class="seg-text">mazing</span></span>',
    );
    // Bar lines in a lyric section are timing only
    expect(html).not.toContain('class="bar"');
    expect(html).not.toContain('class="bars"');
  });

  it('numbers lyric chord changes and gives each section its bar timing', async () => {
    const { html } = await get('/songs/twinkle-twinkle');
    // | C | F C | F C | G C | ... : a run of one chord keeps its number
    expect(html).toContain('<section class="song-section stack" data-timing="[[0],[1,2],[3,4],[5,6],[6,7],[8,9],[10,11],[12,13],[14],[15,16],[17,18],[19,20]]">');
    // Numbers go on in the next section
    expect(html).toContain('data-timing="[[21],[22,23]');
    const nums = [...html.matchAll(/data-change="(\d+)"/g)].map((m) => Number(m[1]));
    expect(nums).toEqual(nums.map((_, i) => i));
    expect(nums).toHaveLength(42);
  });

  it('renders one chord panel with one diagram per song chord', async () => {
    const { html } = await get('/songs/amazing-grace');
    expect(count(html, /<aside class="chord-panel"/g)).toBe(1);
    expect(count(html, /class="chord chord-lg"/g)).toBe(3);
    // First chord shows, others hidden (works with JS off)
    expect(html).toContain('<div class="panel-card" data-chord-card="G"><svg');
    expect(html).toContain('<div class="panel-card" data-chord-card="C" hidden="">');
    expect(html).toContain('<div class="panel-card" data-chord-card="D" hidden="">');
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
    expect(html).toMatch(/href="https:\/\/www\.youtube\.com\/[^"]+" class="button icon-button" target="_blank" rel="noopener" aria-label="Listen"/);
    expect(html).toContain('<button type="button" class="bar" data-strum="Em" data-bar="1">Em</button>');
    expect(html).not.toContain('class="seg"');
    expect(html).not.toContain('class="lyric-line"');
  });

  it('tells CSS the longest chord name in each bar row', async () => {
    const { html } = await get('/songs/horse-with-no-name');
    expect(html).toContain('<div class="bars" style="--len: 9">');
  });

  it('numbers every bar in song order for play-along', async () => {
    const { html } = await get('/songs/stand-by-me');
    const nums = [...html.matchAll(/data-bar="(\d+)"/g)].map((m) => Number(m[1]));
    expect(nums).toEqual(nums.map((_, i) => i));
    // 8 + 16 + 16 + 7 bars
    expect(nums).toHaveLength(47);
  });

  it('renders two-chord bars as two buttons', async () => {
    const { html } = await get('/songs/wonderwall');
    expect(html).toContain('<div class="bar bar-split" data-bar="0">');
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
    expect(html).toContain('<div class="panel-tools" id="practice-controls" data-bpm="80" data-time="3/4" hidden="">');
    expect(html).toContain('data-play="" aria-pressed="false" hidden="">Play</button>');
    expect(html).toContain('data-speed="slow" aria-pressed="true">Slow</button>');
    expect(html).toContain('data-speed="normal" aria-pressed="false">Normal</button>');
    // The strum pattern is the Hear button
    expect(html).toContain('<button type="button" class="strum" data-hear="" aria-pressed="false" aria-label="Hear the strum: D rest D U D U">');
    expect(count(html, /data-speed=/g)).toBe(2);
    expect(html).toContain('<script src="/panel.js" defer=""></script><script src="/practice.js" defer=""></script>');
    // Lyric song: play-along from section timing, not bar boxes
    expect(html).not.toContain('data-bar=');
    expect(html).toContain('class="sound-control"');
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

  it('renders Chords / Click on a bar-line song', async () => {
    const { html } = await get('/songs/perfect');
    expect(html).toContain('<div class="sound-control" role="group" aria-label="Play-along sound">');
    expect(html).toContain('data-sound="chords" aria-pressed="true">Chords</button>');
    expect(html).toContain('data-sound="click" aria-pressed="false">Click</button>');
  });

  it('uses a different song bpm', async () => {
    const { html } = await get('/songs/perfect');
    const bpm = Number(html.match(/data-bpm="(\d+)"/)![1]);
    expect(bpm).not.toBe(80);
    expect(html).toContain('data-time="6/8"');
  });

  it('starts at 80 when the song has no bpm, with no strum button when no strum', () => {
    const html = String(<Practice />);
    expect(html).toContain('data-bpm="80" data-time="4/4"');
    expect(html).not.toContain('data-hear');
  });
});
