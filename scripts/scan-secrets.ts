import fs from 'node:fs';
import path from 'node:path';

export interface SecretFinding {
  file: string;
  line: number;
  rule: string;
}

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.playwright-cli',
  '.aistudio',
]);

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.pdf',
  '.zip',
  '.webm',
]);

const SECRET_RULES: Array<{ label: string; regex: RegExp }> = [
  { label: 'Google API key', regex: /AIza[0-9A-Za-z_-]{35}/ },
  { label: 'OpenAI-style secret key', regex: /\bsk-(?:proj-)?[0-9A-Za-z_-]{20,}/ },
  { label: 'GitHub PAT', regex: /\b(?:ghp_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{20,})/ },
  { label: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'Private key block', regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/ },
  { label: 'Slack token', regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
];

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const ALLOWED_EMAILS = new Set([
  'noreply@users.noreply.github.com',
  'user@example.com',
  'example@example.com',
]);

export function scanContentForSecrets(relPath: string, content: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(line)) {
        findings.push({ file: relPath, line: i + 1, rule: rule.label });
      }
    }

    EMAIL_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = EMAIL_REGEX.exec(line)) !== null) {
      const email = match[0].toLowerCase();
      if (!ALLOWED_EMAILS.has(email)) {
        findings.push({ file: relPath, line: i + 1, rule: `Email address (${email})` });
      }
    }
  }

  return findings;
}

export function scanRepositoryForSecrets(rootDir: string): SecretFinding[] {
  const findings: SecretFinding[] = [];

  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(rootDir, fullPath).replaceAll('\\', '/');

      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;

      if (entry.name === '.env' || (entry.name.startsWith('.env.') && entry.name !== '.env.example')) {
        findings.push({ file: relPath, line: 1, rule: 'Committed .env secret file' });
        continue;
      }

      if (entry.name === 'package-lock.json') continue;
      if (BINARY_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) continue;

      const content = fs.readFileSync(fullPath, 'utf8');
      findings.push(...scanContentForSecrets(relPath, content));
    }
  }

  walk(rootDir);
  return findings;
}

const isCli =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('scan-secrets.ts');

if (isCli) {
  const rootDir = path.resolve(process.cwd());
  const findings = scanRepositoryForSecrets(rootDir);
  if (findings.length > 0) {
    console.error('❌ Secret / personal email scan found issues:');
    for (const f of findings) {
      console.error(`  - ${f.file}:${f.line} [${f.rule}]`);
    }
    process.exit(1);
  }
  console.log('✅ Secret & email scan passed: zero leaked keys, tokens, .env files, or email addresses.');
}
