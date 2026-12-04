import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  loadForbiddenTermsConfig,
  scanContentForSecrets,
  type ForbiddenTermsConfig,
} from './scan-secrets';
import { verifyDistDirectory } from './verify-dist';
import {
  canonicalizeRedirectPath,
  isSafeExternalUrl,
  normalizePathname,
} from '../src/utils/router';

test('public/_headers defines strict CSP and browser security headers', () => {
  const headersPath = path.resolve(process.cwd(), 'public', '_headers');
  assert.equal(fs.existsSync(headersPath), true);
  const content = fs.readFileSync(headersPath, 'utf8');
  assert.match(content, /Content-Security-Policy:/);
  assert.match(content, /default-src 'none'/);
  assert.match(content, /script-src 'self'/);
  assert.match(content, /font-src 'self'/);
  assert.match(content, /frame-ancestors 'none'/);
  assert.match(content, /object-src 'none'/);
  assert.match(content, /X-Content-Type-Options:\s*nosniff/);
  assert.match(content, /X-Frame-Options:\s*DENY/);
  assert.match(content, /Referrer-Policy:/);
  assert.match(content, /Permissions-Policy:/);
});

test('public/_redirects avoids fragile /:id/:id wildcards, open redirects, and /* /index.html 200 catch-all', () => {
  const redirectsPath = path.resolve(process.cwd(), 'public', '_redirects');
  const content = fs.readFileSync(redirectsPath, 'utf8');
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
  assert.equal(
    lines.some((l) => /^\/\*\s+\/index\.html\s+200\b/.test(l)),
    false,
    'public/_redirects must not contain /* /index.html 200'
  );
  for (const line of lines) {
    assert.equal(/\/:[A-Za-z0-9_]+/.test(line), false);
    assert.equal(/\shttps?:\/\//i.test(line), false);
    assert.equal(/\s\/\/[^\s]/.test(line), false);
  }
});

test('router prevents external/scheme open redirects and validates external URLs', () => {
  assert.equal(normalizePathname('//evil.example/phish'), '/evil.example/phish/');
  assert.equal(normalizePathname('https://evil.example/'), '/');
  assert.equal(normalizePathname('javascript:alert(1)'), '/');
  assert.equal(canonicalizeRedirectPath('//evil.example/'), null);
  const collapsedDouble = canonicalizeRedirectPath('//evil.example//evil.example/');
  assert.ok(collapsedDouble);
  assert.equal(collapsedDouble.target.startsWith('//'), false);
  assert.equal(collapsedDouble.target, '/evil.example/');

  assert.equal(isSafeExternalUrl('https://example.com/spec'), true);
  assert.equal(isSafeExternalUrl('http://example.com/spec'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>'), false);
  assert.equal(isSafeExternalUrl('TODO'), false);
});

test('scanContentForSecrets enforces .github/forbidden-terms.json except on data/articles.yaml', () => {
  const alias = 'sample_pen_alias';
  const aliasHash = crypto.createHash('sha256').update(alias).digest('hex');
  const config: ForbiddenTermsConfig = {
    allowFiles: ['data/articles.yaml'],
    terms: ['internal_project_code'],
    forbiddenPatterns: [
      {
        label: 'note.com account URL outside allowlisted article catalog',
        regex: 'https?://note\\.com/[A-Za-z0-9_-]+',
      },
    ],
    hashedTerms: [
      {
        label: 'Hashed alias',
        length: alias.length,
        sha256: aliasHash,
      },
    ],
  };

  const sampleUrl = 'https://' + 'note.com/' + 'test_writer/n/n12345';
  const outsideFindings = scanContentForSecrets(
    'docs/SPEC.md',
    `url: ${sampleUrl}\nalias: ${alias}\ntag: internal_project_code`,
    config
  );
  assert.equal(outsideFindings.length, 3);

  // Allowed in data/articles.yaml, though real emails/secrets are still caught there
  const allowedArticleFindings = scanContentForSecrets(
    'data/articles.yaml',
    `url: ${sampleUrl}`,
    config
  );
  assert.deepEqual(allowedArticleFindings, []);

  const emailInArticles = scanContentForSecrets(
    'data/articles.yaml',
    'contact: leaked' + '@example.org',
    config
  );
  assert.equal(emailInArticles.length, 1);

  const loaded = loadForbiddenTermsConfig(process.cwd(), 'extra_secret_word');
  assert.ok(loaded.allowFiles.includes('data/articles.yaml'));
  assert.ok(loaded.terms.includes('extra_secret_word'));
  assert.ok(loaded.hashedTerms.length >= 2);
});

test('verifyDistDirectory rejects Google Fonts, inline scripts, missing _headers, and missing .woff2', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-dist-f1-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, '_redirects'), '/route/:id/:id /route/:id/ 301\n/* /index.html 200\n');
    fs.writeFileSync(
      path.join(tmpDir, 'index.html'),
      '<html><head><link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet"></head><body><script>alert(1)</script></body></html>'
    );
    fs.writeFileSync(path.join(tmpDir, 'assets', 'index.js'), 'console.log("ok");\n');

    const result = verifyDistDirectory(tmpDir);
    assert.ok(result.errors.some((e) => e.includes('dist/_headers file is missing')));
    assert.ok(result.errors.some((e) => e.includes('Google Fonts')));
    assert.ok(result.errors.some((e) => e.includes('inline <script>')));
    assert.ok(result.errors.some((e) => e.includes('wildcard placeholder rules')));
    assert.ok(result.errors.some((e) => e.includes('/* /index.html 200')));
    assert.ok(result.errors.some((e) => e.includes('dist/404.html is missing')));
    assert.ok(result.errors.some((e) => e.includes('.woff2')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
