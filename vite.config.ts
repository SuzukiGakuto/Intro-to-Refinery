import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { parse as parseYaml } from 'yaml';
import { generateStaticSite } from './scripts/staticSiteGenerator';
import { loadLiveNoteTitleMap } from './scripts/noteTitleSync';

const LIVE_TITLE_REFRESH_MS = 60_000;

function yamlLoaderPlugin(): Plugin {
  const articlesYamlPath = path.resolve(import.meta.dirname, 'data', 'articles.yaml');
  let liveArticleTitles = new Map<string, string>();
  let lastFetchedAt = 0;
  let inflightRefresh: Promise<boolean> | null = null;

  const refreshLiveTitles = async (): Promise<boolean> => {
    if (process.env.NODE_TEST_CONTEXT || process.env.DISABLE_NOTE_TITLE_FETCH === 'true') {
      return false;
    }
    if (inflightRefresh) return inflightRefresh;

    inflightRefresh = (async () => {
      try {
        const nextMap = await loadLiveNoteTitleMap(articlesYamlPath);
        lastFetchedAt = Date.now();
        if (nextMap.size === 0) return false;

        let changed = nextMap.size !== liveArticleTitles.size;
        if (!changed) {
          for (const [url, title] of nextMap.entries()) {
            if (liveArticleTitles.get(url) !== title) {
              changed = true;
              break;
            }
          }
        }
        if (changed) {
          liveArticleTitles = nextMap;
        }
        return changed;
      } catch {
        return false;
      } finally {
        inflightRefresh = null;
      }
    })();

    return inflightRefresh;
  };

  return {
    name: 'yaml-loader',
    async buildStart() {
      await refreshLiveTitles();
    },
    configureServer(server) {
      server.middlewares.use(async (req, _res, next) => {
        const reqPath = req.url?.split('?')[0] ?? '';
        const shouldCheck =
          reqPath === '/articles/' ||
          reqPath === '/articles' ||
          reqPath === '/' ||
          reqPath.startsWith('/unit/') ||
          reqPath.startsWith('/concept/');
        if (shouldCheck && Date.now() - lastFetchedAt > LIVE_TITLE_REFRESH_MS) {
          const changed = await refreshLiveTitles();
          if (changed) {
            const mod = server.moduleGraph.getModuleById(articlesYamlPath);
            if (mod) {
              server.moduleGraph.invalidateModule(mod);
            }
          }
        }
        next();
      });
    },
    transform(code: string, id: string) {
      if (!id.endsWith('.yaml') && !id.endsWith('.yml')) {
        return null;
      }
      const parsed = parseYaml(code) as { articles?: Array<{ status?: string; url?: string; title?: string }> };
      const normalizedId = id.replaceAll('\\', '/');
      if (normalizedId.endsWith('/data/articles.yaml') && Array.isArray(parsed?.articles) && liveArticleTitles.size > 0) {
        for (const item of parsed.articles) {
          if (item.status === 'published' && item.url) {
            const liveTitle = liveArticleTitles.get(item.url);
            if (liveTitle) {
              item.title = liveTitle;
            }
          }
        }
      }
      return {
        code: `export default ${JSON.stringify(parsed)};`,
        map: null,
      };
    },
  };
}

function stripDevEditorModules(): Plugin {
  const virtualId = '\0empty-dev-editor';
  return {
    name: 'strip-dev-editor-modules',
    apply: 'build',
    resolveId(source) {
      const normalized = source.replaceAll('\\', '/');
      if (
        normalized.includes('/src/dev/') ||
        normalized.startsWith('./dev/') ||
        normalized.startsWith('../dev/') ||
        normalized.endsWith('DevEditorShell') ||
        normalized.endsWith('DevEditorShell.tsx') ||
        normalized.endsWith('DevContentProvider') ||
        normalized.endsWith('DevContentProvider.tsx')
      ) {
        return virtualId;
      }
      return null;
    },
    load(id) {
      if (id === virtualId) {
        return 'export default function EmptyDevModule() { return null; }\n';
      }
      return null;
    },
  };
}

function staticSitePlugin(): Plugin {
  return {
    name: 'static-site-generator',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const dataDir = path.resolve(import.meta.dirname, 'data');
      if (!fs.existsSync(distDir)) return;
      generateStaticSite(distDir, dataDir);
    },
  };
}

export default defineConfig(() => {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT) || 3000;

  return {
    plugins: [
      stripDevEditorModules(),
      yamlLoaderPlugin(),
      react(),
      tailwindcss(),
      staticSitePlugin(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
    },
    optimizeDeps: {
      include: ['yaml'],
    },
    server: {
      host,
      port,
      strictPort: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      host,
      port: Number(process.env.PREVIEW_PORT) || 4173,
      strictPort: true,
    },
  };
});
