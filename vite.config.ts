import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import { serviceWorker } from './pwa/plugin.ts'
import { devApi } from './server/devApi.ts'

export default defineConfig({
  // Relative base and hash navigation: the same build runs from any web host
  // and, later, from a Capacitor WebView.
  base: './',
  plugins: [react(), tailwindcss(), devApi(), serviceWorker()],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    rollupOptions: {
      // The privacy page is a plain one: Google has to read it without running the app.
      input: ['index.html', 'confidentialite.html'],
    },
  },
  server: {
    port: 2525,
    strictPort: true,
  },
  preview: {
    port: 2525,
    strictPort: true,
  },
})
