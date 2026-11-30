import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scanContentForSecrets, scanRepositoryForSecrets } from './scan-secrets';
import { verifyDistDirectory } from './verify-dist';

test('scanContentForSecrets catches API keys, private keys, and personal emails', () => {
  const fakeKey = 'AIza' + 'SyD12345678901234567890123456789012';
  const fakeEmail = 'person' + '@example.org';
  const sample = [
    `const key = "${fakeKey}";`,
    `const contact = "${fakeEmail}";`,
    'const ok = "noreply@users.noreply.github.com";',
  ].join('\n');

  const findings = scanContentForSecrets('sample.ts', sample);
  assert.equal(findings.length, 2);
  assert.equal(findings[0].rule, 'Google API key');
  assert.ok(findings[1].rule.includes(fakeEmail));
});

test('scanRepositoryForSecrets passes on current clean repository', () => {
  const findings = scanRepositoryForSecrets(process.cwd());
  assert.deepEqual(findings, []);
});

test('verifyDistDirectory rejects .pdf, .map, .env, and assets/aistudio remnants', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-dist-test-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'assets', 'aistudio'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, '_redirects'), '/* /index.html 200\n');
    fs.writeFileSync(
      path.join(tmpDir, '_headers'),
      [
        '/*',
        "  Content-Security-Policy: default-src 'none'; script-src 'self'; font-src 'self'; frame-ancestors 'none'",
        '  X-Content-Type-Options: nosniff',
        '  X-Frame-Options: DENY',
        '  Referrer-Policy: strict-origin-when-cross-origin',
        '  Permissions-Policy: camera=()',
      ].join('\n')
    );
    fs.writeFileSync(path.join(tmpDir, 'index.html'), '<!doctype html><html><body><script type="module" src="/assets/index.js"></script></body></html>');
    fs.writeFileSync(path.join(tmpDir, 'assets', 'index.js'), 'console.log("ok");\n');
    fs.writeFileSync(path.join(tmpDir, 'assets', 'font.woff2'), 'woff2');
    fs.writeFileSync(path.join(tmpDir, 'assets', 'index.js.map'), '{}');
    fs.writeFileSync(path.join(tmpDir, 'assets', 'aistudio', 'spec.pdf'), '%PDF');
    fs.writeFileSync(path.join(tmpDir, '.env'), 'SECRET=1\n');

    const result = verifyDistDirectory(tmpDir);
    assert.ok(result.errors.some((e) => e.includes('.map')));
    assert.ok(result.errors.some((e) => e.includes('.pdf')));
    assert.ok(result.errors.some((e) => e.includes('.env')));
    assert.ok(result.errors.some((e) => e.includes('assets/aistudio/')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
