import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`         → pasta dist/ para deploy (Netlify, Vercel…)
// `npm run build:single`  → um único index.html autocontido (Artifact / envio por arquivo)
// `npm run publish`       → versão publicada no repositório em ../docs/cordazero (GitHub Pages / link HTTPS)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'single' || mode === 'pages' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : mode === 'pages' ? '../docs/cordazero' : 'dist',
    emptyOutDir: true,
  },
}));
