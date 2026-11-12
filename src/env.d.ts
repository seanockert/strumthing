declare module '*.cho' {
  const text: string;
  export default text;
}

// Vite (vitest) lists files at transform time. Used by tests only.
interface ImportMeta {
  glob(pattern: string): Record<string, () => Promise<unknown>>;
}
