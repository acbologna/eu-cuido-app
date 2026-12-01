import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Publicado em /simulador/ (mesma origem da landing => lê o cadastro salvo no localStorage).
export default defineConfig(({ command }) => ({
  base: command === 'serve' ? '/simulador/' : './',
  plugins: [react()],
  server: { port: 5174, strictPort: true },
  build: {
    outDir: '../../dist/simulador',
    emptyOutDir: true,
  },
}));
