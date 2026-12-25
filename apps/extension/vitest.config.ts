import { defineConfig } from 'vitest/config';

// Kept apart from vite.config.ts so a test run does not load the extension build plugins.
export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
