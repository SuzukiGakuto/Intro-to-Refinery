import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadDatasetFromDir } from './validate-data';
import { generateClaimsFiles, JET_KERO_NODE_IDS } from './extract-claims';
import { renderThresholdLedger } from './generate-threshold-ledger';
import { ingestCrudeAssay } from './ingest-crude-assay';

const dataDir = path.resolve(process.cwd(), 'data');

test('extract-claims generates Jet/Kero node, concept, and route files with B2/B10 columns', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const files = generateClaimsFiles(dataset, { scope: 'jet-kero', format: 'md' });
  const fileNames = new Set(files.map((f) => f.fileName));

  for (const nodeId of JET_KERO_NODE_IDS) {
    assert.ok(fileNames.has(`${nodeId}.md`), `Missing claim table for ${nodeId}`);
  }
  assert.ok(fileNames.has('route-jet.md'));
  assert.ok(fileNames.has('route-kero.md'));
  assert.ok(fileNames.has('distillation.md'));

  const cduDoc = files.find((f) => f.fileName === 'cdu.md')!;
  assert.ok(cduDoc.content.includes('対象セクション'));
  assert.ok(cduDoc.content.includes('根拠の種類（規格・教科書・公開資料・筆者の経験）'));
  assert.ok(cduDoc.content.includes('規格・管理ポイント（control_points）'));
  assert.ok(cduDoc.content.includes('起きうるトラブル（troubles）'));
  assert.ok(cduDoc.content.includes('経済性・制約（economics_constraint）'));
  assert.ok(cduDoc.content.includes('エンジニア向け注記（engineer_note）'));
});

test('generate-threshold-ledger distinguishes actual specs, educational rules, and TODO items', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const ledger = renderThresholdLedger(dataset);

  assert.ok(ledger.includes('## 1. 実際の規格限界（出典あり）'));
  assert.ok(ledger.includes('## 2. 教育用の仮ルール（出典なし・画面表現は「傾向」）'));
  assert.ok(ledger.includes('## 3. TODO（未確定・参照規格／根拠待ち）'));
  assert.ok(ledger.includes('rule-freeze-endpoint'));
  assert.ok(ledger.includes('kero_end_point'));
  assert.ok(ledger.includes('asphalt-penetration'));
});

test('ingest-crude-assay computes SHA-256, previews diff without modifying, and updates YAML on --apply', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crude-ingest-'));
  try {
    const crudeYamlPath = path.join(tmpDir, 'wti-light.yaml');
    fs.copyFileSync(path.join(dataDir, 'crudes', 'wti-light.yaml'), crudeYamlPath);

    const sourceFilePath = path.join(tmpDir, 'raw-assay.txt');
    fs.writeFileSync(sourceFilePath, 'sample raw assay bytes', 'utf8');

    const tableFilePath = path.join(tmpDir, 'cuts.csv');
    fs.writeFileSync(
      tableFilePath,
      ['end_c,cum_wt', '20,4.0', '175,38.0', '240,52.0', '280,60.0', '370,75.0'].join('\n'),
      'utf8'
    );

    const dryRun = ingestCrudeAssay({
      crudeYamlPath,
      sourceFilePath,
      tableFilePath,
      sourceUrl: 'https://example.org/assay',
      acquiredDate: '2026-11-29',
      apply: false,
    });
    assert.equal(dryRun.applied, false);
    assert.equal(dryRun.sha256.length, 64);
    assert.ok(dryRun.diffLines.length > 0);
    assert.ok(fs.readFileSync(crudeYamlPath, 'utf8').includes('source_verified: false'));

    const applied = ingestCrudeAssay({
      crudeYamlPath,
      sourceFilePath,
      tableFilePath,
      sourceUrl: 'https://example.org/assay',
      acquiredDate: '2026-11-29',
      apply: true,
    });
    assert.equal(applied.applied, true);
    const updatedText = fs.readFileSync(crudeYamlPath, 'utf8');
    assert.ok(updatedText.includes('source_verified: true'));
    assert.ok(updatedText.includes('tier: 1'));
    assert.ok(updatedText.includes(applied.sha256));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
