import { configDefaults, defineConfig } from 'vitest/config';

// Load .cho files as a default-export string, like the wrangler Text rule.
export default defineConfig({
  plugins: [
    {
      name: 'cho-text',
      transform(code, id) {
        if (id.endsWith('.cho')) return { code: `export default ${JSON.stringify(code)};`, map: null };
      },
    },
  ],
  // Skip agent worktrees.
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
});
