import { describe, expect, it } from 'vitest';
import app from './index';
import { songs } from './songs';
import { ASSETS, swScript } from './sw';

// All files in public/, as URL paths. Vite lists them; the files are not loaded.
const publicFiles = Object.keys(import.meta.glob('../public/**/*')).map((f) => f.replace('../public', ''));

describe('service worker', () => {
  it('pre-caches every file in public/', () => {
    expect([...ASSETS].sort()).toEqual(publicFiles.filter((f) => !f.endsWith('.DS_Store')).sort());
  });

  it('is served at /sw.js with every page', async () => {
    const res = await app.request('/sw.js');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/javascript');
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
    const js = await res.text();
    for (const url of ['/', '/chords', ...songs.map((s) => `/songs/${s.slug}`)]) expect(js).toContain(`"${url}"`);
    expect(js).toMatch(/const CACHE = "chord-book-[0-9a-z]+";/);
  });

  it('gets a new cache name when the page list changes', () => {
    const name = (js: string) => js.match(/const CACHE = "([^"]+)"/)![1];
    expect(name(swScript(['/a']))).toBe(name(swScript(['/a'])));
    expect(name(swScript(['/a']))).not.toBe(name(swScript(['/a', '/b'])));
  });

  it('links the manifest, icon and register script on every page', async () => {
    for (const path of ['/', '/chords', `/songs/${songs[0].slug}`]) {
      const html = await (await app.request(path)).text();
      expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest"/>');
      expect(html).toContain('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"/>');
      expect(html).toContain('<script src="/pwa.js" defer=""></script>');
    }
  });
});
