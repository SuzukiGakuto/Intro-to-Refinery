import fs from 'node:fs';
import path from 'node:path';
import { getAllValidRoutes } from '../src/utils/pageMeta';
import { loadStaticCatalog, normalizeSiteUrl } from './staticSiteGenerator';

const distDir = path.resolve(process.cwd(), 'dist');

const FORBIDDEN_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'EditorBar symbol', regex: /EditorBar/ },
  { label: 'UnitEditorModal symbol', regex: /UnitEditorModal/ },
  { label: 'SectionEditorModal symbol', regex: /SectionEditorModal/ },
  { label: 'EditorAuthModal symbol', regex: /EditorAuthModal/ },
  { label: 'DevEditorShell symbol', regex: /DevEditorShell/ },
  { label: 'EDITOR_PASSWORD string', regex: /EDITOR_PASSWORD/ },
  { label: '/api/editor endpoint', regex: /\/api\/editor/ },
  { label: 'scrypt auth symbol', regex: /\bscrypt\b/ },
  { label: 'CDU2 sample string', regex: /CDU2/ },
  { label: 'Dev Editor UI string (開発編集)', regex: /開発編集/ },
  { label: 'Export YAML button string', regex: /YAMLをエクスポート/ },
  { label: 'Zod runtime leakage (ZodError)', regex: /ZodError/ },
  { label: 'Zod runtime leakage (zod)', regex: /\bzod\b/ },
];

const FORBIDDEN_DIST_EXTENSIONS = new Set(['.pdf', '.map']);

const REQUIRED_HEADER_TOKENS = [
  'Content-Security-Policy:',
  "default-src 'none'",
  "script-src 'self'",
  "font-src 'self'",
  "frame-ancestors 'none'",
  'X-Content-Type-Options: nosniff',
  'X-Frame-Options: DENY',
  'Referrer-Policy:',
  'Permissions-Policy:',
];

function walkFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

export interface VerifyDistOptions {
  allowIndexing?: boolean;
  siteUrl?: string;
  dataDir?: string;
}

export function verifyDistDirectory(
  targetDistDir: string,
  allowIndexingOrOptions: boolean | VerifyDistOptions = process.env.ALLOW_INDEXING === 'true'
): {
  jsCount: number;
  fileCount: number;
  routeCount: number;
  errors: string[];
} {
  const opts: VerifyDistOptions =
    typeof allowIndexingOrOptions === 'boolean'
      ? { allowIndexing: allowIndexingOrOptions }
      : allowIndexingOrOptions;
  const allowIndexing = opts.allowIndexing ?? process.env.ALLOW_INDEXING === 'true';
  const dataDir = opts.dataDir ?? path.resolve(process.cwd(), 'data');
  const siteUrl = normalizeSiteUrl(opts.siteUrl ?? process.env.SITE_URL, []);

  const errors: string[] = [];
  if (!fs.existsSync(targetDistDir)) {
    return {
      jsCount: 0,
      fileCount: 0,
      routeCount: 0,
      errors: ['dist/ directory does not exist. Run npm run build first.'],
    };
  }

  const targetRedirectsPath = path.join(targetDistDir, '_redirects');
  if (!fs.existsSync(targetRedirectsPath)) {
    errors.push('dist/_redirects file is missing.');
  } else {
    const redirectsContent = fs.readFileSync(targetRedirectsPath, 'utf8');
    const nonCommentLines = redirectsContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));
    for (const line of nonCommentLines) {
      if (/\/:[A-Za-z0-9_]+/.test(line)) {
        errors.push(`dist/_redirects must not contain fragile wildcard placeholder rules: ${line}`);
      }
      if (/\shttps?:\/\//i.test(line) || /\s\/\/[^\s]/.test(line)) {
        errors.push(`dist/_redirects contains potential external/open redirect rule: ${line}`);
      }
      if (/^\/\*\s+\/index\.html\s+200\b/.test(line)) {
        errors.push('dist/_redirects must NOT contain catch-all "/* /index.html 200" so unknown URLs return 404.');
      }
    }
  }

  const targetHeadersPath = path.join(targetDistDir, '_headers');
  if (!fs.existsSync(targetHeadersPath)) {
    errors.push('dist/_headers file is missing.');
  } else {
    const headersContent = fs.readFileSync(targetHeadersPath, 'utf8');
    for (const token of REQUIRED_HEADER_TOKENS) {
      if (!headersContent.includes(token)) {
        errors.push(`dist/_headers is missing required security header directive: ${token}`);
      }
    }
    const hasNoindex = /X-Robots-Tag:\s*noindex,\s*nofollow/i.test(headersContent);
    if (!allowIndexing && !hasNoindex) {
      errors.push('dist/_headers must include "X-Robots-Tag: noindex, nofollow" unless ALLOW_INDEXING=true.');
    }
    if (allowIndexing && hasNoindex) {
      errors.push('dist/_headers must not include noindex when ALLOW_INDEXING=true.');
    }
  }

  const robotsPath = path.join(targetDistDir, 'robots.txt');
  if (!fs.existsSync(robotsPath)) {
    errors.push('dist/robots.txt file is missing.');
  } else {
    const robots = fs.readFileSync(robotsPath, 'utf8');
    if (!allowIndexing && !/Disallow:\s*\//i.test(robots)) {
      errors.push('dist/robots.txt must contain "Disallow: /" unless ALLOW_INDEXING=true.');
    }
    if (allowIndexing && /Disallow:\s*\//i.test(robots)) {
      errors.push('dist/robots.txt must not disallow crawling when ALLOW_INDEXING=true.');
    }
  }

  const indexHtmlPath = path.join(targetDistDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    errors.push('dist/index.html file is missing.');
  } else {
    const html = fs.readFileSync(indexHtmlPath, 'utf8');
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(html)) {
      errors.push('dist/index.html still references external Google Fonts.');
    }
    const scriptTags = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/gi) ?? [];
    for (const tag of scriptTags) {
      const inner = tag.replace(/^<script\b[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
      if (inner.length > 0) {
        errors.push('dist/index.html contains inline <script> content incompatible with strict script-src CSP.');
      }
    }
  }

  // Verify 404.html and all static route HTML files
  const notFoundHtmlPath = path.join(targetDistDir, '404.html');
  if (!fs.existsSync(notFoundHtmlPath)) {
    errors.push('dist/404.html is missing.');
  } else {
    const html404 = fs.readFileSync(notFoundHtmlPath, 'utf8');
    if (!/name="robots"\s+content="noindex,\s*nofollow"/i.test(html404)) {
      errors.push('dist/404.html must include <meta name="robots" content="noindex, nofollow" />.');
    }
  }

  let routeCount = 0;
  if (fs.existsSync(dataDir)) {
    const { catalog } = loadStaticCatalog(dataDir);
    const expectedRoutes = getAllValidRoutes(catalog);
    routeCount = expectedRoutes.length;

    for (const routePath of expectedRoutes) {
      const htmlPath =
        routePath === '/'
          ? path.join(targetDistDir, 'index.html')
          : path.join(targetDistDir, routePath.replace(/^\/+|\/+$/g, ''), 'index.html');

      if (!fs.existsSync(htmlPath)) {
        errors.push(`Missing pre-rendered static HTML for valid route ${routePath}`);
        continue;
      }

      const html = fs.readFileSync(htmlPath, 'utf8');
      if (!/<title>[^<]+<\/title>/i.test(html)) {
        errors.push(`Static HTML for ${routePath} is missing <title>`);
      }
      if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) {
        errors.push(`Static HTML for ${routePath} is missing meta description`);
      }
      if (!/<meta\s+property="og:title"\s+content="[^"]+"/i.test(html)) {
        errors.push(`Static HTML for ${routePath} is missing og:title`);
      }
      if (!/<div\s+id="root"><main\b[^>]*><h1\b[^>]*>[^<]+<\/h1>/i.test(html)) {
        errors.push(`Static HTML for ${routePath} is missing static summary inside #root`);
      }
      if (siteUrl && !html.includes(`<link rel="canonical" href="${siteUrl}${routePath}"`)) {
        errors.push(`Static HTML for ${routePath} is missing canonical link for SITE_URL`);
      }
      if (!siteUrl && /<link\s+rel="canonical"/i.test(html)) {
        errors.push(`Static HTML for ${routePath} must not include canonical link when SITE_URL is unset`);
      }
    }
  }

  const sitemapPath = path.join(targetDistDir, 'sitemap.xml');
  if (siteUrl && !fs.existsSync(sitemapPath)) {
    errors.push('dist/sitemap.xml must be generated when SITE_URL is set.');
  }
  if (!siteUrl && fs.existsSync(sitemapPath)) {
    errors.push('dist/sitemap.xml must not exist when SITE_URL is unset.');
  }

  const allFiles = walkFiles(targetDistDir);
  for (const fullPath of allFiles) {
    const rel = path.relative(targetDistDir, fullPath).replaceAll('\\', '/');
    const base = path.basename(fullPath);
    const ext = path.extname(base).toLowerCase();

    if (FORBIDDEN_DIST_EXTENSIONS.has(ext)) {
      errors.push(`Forbidden artifact extension in dist/: ${rel}`);
    }
    if (base === '.env' || base.startsWith('.env.')) {
      errors.push(`Forbidden .env file in dist/: ${rel}`);
    }
    if (rel.includes('assets/aistudio/')) {
      errors.push(`Forbidden aistudio asset remnant in dist/: ${rel}`);
    }
    if (base === 'image_4b19ea0c.png' || (ext === '.png' && rel.startsWith('assets/aistudio'))) {
      errors.push(`Forbidden image remnant in dist/: ${rel}`);
    }
  }

  const targetAssetsDir = path.join(targetDistDir, 'assets');
  const assetFiles = fs.existsSync(targetAssetsDir) ? fs.readdirSync(targetAssetsDir) : [];
  const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));
  const fontFiles = assetFiles.filter((f) => f.endsWith('.woff2'));

  if (jsFiles.length === 0) {
    errors.push('No compiled JS bundles found in dist/assets/.');
  }
  if (fontFiles.length === 0) {
    errors.push('No self-hosted .woff2 font bundles found in dist/assets/.');
  }

  for (const file of jsFiles) {
    const fullPath = path.join(targetAssetsDir, file);
    const content = fs.readFileSync(fullPath, 'utf8');
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(content)) {
        errors.push(`Bundle ${file} leaked ${rule.label}`);
      }
    }
  }

  return { jsCount: jsFiles.length, fileCount: allFiles.length, routeCount, errors };
}

const isCli =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('verify-dist.ts');

if (isCli) {
  const result = verifyDistDirectory(distDir);
  if (result.errors.length > 0) {
    console.error('❌ Production dist verification failed:');
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `✅ Verified dist/ (${result.routeCount} static route HTML(s), 404.html, ${result.jsCount} JS bundle(s), ${result.fileCount} total file(s), _headers, _redirects, robots.txt, self-hosted fonts): all checks passed.`
  );
}
