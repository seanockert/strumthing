export const longestWord = (text: string) => Math.max(...text.split(/\s+/).map((w) => w.length));
