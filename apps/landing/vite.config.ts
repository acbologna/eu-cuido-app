import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A landing é publicada na raiz e o simulador em /simulador/ (mesma origem => localStorage compartilhado).
// Em desenvolvimento, /simulador é encaminhado para o servidor do simulador (porta 5174).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/simulador': { target: 'http://localhost:5174', ws: true },
    },
  },
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
  },
});
