import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { parse as parseYaml } from 'yaml';
import { canonicalizeRedirectPath, DEFAULT_L0_NODE_IDS } from './src/utils/router.ts';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(process.cwd());

function loadL0NodeIds(): Set<string> {
  try {
    const nodesPath = path.join(ROOT_DIR, 'data', 'nodes.yaml');
    if (!fs.existsSync(nodesPath)) return new Set(DEFAULT_L0_NODE_IDS);
    const raw = fs.readFileSync(nodesPath, 'utf-8');
    const doc = parseYaml(raw) as { nodes?: Array<{ id?: string; layer?: string }> };
    const ids = new Set<string>();
    for (const node of doc?.nodes ?? []) {
      if (node?.layer === 'L0' && typeof node.id === 'string') {
        ids.add(node.id);
      }
    }
    return ids.size > 0 ? ids : new Set(DEFAULT_L0_NODE_IDS);
  } catch {
    return new Set(DEFAULT_L0_NODE_IDS);
  }
}

const STATIC_ASSET_PREFIXES = ['/assets/', '/src/', '/@', '/node_modules/'];

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  const l0NodeIds = loadL0NodeIds();

  // 301 Canonical Redirects for duplicated path segments and L0 unit routes (A1 & A6)
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }

    const reqPath = req.path;
    if (
      STATIC_ASSET_PREFIXES.some((prefix) => reqPath.startsWith(prefix)) ||
      path.posix.extname(reqPath) !== ''
    ) {
      next();
      return;
    }

    const qIdx = req.originalUrl.indexOf('?');
    const search = qIdx >= 0 ? req.originalUrl.slice(qIdx) : '';
    const redirect = canonicalizeRedirectPath(reqPath, search, l0NodeIds);
    if (redirect) {
      res.redirect(301, redirect.target);
      return;
    }

    next();
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
