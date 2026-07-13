import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // colors.ts / format.ts are pure functions with no DOM needs; node env is
    // the most deterministic choice and avoids jsdom locale/timezone variance.
    environment: 'node',
    include: ['src/**/*.test.ts'],
    run: true,
  },
})
