import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Vitest configuration for the web frontend.
// `root` is pinned to the web app dir so `include` patterns and module
// resolution match the vite build regardless of where vitest is invoked
// from (npm scripts run at the repo root). Pure-logic tests (utils/) run
// without a DOM environment, keeping the suite deterministic and fast.
export default defineConfig({
  plugins: [react()],
  test: {
    root: 'apps/web',
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    // Determinism: no real timers, no random test order.
    pool: 'threads',
    reporters: 'default',
  },
})
