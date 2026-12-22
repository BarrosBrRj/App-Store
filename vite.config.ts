import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// Ensure __dirname points to vite-plugin-pwa dist directory to prevent Node 22 createRequire('.') failure
if (typeof __dirname === 'undefined' || __dirname === '.') {
  try {
    (globalThis as any).__dirname = path.resolve(process.cwd(), 'node_modules/vite-plugin-pwa/dist');
  } catch {
    // fallback
  }
}

import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';
  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(isBuild ? [
        VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['icon.svg', 'logo.jpg'],
          workbox: {
            // O jogo Tranca Fechada mora em /tranca-fechada/ com SW próprio;
            // o SW da loja não pode sequestrar a navegação dele.
            navigateFallbackDenylist: [/^\/tranca-fechada/, /^\/nao-confia/, /^\/fuga-da-escola/],
          },
          manifest: {
            id: '/',
            name: 'App Store Premium - Marketplace Digital',
            short_name: 'App Store Premium',
            description: 'Marketplace PWA mobile-first de apps, jogos e ferramentas digitais exclusivas com divisão justa 80/20.',
            theme_color: '#0f172a',
            background_color: '#0f172a',
            display: 'standalone',
            start_url: '/',
            scope: '/',
            icons: [
              {
                src: '/icon.svg',
                sizes: '192x192 512x512',
                type: 'image/svg+xml',
                purpose: 'any',
              },
              {
                src: '/icon.svg',
                sizes: '512x512',
                type: 'image/svg+xml',
                purpose: 'maskable',
              },
            ],
          },
          devOptions: {
            enabled: false,
          },
        }),
      ] : []),
    ],
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR === 'false' ? undefined : (false as const),
      ws: process.env.DISABLE_HMR === 'false' ? undefined : (false as const),
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'false' ? {} : null,
    },
  };
});
