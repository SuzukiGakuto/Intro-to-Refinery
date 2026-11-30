import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface SecretFinding {
  file: string;
  line: number;
  rule: string;
}

export interface HashedTermRule {
  label: string;
  length: number;
  sha256: string;
}

export interface ForbiddenPatternRule {
  label: string;
  regex: string;
}

export interface ForbiddenTermsConfig {
  allowFiles: string[];
  terms: string[];
  forbiddenPatterns: ForbiddenPatternRule[];
  hashedTerms: HashedTermRule[];
}

const DEFAULT_FORBIDDEN_CONFIG: ForbiddenTermsConfig = {
  allowFiles: ['data/articles.yaml'],
  terms: [],
  forbiddenPatterns: [],
  hashedTerms: [],
};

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

export function loadForbiddenTermsConfig(
  rootDir: string,
  envTermsRaw = process.env.SCAN_FORBIDDEN_TERMS ?? ''
): ForbiddenTermsConfig {
  const configPath = path.join(rootDir, '.github', 'forbidden-terms.json');
  let parsed: Partial<ForbiddenTermsConfig> = {};
  if (fs.existsSync(configPath)) {
    parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Partial<ForbiddenTermsConfig>;
  }

  const envTerms = envTermsRaw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  return {
    allowFiles: Array.isArray(parsed.allowFiles)
      ? parsed.allowFiles.map((f) => f.replaceAll('\\', '/'))
      : DEFAULT_FORBIDDEN_CONFIG.allowFiles,
    terms: [
      ...(Array.isArray(parsed.terms) ? parsed.terms.filter((t) => typeof t === 'string' && t.trim().length > 0) : []),
      ...envTerms,
    ],
    forbiddenPatterns: Array.isArray(parsed.forbiddenPatterns) ? parsed.forbiddenPatterns : [],
    hashedTerms: Array.isArray(parsed.hashedTerms) ? parsed.hashedTerms : [],
  };
}

export function scanContentForSecrets(
  relPath: string,
  content: string,
  forbiddenConfig: ForbiddenTermsConfig = DEFAULT_FORBIDDEN_CONFIG
): SecretFinding[] {
  const findings: SecretFinding[] = [];
  const normalizedRel = relPath.replaceAll('\\', '/');
  const isAllowlistedForTerms = forbiddenConfig.allowFiles.includes(normalizedRel);
  const lines = content.split(/\r?\n/);

  const compiledPatterns = forbiddenConfig.forbiddenPatterns.map((p) => ({
    label: p.label,
    regex: new RegExp(p.regex, 'i'),
  }));
  const normalizedTerms = forbiddenConfig.terms.map((t) => t.trim().toLowerCase()).filter(Boolean);

  const hashesByLength = new Map<number, Map<string, string>>();
  for (const h of forbiddenConfig.hashedTerms) {
    if (!Number.isInteger(h.length) || h.length <= 0 || !h.sha256) continue;
    let bucket = hashesByLength.get(h.length);
    if (!bucket) {
      bucket = new Map();
      hashesByLength.set(h.length, bucket);
    }
    bucket.set(h.sha256.toLowerCase(), h.label);
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(line)) {
        findings.push({ file: normalizedRel, line: i + 1, rule: rule.label });
      }
    }

    EMAIL_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = EMAIL_REGEX.exec(line)) !== null) {
      const email = match[0].toLowerCase();
      if (!ALLOWED_EMAILS.has(email)) {
        findings.push({ file: normalizedRel, line: i + 1, rule: `Email address (${email})` });
      }
    }

    if (isAllowlistedForTerms) {
      continue;
    }

    const lowerLine = line.toLowerCase();
    for (const term of normalizedTerms) {
      if (lowerLine.includes(term)) {
        findings.push({ file: normalizedRel, line: i + 1, rule: 'Forbidden configured term' });
      }
    }

    for (const pattern of compiledPatterns) {
      if (pattern.regex.test(line)) {
        findings.push({ file: normalizedRel, line: i + 1, rule: pattern.label });
      }
    }

    for (const [len, hashMap] of hashesByLength.entries()) {
      if (lowerLine.length < len) continue;
      const seenLabels = new Set<string>();
      for (let pos = 0; pos <= lowerLine.length - len; pos++) {
        const slice = lowerLine.slice(pos, pos + len);
        const digest = crypto.createHash('sha256').update(slice).digest('hex');
        const label = hashMap.get(digest);
        if (label && !seenLabels.has(label)) {
          seenLabels.add(label);
          findings.push({ file: normalizedRel, line: i + 1, rule: label });
        }
      }
    }
  }

  return findings;
}

export function scanRepositoryForSecrets(
  rootDir: string,
  forbiddenConfig: ForbiddenTermsConfig = loadForbiddenTermsConfig(rootDir)
): SecretFinding[] {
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
      findings.push(...scanContentForSecrets(relPath, content, forbiddenConfig));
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
    console.error('❌ Secret / forbidden-term / email scan found issues:');
    for (const f of findings) {
      console.error(`  - ${f.file}:${f.line} [${f.rule}]`);
    }
    process.exit(1);
  }
  console.log(
    '✅ Security scan passed: zero leaked keys, tokens, .env files, email addresses, or forbidden terms outside allowlisted files.'
  );
}
