import { defineConfig } from 'vitest/config';

// The app is published as a GitHub *project* page at
// https://danmux.github.io/heat/ , so every asset must be served from
// the "/heat/" sub-path. Keep this in sync with the repo name.
export default defineConfig({
  base: '/heat/',
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['test/**/*.test.ts'],
  },
});
