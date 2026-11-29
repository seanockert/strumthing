// Letters in the longest word. CSS sizes a title or a row of chords with it, so it fits.
export const longestWord = (text: string) => Math.max(...text.split(/\s+/).map((w) => w.length));
