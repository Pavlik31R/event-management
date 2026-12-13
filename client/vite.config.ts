import { readFileSync } from 'node:fs';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import { runtimeCaching } from './src/pwa/runtimeCaching.ts';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string;
};

// Адреса сайту підставляється в index.html (%VITE_SITE_URL%) і в robots.txt / sitemap.xml
process.env.VITE_SITE_URL ??= 'http://localhost:5173';

/** robots.txt і sitemap.xml генеруються під час збірки з VITE_SITE_URL (одна адреса для HTML, карти сайту та robots) */
function seoFiles(siteUrl: string): Plugin {
  const publicPaths = ['/', '/about'];
  return {
    name: 'seo-files',
    generateBundle() {
      const urls = publicPaths
        .map((path) => `  <url><loc>${siteUrl}${path === '/' ? '/' : path}</loc></url>`)
        .join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      // Закриті розділи (потрібен вхід) не індексуються
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /events\nDisallow: /calendar\nDisallow: /tickets\nDisallow: /notifications\nDisallow: /locations\nDisallow: /tags\nDisallow: /users\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const siteUrl = (env.VITE_SITE_URL ?? process.env.VITE_SITE_URL ?? '').replace(/\/$/, '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      seoFiles(siteUrl),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Events — система управління подіями',
          short_name: 'Events',
          description: 'Перегляд подій, реєстрація та сповіщення в реальному часі',
          lang: 'uk',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          theme_color: '#2563eb',
          background_color: '#ffffff',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          // API та Socket.io — не сторінки застосунку: на них не діє перезапис на index.html
          navigateFallbackDenylist: [/^\/api\//, /^\/socket\.io\//],
          runtimeCaching,
        },
      }),
      // ANALYZE=1 — інтерактивна карта пакета (stats.html), ANALYZE=json — сирі дані (stats.json) для скриптів
      ...(process.env.ANALYZE
        ? [
            process.env.ANALYZE === 'json'
              ? visualizer({ filename: 'stats.json', template: 'raw-data', gzipSize: true })
              : visualizer({ filename: 'stats.html', gzipSize: true, brotliSize: true }),
          ]
        : []),
    ],
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    // Псевдонім @/ береться з paths у tsconfig.app.json
    resolve: { tsconfigPaths: true },
    build: {
      rollupOptions: {
        output: {
          // React і маршрутизатор рідко змінюються, тож виносяться в окремі файли: браузер тримає їх у кеші між
          // розгортаннями. Решту (Headless UI, Socket.io, форми, графіки, редактор) збирач розподіляє за графом
          // залежностей: вони потрапляють лише в chunks сторінок, які їх імпортують, а не в стартове завантаження.
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
            if (id.includes('node_modules/react-router')) return 'router';
            return undefined;
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      css: false,
    },
  };
});
