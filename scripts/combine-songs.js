// Combine .cho files into one: tags from all files (first value wins), then each body in order. Fixes as in the build.
// Usage: bun run songs:combine songs/rock/out.cho a.cho b.cho [--force]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { EXT, fix, slugify, split } from './song-fix.js';

const args = process.argv.slice(2);
const force = args.includes('--force');
const [out, ...inputs] = args.filter((a) => a !== '--force');
if (!out || !inputs.length) {
  console.error('Usage: bun run songs:combine <out.cho> <in.cho> [in2.cho ...] [--force]');
  process.exit(1);
}
if (existsSync(out) && !force) {
  console.error(`${out} is there. Add --force to replace it.`);
  process.exit(1);
}

const ORDER = ['title', 'artist', 'level', 'bpm', 'time', 'capo', 'strum', 'listen'];
const header = new Map();
const bodies = [];
for (const file of inputs) {
  const { text, notes } = fix(readFileSync(file, 'utf8'), slugify(basename(file).replace(EXT, '')));
  notes.forEach((n) => console.warn(`${file}: ${n}`));
  const part = split(text);
  for (const [k, v] of part.header) if (!header.has(k)) header.set(k, v);
  bodies.push(part.body);
}
const keys = [...ORDER.filter((k) => header.has(k)), ...[...header.keys()].filter((k) => !ORDER.includes(k))];
writeFileSync(out, `${keys.map((k) => `{${k}: ${header.get(k)}}`).join('\n')}\n\n${bodies.join('\n\n')}\n`);
console.log(`Wrote ${out}`);
