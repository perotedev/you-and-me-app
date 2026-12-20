import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Unit tests only need the `@` alias, not the app's Vite plugins.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: { include: ['src/**/*.test.ts'] },
});
