import express from 'express';
import path from 'path';
import dotenv from 'dotenv';

// Ensure __dirname is an absolute path to prevent vite-plugin-pwa / createRequire('.') crash in Node 22
if (typeof __dirname === 'undefined' || __dirname === '.') {
  try {
    (globalThis as any).__dirname = path.resolve(process.cwd(), 'node_modules/vite-plugin-pwa/dist');
  } catch {
    // fallback
  }
}

import { createServer as createViteServer } from 'vite';
import { createApp } from './src/server/createApp';

dotenv.config();

const PORT = 3000;
const HOST = '0.0.0.0';

async function startServer() {
  const app = createApp();

  // --------------------------------------------------------------------------
  // VITE MIDDLEWARE (Development) vs STATIC ASSETS (Production)
  // --------------------------------------------------------------------------

  if (process.env.NODE_ENV !== 'production') {
    // HMR is disabled in AI Studio environment to prevent WebSocket reconnection errors
    const isHmrDisabled = process.env.DISABLE_HMR !== 'false';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : undefined,
        ws: isHmrDisabled ? false : undefined,
        watch: isHmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[App Store Premium Server] Rodando na porta ${PORT} (${HOST})`);
  });
}

startServer().catch(err => {
  console.error('[Server Error] Falha fatal ao iniciar servidor:', err);
  process.exit(1);
});
