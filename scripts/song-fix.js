// Text fixes for .cho files. Used by song-index.js (each build) and combine-songs.js.
export const EXT = /\.(cho|chopro|chordpro|crd|pro|txt)$/i;

const ALIAS = {
  t: 'title', st: 'artist', subtitle: 'artist', tempo: 'bpm',
  soc: 'start_of_chorus', eoc: 'end_of_chorus',
  sov: 'start_of_verse', eov: 'end_of_verse',
  sob: 'start_of_bridge', eob: 'end_of_bridge',
};
const DROP = ['np', 'new_page', 'npp', 'new_physical_page', 'cb', 'column_break'];
const WORDS = 'pre-?chorus|verse|chorus|bridge|intro|outro|interlude|instrumental|solo|hook|refrain';
const SECTION = new RegExp(`^(${WORDS})(\\s+\\d+)?:?$`, 'i');
const TAG = /^\s*\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}\s*$/;
const TAB_ROW = /-{3}/;

export const slugify = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titleCase = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

function fixLine(line) {
  const tag = line.match(TAG);
  if (tag) {
    const [, name, value] = tag;
    const n = name.toLowerCase();
    if (DROP.includes(n)) return null;
    // {c: Chorus} is a section label in many files
    if (['c', 'comment', 'ci', 'comment_italic'].includes(n)) {
      return value && SECTION.test(value) ? `[${value.replace(/:$/, '')}]` : `# ${value ?? ''}`;
    }
    const to = ALIAS[n] ?? n;
    if (to === name) return line;
    return value === undefined ? `{${to}}` : `{${to}: ${value}}`;
  }
  if (TAB_ROW.test(line)) return line;
  // "V1:" -> [Verse 1], "Intro, Verse:" -> [Intro, Verse]
  const short = line.match(/^\s*([VC])(\d+):\s*$/);
  if (short) return `[${short[1] === 'V' ? 'Verse' : 'Chorus'} ${short[2]}]`;
  if (new RegExp(`^\\s*(${WORDS})(\\s*\\d+)?(\\s*,\\s*(${WORDS})(\\s*\\d+)?)*\\s*:\\s*$`, 'i').test(line)) {
    return `[${line.trim().replace(/:$/, '')}]`;
  }
  return line;
}

// Returns the fixed text and notes about what to check by hand
export function fix(text, slug) {
  const notes = [];
  const lines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    // "{artist: X}[Intro]" and "text[Solo]": the tag or label goes on its own line
    .replace(/^(\s*\{[^}]*\})[ \t]*(\S.*)$/gm, '$1\n$2')
    .replace(new RegExp(`^(.*\\S)[ \\t]*(\\[(?:${WORDS})[^\\]]*\\])[ \\t]*$`, 'gim'), '$1\n$2')
    .split('\n')
    .map(fixLine)
    .filter((l) => l !== null);
  let out = lines.join('\n').replace(/\n{3,}/g, '\n\n');
  if (!/^\s*\{\s*title\s*:\s*\S/im.test(out)) {
    out = `{title: ${titleCase(slug)}}\n${out}`;
    notes.push(`added {title: ${titleCase(slug)}}. Check it and add {artist: ...}`);
  }
  return { text: out.trim() + '\n', notes };
}

// Header tags ({title: ...}) and the body (everything else) of a fixed file
const NOT_HEADER = new RegExp(`^(start_of_|end_of_|sot$|eot$|${WORDS}$)`, 'i');
export function split(text) {
  const header = new Map();
  const body = [];
  for (const line of text.split('\n')) {
    const tag = line.match(TAG);
    if (tag && tag[2] !== undefined && !NOT_HEADER.test(tag[1])) {
      const name = tag[1].toLowerCase();
      if (!header.has(name)) header.set(name, tag[2]);
    } else body.push(line);
  }
  return { header, body: body.join('\n').trim() };
}
