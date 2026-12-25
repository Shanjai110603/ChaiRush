import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative, so the build works in any folder and inside a Capacitor app.
  base: './',
  build: {
    target: 'es2022',
    // Phaser alone is about 1.5 MB before compression.
    chunkSizeWarningLimit: 2000,
  },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
