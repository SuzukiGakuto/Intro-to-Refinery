import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const assetsDir = path.join(distDir, 'assets');
const redirectsPath = path.join(distDir, '_redirects');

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

if (!fs.existsSync(distDir)) {
  console.error('❌ dist/ directory does not exist. Run npm run build first.');
  process.exit(1);
}

if (!fs.existsSync(redirectsPath)) {
  console.error('❌ dist/_redirects file is missing.');
  process.exit(1);
}

const jsFiles = fs.existsSync(assetsDir)
  ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'))
  : [];

if (jsFiles.length === 0) {
  console.error('❌ No compiled JS bundles found in dist/assets/.');
  process.exit(1);
}

const hits: Array<{ file: string; label: string }> = [];

for (const file of jsFiles) {
  const fullPath = path.join(assetsDir, file);
  const content = fs.readFileSync(fullPath, 'utf8');
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.regex.test(content)) {
      hits.push({ file, label: rule.label });
    }
  }
}

if (hits.length > 0) {
  console.error('❌ Production bundle leaked dev-editor or auth artifacts:');
  for (const hit of hits) {
    console.error(`  - ${hit.file}: matched ${hit.label}`);
  }
  process.exit(1);
}

console.log(
  `✅ Verified dist/ (${jsFiles.length} JS bundle(s) + _redirects): zero editor/auth strings or chunks.`
);
