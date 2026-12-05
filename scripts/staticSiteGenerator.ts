import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { ConceptItem, I18nStrings, Lang, NodeItem, ProductItem } from '../src/types/data';
import {
  getAllValidRoutes,
  getPageMetadata,
  type PageMetaCatalog,
  type PageMetadata,
} from '../src/utils/pageMeta';

export interface StaticSiteResult {
  routes: string[];
  routeCount: number;
  sitemapGenerated: boolean;
  warnings: string[];
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readYaml<T>(filePath: string): T {
  return parseYaml(fs.readFileSync(filePath, 'utf8')) as T;
}

export function loadStaticCatalog(dataDir: string): {
  catalog: PageMetaCatalog;
  i18nByLang: Record<Lang, I18nStrings>;
} {
  const nodesDoc = readYaml<{ nodes?: NodeItem[] }>(path.join(dataDir, 'nodes.yaml'));
  const productsDoc = readYaml<{ products?: ProductItem[] }>(path.join(dataDir, 'products.yaml'));
  const conceptsDoc = readYaml<{ concepts?: ConceptItem[] }>(path.join(dataDir, 'concepts.yaml'));
  const i18nJa = readYaml<I18nStrings>(path.join(dataDir, 'i18n', 'ja.yaml'));
  const i18nEn = readYaml<I18nStrings>(path.join(dataDir, 'i18n', 'en.yaml'));

  return {
    catalog: {
      nodes: nodesDoc.nodes ?? [],
      products: productsDoc.products ?? [],
      concepts: conceptsDoc.concepts ?? [],
    },
    i18nByLang: { ja: i18nJa, en: i18nEn },
  };
}

export function normalizeSiteUrl(
  rawSiteUrl: string | undefined,
  warnings: string[]
): string | null {
  const trimmed = (rawSiteUrl ?? '').trim();
  if (!trimmed) {
    warnings.push(
      '[static-site] SITE_URL is not set; skipping canonical URLs, og:url, and dist/sitemap.xml.'
    );
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      warnings.push(
        `[static-site] Ignoring SITE_URL with unsupported scheme (${parsed.protocol}); skipping canonical and sitemap.xml.`
      );
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    warnings.push(
      `[static-site] Invalid SITE_URL "${trimmed}"; skipping canonical and sitemap.xml.`
    );
    return null;
  }
}

function buildFallbackRootHtml(
  meta: PageMetadata,
  i18nJa: I18nStrings,
  isNotFound = false
): string {
  const paragraphs = meta.summaryLines
    .map((line) => `<p class="text-sm leading-relaxed text-slate-700">${escapeHtml(line)}</p>`)
    .join('');

  const navLinks = [
    { href: '/', label: i18nJa.nav.home },
    { href: '/map/', label: i18nJa.nav.map },
    { href: '/chain/', label: i18nJa.nav.chain },
    { href: '/crude/', label: i18nJa.nav.crude },
    { href: '/scenarios/', label: i18nJa.nav.scenarios },
    { href: '/articles/', label: i18nJa.nav.articles },
    { href: '/glossary/', label: i18nJa.nav.glossary },
    { href: '/about/', label: i18nJa.nav.about },
  ]
    .map(
      (item) =>
        `<a class="text-sky-700 underline" href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`
    )
    .join(' · ');

  const extra404Note = isNotFound
    ? `<p class="text-sm text-slate-600">${escapeHtml(
        '指定された URL のページは存在しません。以下のメニューから正しいページへ移動してください。'
      )}</p>`
    : '';

  return `<div id="root"><main class="mx-auto max-w-4xl space-y-3 px-4 py-8"><h1 class="text-xl font-bold text-slate-900">${escapeHtml(
    meta.summaryHeading
  )}</h1>${extra404Note}${paragraphs}<nav aria-label="${escapeHtml(
    i18nJa.layout.nav_heading
  )}" class="pt-2 text-xs">${navLinks}</nav></main></div>`;
}

function injectRouteHeadAndBody(
  templateHtml: string,
  routePath: string,
  meta: PageMetadata,
  siteTitle: string,
  siteUrl: string | null,
  i18nJa: I18nStrings,
  options: { isNotFound?: boolean } = {}
): string {
  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(meta.ogDescription)}" />`
  );

  // Remove any pre-existing injected canonical / robots / twitter / og:url lines before injecting fresh ones
  html = html.replace(/\s*<link\s+rel="canonical"[^>]*>\s*/gi, '\n');
  html = html.replace(/\s*<meta\s+property="og:(?:url|site_name)"[^>]*>\s*/gi, '\n');
  html = html.replace(/\s*<meta\s+name="twitter:(?:title|description)"[^>]*>\s*/gi, '\n');
  html = html.replace(/\s*<meta\s+name="robots"[^>]*>\s*/gi, '\n');

  const extraHeadTags = [
    `    <meta property="og:site_name" content="${escapeHtml(siteTitle)}" />`,
    `    <meta name="twitter:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `    <meta name="twitter:description" content="${escapeHtml(meta.ogDescription)}" />`,
  ];

  if (options.isNotFound) {
    extraHeadTags.push('    <meta name="robots" content="noindex, nofollow" />');
  } else if (siteUrl) {
    const fullUrl = `${siteUrl}${routePath}`;
    extraHeadTags.push(`    <link rel="canonical" href="${escapeHtml(fullUrl)}" />`);
    extraHeadTags.push(`    <meta property="og:url" content="${escapeHtml(fullUrl)}" />`);
  }

  html = html.replace('</head>', `${extraHeadTags.join('\n')}\n  </head>`);
  html = html.replace(
    /<div\s+id="root">[\s\S]*?<\/div>/i,
    buildFallbackRootHtml(meta, i18nJa, options.isNotFound)
  );

  return html;
}

export function generateStaticSite(
  distDir: string,
  dataDir: string,
  options: {
    siteUrl?: string;
    allowIndexing?: boolean;
    warn?: (msg: string) => void;
  } = {}
): StaticSiteResult {
  const warnings: string[] = [];
  const allowIndexing = options.allowIndexing ?? process.env.ALLOW_INDEXING === 'true';
  const indexTemplatePath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexTemplatePath)) {
    throw new Error(`dist/index.html not found at ${indexTemplatePath}`);
  }
  const templateHtml = fs.readFileSync(indexTemplatePath, 'utf8');
  const { catalog, i18nByLang } = loadStaticCatalog(dataDir);
  const siteUrl = normalizeSiteUrl(options.siteUrl ?? process.env.SITE_URL, warnings);
  const routes = getAllValidRoutes(catalog);

  // 1. Render every valid route to .../index.html
  for (const routePath of routes) {
    const meta = getPageMetadata(routePath, 'ja', catalog, i18nByLang);
    const rendered = injectRouteHeadAndBody(
      templateHtml,
      routePath,
      meta,
      i18nByLang.ja.site.title,
      siteUrl,
      i18nByLang.ja
    );
    const outFile =
      routePath === '/'
        ? indexTemplatePath
        : path.join(distDir, routePath.replace(/^\/+|\/+$/g, ''), 'index.html');
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, rendered, 'utf8');
  }

  // 2. Render dist/404.html for Cloudflare Pages real 404 responses
  const notFoundMeta: PageMetadata = {
    title: `404 ${i18nByLang.ja.states.missing_data} | ${i18nByLang.ja.site.title}`,
    description: i18nByLang.ja.site.description,
    ogTitle: `404 ${i18nByLang.ja.states.missing_data} | ${i18nByLang.ja.site.title}`,
    ogDescription: i18nByLang.ja.site.description,
    summaryHeading: `404 — ${i18nByLang.ja.states.missing_data}`,
    summaryLines: [i18nByLang.ja.site.description, i18nByLang.ja.site.footer_disclaimer],
  };
  const notFoundHtml = injectRouteHeadAndBody(
    templateHtml,
    '/404.html',
    notFoundMeta,
    i18nByLang.ja.site.title,
    null,
    i18nByLang.ja,
    { isNotFound: true }
  );
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

  // 3. Generate sitemap.xml only when SITE_URL is set
  const sitemapPath = path.join(distDir, 'sitemap.xml');
  let sitemapGenerated = false;
  if (siteUrl) {
    const urlsXml = routes
      .map((r) => `  <url><loc>${escapeHtml(`${siteUrl}${r}`)}</loc></url>`)
      .join('\n');
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
    fs.writeFileSync(sitemapPath, sitemapXml, 'utf8');
    sitemapGenerated = true;
  } else if (fs.existsSync(sitemapPath)) {
    fs.rmSync(sitemapPath, { force: true });
  }

  // 4. Write robots.txt and update _headers indexing rule
  const robotsContent = allowIndexing
    ? 'User-agent: *\nAllow: /\n'
    : 'User-agent: *\nDisallow: /\n';
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsContent, 'utf8');

  const headersPath = path.join(distDir, '_headers');
  if (fs.existsSync(headersPath)) {
    const raw = fs.readFileSync(headersPath, 'utf8');
    const cleanedLines = raw
      .split(/\r?\n/)
      .filter((line) => !/^\s*X-Robots-Tag:/i.test(line));
    if (!allowIndexing) {
      while (cleanedLines.length > 0 && cleanedLines[cleanedLines.length - 1].trim() === '') {
        cleanedLines.pop();
      }
      cleanedLines.push('  X-Robots-Tag: noindex, nofollow');
    }
    fs.writeFileSync(headersPath, `${cleanedLines.join('\n')}\n`, 'utf8');
  }

  // 5. Prune any AI Studio chat attachment remnants copied from public/assets/aistudio
  const aistudioAssetsDir = path.join(distDir, 'assets', 'aistudio');
  if (fs.existsSync(aistudioAssetsDir)) {
    fs.rmSync(aistudioAssetsDir, { recursive: true, force: true });
  }

  for (const w of warnings) {
    (options.warn ?? console.warn)(w);
  }

  return {
    routes,
    routeCount: routes.length,
    sitemapGenerated,
    warnings,
  };
}
