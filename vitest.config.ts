import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Only the React plugin: the PWA and Tailwind plugins must not run in tests.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // The PWA plugin's virtual module, replaced by a typed stub (no update pending).
      'virtual:pwa-register/react': fileURLToPath(new URL('./src/test/pwa-register-stub.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
  },
})
