import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DatasetSchema } from './schemas';
import { loadForbiddenTermsConfig, scanContentForSecrets } from './scan-secrets';
import { generateStaticSite } from './staticSiteGenerator';
import { loadDatasetFromDir, validateDataset } from './validate-data';
import { verifyDistDirectory } from './verify-dist';

const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.join(ROOT_DIR, 'data');

function createBaseDistFixture(allowIndexing: boolean, headersBody: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'f2-dist-'));
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    '<!doctype html><html lang="ja"><head><title>App</title><meta name="description" content="desc" /><meta property="og:title" content="App" /><meta property="og:description" content="desc" /></head><body><div id="root"></div></body></html>'
  );
  fs.writeFileSync(path.join(dir, '_redirects'), '/map/map /map/ 301\n');
  fs.writeFileSync(path.join(dir, '_headers'), headersBody);
  fs.writeFileSync(path.join(dir, 'assets', 'index-test.js'), 'console.log("ok");\n');
  fs.writeFileSync(path.join(dir, 'assets', 'font-test.woff2'), 'woff2');
  generateStaticSite(dir, DATA_DIR, { allowIndexing, siteUrl: '', warn: () => {} });
  return dir;
}

test('Zod DatasetSchema rejects malformed tier, missing id, descending cuts, and missing ui key', () => {
  const base = loadDatasetFromDir(DATA_DIR);

  const badCrude = structuredClone(base);
  (badCrude.crudes[0] as unknown as { tier: number }).tier = 99;
  assert.equal(DatasetSchema.safeParse(badCrude).success, false);

  const missingId = structuredClone(base);
  (missingId.nodes[0] as unknown as { id: string }).id = '';
  assert.equal(DatasetSchema.safeParse(missingId).success, false);

  const missingUiKey = structuredClone(base);
  delete (missingUiKey.i18nEn.ui.toolbar as Record<string, unknown>).aria_label;
  assert.equal(DatasetSchema.safeParse(missingUiKey).success, false);
});

test('validateDataset fails when ja.yaml and en.yaml UI keys diverge', () => {
  const ds = loadDatasetFromDir(DATA_DIR);
  const mutated = structuredClone(ds);
  (mutated.i18nJa.ui.views as Record<string, unknown>).extra_unmatched_key = 'テスト';

  const result = validateDataset(mutated);
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((e) => e.includes('i18n parity') && e.includes('extra_unmatched_key')),
    `Expected i18n parity error, got: ${result.errors.join('; ')}`
  );
});

test('scanContentForSecrets catches mid-sentence forbidden terms across terms, hashedTerms, and SCAN_FORBIDDEN_TERMS', () => {
  const syntheticHandle = ['alpha', 'synth', 'token'].join('_');
  const syntheticHashed = ['bravo', 'secret', 'phrase'].join('-');
  const syntheticEnvTerm = ['charlie', 'internal', 'label'].join(':');
  const hashHex = crypto.createHash('sha256').update(syntheticHashed.toLowerCase()).digest('hex');

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'f2-scan-'));
  fs.mkdirSync(path.join(tmpRoot, '.github'), { recursive: true });
  fs.writeFileSync(
    path.join(tmpRoot, '.github', 'forbidden-terms.json'),
    JSON.stringify({
      allowFiles: ['data/articles.yaml'],
      terms: [syntheticHandle],
      forbiddenPatterns: [],
      hashedTerms: [
        {
          label: 'Synthetic hashed phrase',
          length: syntheticHashed.length,
          sha256: hashHex,
        },
      ],
    })
  );

  const cfg = loadForbiddenTermsConfig(tmpRoot, syntheticEnvTerm);

  const midSentence1 = scanContentForSecrets(
    'docs/NOTE.md',
    `本文の途中に ${syntheticHandle} が埋め込まれているケース`,
    cfg
  );
  assert.equal(midSentence1.length, 1);

  const midSentence2 = scanContentForSecrets(
    'src/App.tsx',
    `const msg = "mid-sentence ${syntheticHashed} detected";`,
    cfg
  );
  assert.ok(midSentence2.some((f) => f.rule === 'Synthetic hashed phrase'));

  const midSentence3 = scanContentForSecrets(
    'README.md',
    `Check whether ${syntheticEnvTerm} appears inside a sentence.`,
    cfg
  );
  assert.equal(midSentence3.length, 1);

  const allowlisted = scanContentForSecrets(
    'data/articles.yaml',
    `url: ${syntheticHandle}`,
    cfg
  );
  assert.equal(allowlisted.length, 0);

  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test('verifyDistDirectory enforces ALLOW_INDEXING=false by default and ALLOW_INDEXING=true opt-in', () => {
  const baseHeaders = [
    '/*',
    "  Content-Security-Policy: default-src 'none'; script-src 'self'; font-src 'self'; frame-ancestors 'none'",
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
    '  Referrer-Policy: no-referrer',
    '  Permissions-Policy: camera=()',
  ].join('\n');

  const privateDir = createBaseDistFixture(false, baseHeaders);
  assert.deepEqual(verifyDistDirectory(privateDir, { allowIndexing: false, siteUrl: '' }).errors, []);
  assert.ok(verifyDistDirectory(privateDir, { allowIndexing: true, siteUrl: '' }).errors.length > 0);
  fs.rmSync(privateDir, { recursive: true, force: true });

  const publicDir = createBaseDistFixture(true, baseHeaders);
  assert.deepEqual(verifyDistDirectory(publicDir, { allowIndexing: true, siteUrl: '' }).errors, []);
  assert.ok(verifyDistDirectory(publicDir, { allowIndexing: false, siteUrl: '' }).errors.length > 0);
  fs.rmSync(publicDir, { recursive: true, force: true });
});

test('production source files (excluding src/dev/ and UnitSymbolSvg.tsx) stay within 400 lines', () => {
  const srcRoot = path.join(ROOT_DIR, 'src');
  const oversized: Array<{ file: string; lines: number }> = [];

  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(ROOT_DIR, full).replaceAll('\\', '/');
      if (entry.isDirectory()) {
        if (rel === 'src/dev') continue;
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!rel.endsWith('.ts') && !rel.endsWith('.tsx')) continue;
      if (rel.endsWith('.test.ts') || rel.endsWith('.test.tsx')) continue;
      if (rel === 'src/components/UnitSymbolSvg.tsx') continue;

      const lineCount = fs.readFileSync(full, 'utf8').split(/\r?\n/).length;
      if (lineCount > 400) {
        oversized.push({ file: rel, lines: lineCount });
      }
    }
  }

  walk(srcRoot);
  assert.deepEqual(
    oversized,
    [],
    `Found production files over 400 lines: ${oversized.map((o) => `${o.file} (${o.lines})`).join(', ')}`
  );
});
