import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // A waiting update is applied only after the user confirms (UpdatePrompt → SKIP_WAITING).
      registerType: 'prompt',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,png,jpg,svg,webmanifest,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      devOptions: {
        enabled: false,
      },
      manifest: {
        name: 'Pași Mici',
        short_name: 'Pași',
        description: 'Bilețele de încurajare, scrisori „deschide doar când...” și scrisori către viitor. Funcționează offline; datele rămân pe dispozitiv.',
        lang: 'ro',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#fde9c7',
        background_color: '#fde9c7',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
    }),
  ],
  server: {
    port: 5317,
  },
  preview: {
    port: 4317,
    strictPort: true,
  },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.message.includes('inlineDynamicImports option is deprecated')) return;
        warn(warning);
      },
    },
  },
})
