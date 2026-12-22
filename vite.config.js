import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { DEFAULT_SITE_URL, resolveSiteUrl } from './scripts/seo-config.mjs';

function rewriteSiteUrlPlugin() {
  const targetOrigin = resolveSiteUrl(process.env);
  return {
    name: 'rewrite-site-url-html',
    transformIndexHtml(html) {
      if (targetOrigin === DEFAULT_SITE_URL) return html;
      return html.replaceAll(DEFAULT_SITE_URL, targetOrigin);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), rewriteSiteUrlPlugin()],
  build: {
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        catalogo: resolve(import.meta.dirname, 'catalogo.html'),
        vivero: resolve(import.meta.dirname, 'vivero.html'),
        cuidados: resolve(import.meta.dirname, 'cuidados.html'),
        'venus-atrapamoscas': resolve(import.meta.dirname, 'venus-atrapamoscas.html'),
        drosera: resolve(import.meta.dirname, 'drosera.html'),
        sarracenia: resolve(import.meta.dirname, 'sarracenia.html'),
        nepenthes: resolve(import.meta.dirname, 'nepenthes.html'),
        pinguicula: resolve(import.meta.dirname, 'pinguicula.html'),
        juegos: resolve(import.meta.dirname, 'juegos.html'),
        'jugar-dionaea': resolve(import.meta.dirname, 'jugar-dionaea.html'),
        'jugar-vivero': resolve(import.meta.dirname, 'jugar-vivero.html'),
        contacto: resolve(import.meta.dirname, 'contacto.html'),
        admin: resolve(import.meta.dirname, 'admin.html'),
        privacidad: resolve(import.meta.dirname, 'privacidad.html'),
        terminos: resolve(import.meta.dirname, 'terminos.html'),
        devoluciones: resolve(import.meta.dirname, 'devoluciones.html'),
        smlich: resolve(import.meta.dirname, 'smlich.html'),
      },
      output: {
        manualChunks(id) {
          const normalized = id.replaceAll('\\', '/');
          if (
            normalized.includes('/node_modules/react/')
            || normalized.includes('/node_modules/react-dom/')
            || normalized.includes('/node_modules/scheduler/')
          ) {
            return 'react-vendor';
          }
          if (normalized.endsWith('/src/data/gallery.js')) {
            return 'gallery-data';
          }
          if (normalized.endsWith('/src/data/games.js')) {
            return 'games-data';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
});
