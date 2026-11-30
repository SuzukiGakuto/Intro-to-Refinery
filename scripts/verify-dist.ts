import fs from 'node:fs';
import path from 'node:path';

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
];

const FORBIDDEN_DIST_EXTENSIONS = new Set(['.pdf', '.map']);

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

export function verifyDistDirectory(targetDistDir: string): {
  jsCount: number;
  fileCount: number;
  errors: string[];
} {
  const errors: string[] = [];
  if (!fs.existsSync(targetDistDir)) {
    return {
      jsCount: 0,
      fileCount: 0,
      errors: ['dist/ directory does not exist. Run npm run build first.'],
    };
  }

  const targetRedirectsPath = path.join(targetDistDir, '_redirects');
  if (!fs.existsSync(targetRedirectsPath)) {
    errors.push('dist/_redirects file is missing.');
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
  const jsFiles = fs.existsSync(targetAssetsDir)
    ? fs.readdirSync(targetAssetsDir).filter((f) => f.endsWith('.js'))
    : [];

  if (jsFiles.length === 0) {
    errors.push('No compiled JS bundles found in dist/assets/.');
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

  return { jsCount: jsFiles.length, fileCount: allFiles.length, errors };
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
    `✅ Verified dist/ (${result.jsCount} JS bundle(s), ${result.fileCount} total file(s), _redirects): zero editor/auth/PDF/map/.env/aistudio artifacts.`
  );
}
