import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

// Vitest configuration for the Pulse web frontend.
// Tests target pure utilities and Zustand stores (no DOM rendering),
// so the `node` environment is sufficient and keeps the run deterministic.
export default defineConfig({
  plugins: [react()],
  // Pin the root to apps/web so the test file globs and module resolution
  // work regardless of the directory vitest was invoked from.
  root: resolve(here),
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    // Run tests sequentially to keep output deterministic and isolated;
    // the suite is small and some store tests mutate shared module state.
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: true,
      },
    },
  },
});
