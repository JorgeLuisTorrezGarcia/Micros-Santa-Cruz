import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import path from 'path';
import {defineConfig} from 'vite';
import { renderDirectory } from './lineas/render.ts';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'simu-line-directory',
        transformIndexHtml: {
          order: 'pre',
          handler(html, context) {
            if (path.resolve(context.filename) !== path.resolve(import.meta.dirname, 'lineas/index.html')) return;
            const file = path.resolve(import.meta.dirname, 'public/data/rutas_micro_scz.geojson');
            return renderDirectory(html, readFileSync(file, 'utf8'));
          },
        },
      },
    ],
    build: {
      rolldownOptions: {
        input: {
          app: path.resolve(import.meta.dirname, 'index.html'),
          lineas: path.resolve(import.meta.dirname, 'lineas/index.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
