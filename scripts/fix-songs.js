// Fix common problems in songs/<group>/ files so they load.
// Usage: npm run songs:fix          (show what would change)
//        npm run songs:fix -- --write (change the files)
import { readdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import { parse } from '../src/parse.ts';

const write = process.argv.includes('--write');
const root = new URL('../songs/', import.meta.url);
const EXT = /\.(cho|chopro|chordpro|crd|pro|txt)$/i;

// Short ChordPro tag names to the names parse.ts reads.
const ALIAS = {
  t: 'title', st: 'artist', subtitle: 'artist',
  soc: 'start_of_chorus', eoc: 'end_of_chorus',
  sov: 'start_of_verse', eov: 'end_of_verse',
  sob: 'start_of_bridge', eob: 'end_of_bridge',
};
const SECTION = /^(pre-?chorus|verse|chorus|bridge|intro|outro|interlude|instrumental|solo|hook|refrain)(\s+\d+)?:?$/i;

const slugify = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titleCase = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

function fixText(text, slug, notes) {
  let out = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  out = out.replace(/^\s*\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}\s*$/gm, (line, name, value) => {
    const n = name.toLowerCase();
    // {c: Chorus} is a section label in many files. Other comments: a # line.
    if (['c', 'comment', 'ci', 'comment_italic'].includes(n)) {
      return value && SECTION.test(value) ? `[${value.replace(/:$/, '')}]` : `# ${value ?? ''}`;
    }
    const to = ALIAS[n] ?? n;
    if (to === name) return line;
    return value === undefined ? `{${to}}` : `{${to}: ${value}}`;
  });
  if (!/^\s*\{\s*title\s*:\s*\S/im.test(out)) {
    out = `{title: ${titleCase(slug)}}\n${out}`;
    notes.push(`added {title: ${titleCase(slug)}}. Check it, and add {artist: ...}`);
  }
  return out.endsWith('\n') ? out : `${out}\n`;
}

let changed = 0;
let bad = 0;
for (const folder of readdirSync(root, { withFileTypes: true })) {
  if (!folder.isDirectory() || folder.name.startsWith('.')) continue;
  for (const file of readdirSync(new URL(`${folder.name}/`, root))) {
    if (file.startsWith('.') || !EXT.test(file)) continue;
    const notes = [];
    const slug = slugify(file.replace(EXT, ''));
    const from = new URL(`${folder.name}/${file}`, root);
    const to = new URL(`${folder.name}/${slug}.cho`, root);
    const text = readFileSync(from, 'utf8');
    const fixed = fixText(text, slug, notes);
    const rename = file !== `${slug}.cho`;
    if (rename && existsSync(to)) notes.push(`cannot rename: ${slug}.cho is there`);
    else if (rename) notes.push(`rename to ${slug}.cho`);
    if (fixed !== text) notes.push('fix tags and line ends');

    let error;
    try {
      parse(slug, fixed);
    } catch (e) {
      error = e.message;
      bad++;
    }
    if (!notes.length && !error) continue;
    changed++;
    console.log(`songs/${folder.name}/${file}`);
    for (const n of notes) console.log(`  - ${n}`);
    if (error) console.log(`  ! still broken: ${error}`);
    if (!write) continue;
    writeFileSync(from, fixed);
    if (rename && !existsSync(to)) renameSync(from, to);
  }
}

if (!changed) console.log('All songs OK.');
else if (!write) console.log(`\n${changed} file(s) to fix. Run again with --write to change them.`);
if (bad) process.exitCode = 1;
