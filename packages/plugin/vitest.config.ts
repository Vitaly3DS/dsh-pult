import { defineConfig } from 'vitest/config'

// The plugin suite starts real HTTP/WebSocket servers and spawns child processes; on shared
// GitHub-hosted runners a 5 s default occasionally times a single flow-control test out.
// Keep generous per-test budgets so flakes do not mask real failures.
export default defineConfig({
  test: {
    testTimeout: 20000,
    hookTimeout: 20000,
    retry: 1,
  },
})
