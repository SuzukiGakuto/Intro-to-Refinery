import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { parse as parseYaml } from 'yaml';
import { generateStaticSite } from './scripts/staticSiteGenerator';

function yamlLoaderPlugin(): Plugin {
  return {
    name: 'yaml-loader',
    transform(code: string, id: string) {
      if (!id.endsWith('.yaml') && !id.endsWith('.yml')) {
        return null;
      }
      const parsed = parseYaml(code);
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
