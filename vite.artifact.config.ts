// Build para a app dentro do Claude (artifact): sem service worker,
// ficheiros com nome fixo e uma página só com o conteúdo.
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const build = new Intl.DateTimeFormat('pt-PT', {
  timeZone: 'America/New_York', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
}).format(new Date())

const pwaStub: Plugin = {
  name: 'pwa-stub',
  resolveId: (id) => (id === 'virtual:pwa-register' ? id : null),
  load: (id) => (id === 'virtual:pwa-register' ? 'export function registerSW(){return () => {}}' : null),
}

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build) },
  plugins: [react(), pwaStub],
  build: {
    outDir: 'dist-artifact',
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      output: { entryFileNames: 'app.js', assetFileNames: 'app.[ext]', inlineDynamicImports: true },
    },
  },
})
