import { describe, expect, it } from 'vitest';
import app from '../index';
import { chordId, Practice } from './Song';

const get = async (path: string) => {
  const res = await app.request(path);
  return { status: res.status, html: await res.text() };
};
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('chordId', () => {
  it('makes safe ids', () => {
    expect(chordId('G')).toBe('chord-G');
    expect(chordId('D/F#')).toBe('chord-D-Fsharp');
    expect(chordId('D6add9/F#')).toBe('chord-D6add9-Fsharp');
  });
});

describe('GET /songs/:slug', () => {
  it('renders a lyric song', async () => {
    const { status, html } = await get('/songs/amazing-grace');
    expect(status).toBe(200);
    expect(html).toContain('<h1>Amazing Grace</h1>');
    expect(html).toContain('href="/" class="button button-quiet back-link"');
    expect(html).toContain('80 BPM');
    expect(html).toContain('class="strum"');
    expect(html).not.toContain('badge-capo');
    // Chord above its syllable
    expect(html).toContain(
      '<span class="seg"><button type="button" class="chord-name" popovertarget="chord-G" data-strum="G">G</button><span class="seg-text">mazing</span></span>',
    );
    expect(html).not.toContain('class="bar"');
  });

  it('renders one popover and one strip chord per song chord', async () => {
    const { html } = await get('/songs/amazing-grace');
    for (const k of ['G', 'C', 'D']) {
      expect(count(html, new RegExp(`<div popover="auto" id="chord-${k}"`, 'g'))).toBe(1);
      expect(html).toContain(`class="button button-big" data-strum="${k}">Strum</button>`);
      expect(html).toContain(`popovertarget="chord-${k}" popovertargetaction="hide"`);
    }
    expect(count(html, /class="chord chord-lg"/g)).toBe(3);
    expect(count(html, /class="strip-chord"/g)).toBe(3);
    expect(html).toContain('id="practice-controls"');
  });

  it('renders a pop song as bar boxes with capo and listen', async () => {
    const { status, html } = await get('/songs/perfect');
    expect(status).toBe(200);
    expect(html).toContain('Capo 1');
    expect(html).toContain('data-capo="1"');
    expect(html).toMatch(/href="https:\/\/www\.youtube\.com\/[^"]+" class="button button-quiet" target="_blank" rel="noopener">Listen/);
    expect(html).toContain('<button type="button" class="bar" popovertarget="chord-Em" data-strum="Em">Em</button>');
    expect(html).not.toContain('class="seg"');
    expect(html).not.toContain('class="lyric-line"');
  });

  it('renders two-chord bars as two buttons', async () => {
    const { html } = await get('/songs/wonderwall');
    expect(html).toContain('class="bar bar-split"');
    expect(html).toContain('class="bar-chord" popovertarget="chord-Em7"');
  });

  it('returns 404 for an unknown slug', async () => {
    const { status, html } = await get('/songs/nope');
    expect(status).toBe(404);
    expect(html).toContain('not found');
  });
});

describe('practice controls', () => {
  it('renders hidden controls with Play and the song bpm', async () => {
    const { html } = await get('/songs/amazing-grace');
    expect(html).toContain('<div class="strip-controls" id="practice-controls" data-bpm="80" hidden="">');
    expect(html).toContain('data-play="" aria-pressed="false">Play</button>');
    expect(html).toContain('<span data-bpm-value="">80</span>');
    expect(count(html, /data-bpm-step=/g)).toBe(2);
    expect(count(html, /data-speed=/g)).toBe(3);
    expect(html).toContain('<script src="/practice.js" defer=""></script>');
  });

  it('uses a different song bpm', async () => {
    const { html } = await get('/songs/perfect');
    expect(html).toMatch(/data-bpm="(\d+)" hidden=""/);
    const bpm = html.match(/data-bpm="(\d+)"/)![1];
    expect(bpm).not.toBe('80');
    expect(html).toContain(`<span data-bpm-value="">${bpm}</span>`);
  });

  it('starts at 80 when the song has no bpm', () => {
    const html = String(<Practice />);
    expect(html).toContain('data-bpm="80"');
    expect(html).toContain('<span data-bpm-value="">80</span>');
  });

  it('starts with Med scroll pressed', () => {
    const html = String(<Practice bpm={100} />);
    expect(html).toMatch(/aria-pressed="true">Med</);
    expect(count(html, /aria-pressed="true"/g)).toBe(1);
  });
});
