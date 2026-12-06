import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true } } },
  build: {
    target: 'es2020',
    // the app's logic (src/core) is one large chunk for now: ~2 MB, with the English dictionary and the report layouts
    chunkSizeWarningLimit: 4000,
  },
});
