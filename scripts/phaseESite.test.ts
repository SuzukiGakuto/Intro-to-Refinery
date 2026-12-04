import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { getAllValidRoutes, getPageMetadata } from '../src/utils/pageMeta';
import { generateStaticSite, loadStaticCatalog } from './staticSiteGenerator';
import { verifyDistDirectory } from './verify-dist';

const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.join(ROOT_DIR, 'data');

function createBaseDist(indexHtmlTemplate?: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase-e-dist-'));
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  const baseIndex =
    indexHtmlTemplate ?? fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  fs.writeFileSync(path.join(dir, 'index.html'), baseIndex, 'utf8');
  fs.copyFileSync(path.join(ROOT_DIR, 'public', '_headers'), path.join(dir, '_headers'));
  fs.copyFileSync(path.join(ROOT_DIR, 'public', '_redirects'), path.join(dir, '_redirects'));
  fs.writeFileSync(path.join(dir, 'assets', 'index-sample.js'), 'console.log("ok");\n');
  fs.writeFileSync(path.join(dir, 'assets', 'font-sample.woff2'), 'woff2');
  return dir;
}

test('getAllValidRoutes enumerates all valid routes and only existing unit inside routes', () => {
  const { catalog, i18nByLang } = loadStaticCatalog(DATA_DIR);
  const routes = getAllValidRoutes(catalog);

  assert.ok(routes.includes('/'));
  assert.ok(routes.includes('/map/'));
  assert.ok(routes.includes('/chain/'));
  assert.ok(routes.includes('/crude/'));
  assert.ok(routes.includes('/scenarios/'));
  assert.ok(routes.includes('/articles/'));
  assert.ok(routes.includes('/glossary/'));
  assert.ok(routes.includes('/about/'));
  assert.ok(routes.includes('/route/jet/'));
  assert.ok(routes.includes('/unit/cdu/'));
  assert.ok(routes.includes('/unit/cdu/inside/'));
  assert.ok(routes.includes('/concept/distillation/'));

  // Non-existing /inside/ and L0 /unit/ paths must NOT be generated
  assert.equal(routes.includes('/unit/sru/inside/'), false);
  assert.equal(routes.includes('/unit/up-explore/'), false);

  // Every route resolves distinct title and description from i18n/data
  const jetMeta = getPageMetadata('/route/jet/', 'ja', catalog, i18nByLang);
  assert.ok(jetMeta.title.includes('ジェット燃料'));
  assert.ok(jetMeta.title.includes(i18nByLang.ja.site.title));
  assert.ok(jetMeta.summaryLines.length > 0);

  const aboutMeta = getPageMetadata('/about/', 'ja', catalog, i18nByLang);
  assert.ok(aboutMeta.title.includes(i18nByLang.ja.ui.about.title));
});

test('generateStaticSite skips canonical and sitemap.xml with warning when SITE_URL is unset', () => {
  const dir = createBaseDist();
  const warnings: string[] = [];
  try {
    const result = generateStaticSite(dir, DATA_DIR, {
      siteUrl: '',
      allowIndexing: false,
      warn: (msg) => warnings.push(msg),
    });

    assert.ok(warnings.some((w) => w.includes('SITE_URL')));
    assert.equal(result.sitemapGenerated, false);
    assert.equal(fs.existsSync(path.join(dir, 'sitemap.xml')), false);
    assert.equal(fs.existsSync(path.join(dir, '404.html')), true);

    for (const routePath of result.routes) {
      const target =
        routePath === '/'
          ? path.join(dir, 'index.html')
          : path.join(dir, routePath.replace(/^\/+|\/+$/g, ''), 'index.html');
      assert.equal(fs.existsSync(target), true, `Expected static HTML for ${routePath}`);
      const html = fs.readFileSync(target, 'utf8');
      assert.equal(/<link\s+rel="canonical"/i.test(html), false);
      assert.equal(/<meta\s+property="og:url"/i.test(html), false);
    }

    const verifyResult = verifyDistDirectory(dir, { allowIndexing: false, siteUrl: '' });
    assert.deepEqual(verifyResult.errors, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('generateStaticSite emits canonical, og:url, and sitemap.xml when SITE_URL is set', () => {
  const dir = createBaseDist();
  const warnings: string[] = [];
  try {
    const result = generateStaticSite(dir, DATA_DIR, {
      siteUrl: 'https://example.pages.dev/',
      allowIndexing: true,
      warn: (msg) => warnings.push(msg),
    });

    assert.deepEqual(warnings, []);
    assert.equal(result.sitemapGenerated, true);

    const sitemap = fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8');
    for (const routePath of result.routes) {
      assert.ok(sitemap.includes(`<loc>https://example.pages.dev${routePath}</loc>`));
    }

    const cduInsideHtml = fs.readFileSync(path.join(dir, 'unit', 'cdu', 'inside', 'index.html'), 'utf8');
    assert.ok(
      cduInsideHtml.includes('<link rel="canonical" href="https://example.pages.dev/unit/cdu/inside/" />')
    );
    assert.ok(
      cduInsideHtml.includes('<meta property="og:url" content="https://example.pages.dev/unit/cdu/inside/" />')
    );
    assert.ok(cduInsideHtml.includes('常圧蒸留装置'));

    const html404 = fs.readFileSync(path.join(dir, '404.html'), 'utf8');
    assert.ok(html404.includes('<meta name="robots" content="noindex, nofollow" />'));
    assert.equal(/<link\s+rel="canonical"/i.test(html404), false);

    const verifyResult = verifyDistDirectory(dir, {
      allowIndexing: true,
      siteUrl: 'https://example.pages.dev',
    });
    assert.deepEqual(verifyResult.errors, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('public/_redirects has no /* /index.html 200 fallback and redirects duplicate routes cleanly', () => {
  const content = fs.readFileSync(path.join(ROOT_DIR, 'public', '_redirects'), 'utf8');
  assert.equal(/^\s*\/\*\s+\/index\.html\s+200\b/m.test(content), false);
  assert.ok(content.includes('/about/about/ /about/ 301'));
  assert.ok(content.includes('/scenarios/scenarios/ /scenarios/ 301'));
  assert.ok(content.includes('/route/lube/lube/ /route/lube/ 301'));
  assert.ok(content.includes('/unit/cdu/cdu/inside/ /unit/cdu/inside/ 301'));
});
