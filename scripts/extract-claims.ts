import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadDatasetFromDir, type Dataset } from './validate-data';
import type { ConceptItem, NodeItem, ProductItem, SpecItem } from '../src/types/data';

export type ClaimKind = '数値' | '規格' | '仕組み' | '表現';
export type EvidenceBasis = '規格' | '教科書' | '公開資料' | '筆者の経験' | '要分類';

export interface ClaimRow {
  entityId: string;
  entityTitle: string;
  claim: string;
  kind: ClaimKind;
  section: string;
  source: string;
  status: string;
  basis: EvidenceBasis;
}

export const JET_KERO_NODE_IDS = [
  'crude-tank',
  'desalter',
  'cdu',
  'kero-hdt',
  'dryer',
  'additive',
  'product-tank',
  'loading',
] as const;

export const JET_KERO_CONCEPT_IDS = ['flashing', 'distillation', 'hydrotreating'] as const;
export const JET_KERO_PRODUCT_IDS = ['jet', 'kero'] as const;

function splitSentences(text: string | undefined): string[] {
  if (!text) return [];
  return text
    .split(/(?<=。)\s*|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function classifyClaim(
  sentence: string,
  sectionKey: 'summary' | 'why_needed' | 'control_points' | 'troubles' | 'economics_constraint' | 'engineer_note' | 'mechanism' | 'key_point' | 'route_note' | 'spec'
): { kind: ClaimKind; basis: EvidenceBasis } {
  const hasSpecSignals =
    /規格|ASTM|JIS|Def Stan|50〜600|pS\/m|-47℃|38℃|40℃|0\.008|0\.30|MSEP|CoA|引火点|氷点|析出点|導電率|電気伝導率/.test(
      sentence
    );
  const hasNumeric = /\d+(?:\.\d+)?\s*(?:℃|%|wt%|ppm|pS\/m|時間|段|kg|m|API|RON)/.test(sentence) || /TODO/.test(sentence);

  if (sectionKey === 'spec') {
    const isTodo = /TODO/.test(sentence);
    return {
      kind: isTodo || hasSpecSignals ? '規格' : '数値',
      basis: isTodo ? '要分類' : '規格',
    };
  }
  if (hasNumeric && !hasSpecSignals) {
    return {
      kind: '数値',
      basis: sectionKey === 'control_points' || sectionKey === 'engineer_note' ? '規格' : '教科書',
    };
  }
  if (sectionKey === 'control_points') {
    return {
      kind: hasSpecSignals ? '規格' : hasNumeric ? '数値' : '規格',
      basis: hasSpecSignals ? '規格' : '筆者の経験',
    };
  }
  if (sectionKey === 'why_needed' || sectionKey === 'summary' || sectionKey === 'mechanism' || sectionKey === 'key_point') {
    return {
      kind: hasSpecSignals ? '規格' : hasNumeric ? '数値' : '仕組み',
      basis: hasSpecSignals ? '規格' : '教科書',
    };
  }
  if (sectionKey === 'engineer_note') {
    return {
      kind: hasSpecSignals ? '規格' : hasNumeric ? '数値' : '表現',
      basis: hasSpecSignals ? '規格' : '筆者の経験',
    };
  }
  if (sectionKey === 'troubles' || sectionKey === 'economics_constraint') {
    return {
      kind: hasSpecSignals ? '規格' : hasNumeric ? '数値' : '表現',
      basis: '筆者の経験',
    };
  }
  return {
    kind: hasSpecSignals ? '規格' : '表現',
    basis: hasSpecSignals ? '規格' : '教科書',
  };
}

export function extractNodeClaims(node: NodeItem, dataset: Dataset): ClaimRow[] {
  const rows: ClaimRow[] = [];
  const statusLabel = node.status === 'verified' ? `確認済み (${node.verified_on ?? ''})` : 'ドラフト（確認中）';

  const sections: Array<{
    key: 'summary' | 'why_needed' | 'control_points' | 'troubles' | 'economics_constraint' | 'engineer_note';
    label: string;
    text?: string;
  }> = [
    { key: 'summary', label: '一言で（summary）', text: node.summary?.ja },
    { key: 'why_needed', label: 'なぜ必要か（why_needed）', text: node.why_needed?.ja },
    { key: 'control_points', label: '規格・管理ポイント（control_points）', text: node.control_points?.ja },
    { key: 'troubles', label: '起きうるトラブル（troubles）', text: node.troubles?.ja },
    { key: 'economics_constraint', label: '経済性・制約（economics_constraint）', text: node.economics_constraint?.ja },
    { key: 'engineer_note', label: 'エンジニア向け注記（engineer_note）', text: node.engineer_note?.ja },
  ];

  for (const sec of sections) {
    for (const sentence of splitSentences(sec.text)) {
      const { kind, basis } = classifyClaim(sentence, sec.key);
      rows.push({
        entityId: node.id,
        entityTitle: `${node.name.ja} (${node.id})`,
        claim: sentence,
        kind,
        section: sec.label,
        source: 'TODO（主張単位で出典紐付け）',
        status: statusLabel,
        basis,
      });
    }
  }

  for (const knob of dataset.knobs.filter((k) => k.node === node.id)) {
    const ref = dataset.references.find((r) => r.id === knob.source);
    const rationaleText =
      typeof knob.range_rationale === 'string'
        ? knob.range_rationale
        : knob.range_rationale?.ja;
    const isUiDisplay = knob.rationale_type === 'ui_display_range';
    rows.push({
      entityId: node.id,
      entityTitle: `${node.name.ja} (${node.id})`,
      claim: `操作変数「${knob.label?.ja ?? knob.id}」の範囲: ${knob.range.min}〜${knob.range.max} °${knob.range.unit}（既定 ${knob.range.default} °${knob.range.unit}）`,
      kind: '数値',
      section: '操作ノブ（knobs.yaml）',
      source: isUiDisplay
        ? `${rationaleText ?? '教育用の表示範囲'}（ui_display_range）`
        : ref
          ? `${knob.source}: ${ref.title}`
          : knob.source,
      status: !isUiDisplay && rationaleText === 'TODO' ? 'TODO（範囲根拠未確定）' : statusLabel,
      basis: isUiDisplay ? '筆者の経験' : '教科書',
    });
    if (knob.cut_note?.ja) {
      rows.push({
        entityId: node.id,
        entityTitle: `${node.name.ja} (${node.id})`,
        claim: knob.cut_note.ja,
        kind: '表現',
        section: '操作ノブ注記（cut_note）',
        source: ref ? `${knob.source}: ${ref.title}` : knob.source,
        status: statusLabel,
        basis: '規格',
      });
    }
  }

  return rows;
}

export function extractConceptClaims(concept: ConceptItem): ClaimRow[] {
  const rows: ClaimRow[] = [];
  const sections: Array<{
    key: 'summary' | 'mechanism' | 'key_point';
    label: string;
    text?: string;
  }> = [
    { key: 'summary', label: '概要（summary）', text: concept.summary?.ja },
    { key: 'mechanism', label: '仕組み（mechanism）', text: concept.mechanism?.ja },
    { key: 'key_point', label: '重要ポイント（key_point）', text: concept.key_point?.ja },
  ];

  for (const sec of sections) {
    for (const sentence of splitSentences(sec.text)) {
      const { kind, basis } = classifyClaim(sentence, sec.key);
      rows.push({
        entityId: concept.id,
        entityTitle: `${concept.name.ja} (${concept.id})`,
        claim: sentence,
        kind,
        section: sec.label,
        source: 'TODO（主張単位で出典紐付け）',
        status: 'ドラフト（確認中）',
        basis,
      });
    }
  }
  return rows;
}

export function extractProductClaims(product: ProductItem, specs: SpecItem[], dataset: Dataset): ClaimRow[] {
  const rows: ClaimRow[] = [];
  const statusLabel = product.status === 'verified' ? `確認済み (${product.verified_on ?? ''})` : 'ドラフト（確認中）';

  for (const sentence of splitSentences(product.note?.ja)) {
    const { kind, basis } = classifyClaim(sentence, 'route_note');
    rows.push({
      entityId: `route-${product.id}`,
      entityTitle: `製品経路: ${product.name.ja} (${product.id})`,
      claim: sentence,
      kind,
      section: '製品概要（products.yaml）',
      source: 'TODO（主張単位で出典紐付け）',
      status: statusLabel,
      basis,
    });
  }

  rows.push({
    entityId: `route-${product.id}`,
    entityTitle: `製品経路: ${product.name.ja} (${product.id})`,
    claim: `典型工程順序: ${product.route.join(' → ')}`,
    kind: '仕組み',
    section: '製品経路（route）',
    source: 'TODO（典型構成の根拠確認）',
    status: statusLabel,
    basis: '教科書',
  });

  for (const spec of specs) {
    const ref = dataset.references.find((r) => r.id === spec.source);
    const limitLabel =
      spec.limit.type === 'grade_dependent'
        ? `グレード依存（value: ${String(spec.limit.value)}, unit: ${spec.limit.unit}, 参照規格: ${spec.reference_standard?.name ?? 'TODO'}）`
        : `${spec.limit.type}: ${String(spec.limit.value)} ${spec.limit.unit}`;
    const hasTodo =
      spec.limit.value === 'TODO' ||
      spec.reference_standard?.name === 'TODO' ||
      spec.reference_standard?.url === 'TODO';

    rows.push({
      entityId: `route-${product.id}`,
      entityTitle: `製品経路: ${product.name.ja} (${product.id})`,
      claim: `規格項目「${spec.label?.ja ?? spec.property}」: ${limitLabel}`,
      kind: '規格',
      section: '製品規格（specs.yaml）',
      source: ref ? `${spec.source}: ${ref.title} (checked: ${spec.checked})` : spec.source,
      status: hasTodo ? 'TODO（未確定値・規格待ち）' : statusLabel,
      basis: spec.limit.value === 'TODO' && spec.reference_standard?.name === 'TODO' ? '要分類' : '規格',
    });
  }

  return rows;
}

function escapeMdCell(val: string): string {
  return val.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function escapeCsvCell(val: string): string {
  if (/[",\n]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function formatClaimsMarkdown(title: string, entityId: string, rows: ClaimRow[]): string {
  const lines: string[] = [
    `# 主張一覧: ${title}`,
    '',
    `- 対象ID: \`${entityId}\``,
    '- 用途: フェーズB（B2 / B6 / B10）事実主張・根拠レビュー表',
    '- 根拠の種類の区分: `規格` / `教科書` / `公開資料` / `筆者の経験` / `要分類`',
    '',
    '| # | 主張 | 種別（数値・規格・仕組み・表現） | 対象セクション | 出典 | 状態 | 根拠の種類（規格・教科書・公開資料・筆者の経験） |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];

  rows.forEach((row, idx) => {
    lines.push(
      `| ${idx + 1} | ${escapeMdCell(row.claim)} | ${escapeMdCell(row.kind)} | ${escapeMdCell(row.section)} | ${escapeMdCell(row.source)} | ${escapeMdCell(row.status)} | ${escapeMdCell(row.basis)} |`
    );
  });

  lines.push('');
  return lines.join('\n');
}

export function formatClaimsCsv(rows: ClaimRow[]): string {
  const header = ['entity_id', '主張', '種別', '対象セクション', '出典', '状態', '根拠の種類'];
  const lines = [header.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [r.entityId, r.claim, r.kind, r.section, r.source, r.status, r.basis].map(escapeCsvCell).join(',')
    );
  }
  return `${lines.join('\n')}\n`;
}

export interface GeneratedClaimFile {
  fileName: string;
  content: string;
  rowCount: number;
}

export function generateClaimsFiles(
  dataset: Dataset,
  options: { scope?: 'jet-kero' | 'all'; format?: 'md' | 'csv' } = {}
): GeneratedClaimFile[] {
  const scope = options.scope ?? 'jet-kero';
  const format = options.format ?? 'md';
  const files: GeneratedClaimFile[] = [];

  const targetNodes =
    scope === 'all'
      ? dataset.nodes
      : dataset.nodes.filter((n) => (JET_KERO_NODE_IDS as readonly string[]).includes(n.id));
  const targetConcepts =
    scope === 'all'
      ? dataset.concepts
      : dataset.concepts.filter((c) => (JET_KERO_CONCEPT_IDS as readonly string[]).includes(c.id));
  const targetProducts =
    scope === 'all'
      ? dataset.products
      : dataset.products.filter((p) => (JET_KERO_PRODUCT_IDS as readonly string[]).includes(p.id));

  for (const node of targetNodes) {
    const rows = extractNodeClaims(node, dataset);
    files.push({
      fileName: `${node.id}.${format}`,
      content:
        format === 'csv'
          ? formatClaimsCsv(rows)
          : formatClaimsMarkdown(`${node.name.ja} (${node.id})`, node.id, rows),
      rowCount: rows.length,
    });
  }

  for (const concept of targetConcepts) {
    const rows = extractConceptClaims(concept);
    files.push({
      fileName: `${concept.id}.${format}`,
      content:
        format === 'csv'
          ? formatClaimsCsv(rows)
          : formatClaimsMarkdown(`原理: ${concept.name.ja} (${concept.id})`, concept.id, rows),
      rowCount: rows.length,
    });
  }

  for (const product of targetProducts) {
    const productSpecs = dataset.specs.filter((s) => s.product === product.id);
    const rows = extractProductClaims(product, productSpecs, dataset);
    const id = `route-${product.id}`;
    files.push({
      fileName: `${id}.${format}`,
      content:
        format === 'csv'
          ? formatClaimsCsv(rows)
          : formatClaimsMarkdown(`製品経路: ${product.name.ja} (${product.id})`, id, rows),
      rowCount: rows.length,
    });
  }

  return files;
}

function main() {
  const args = process.argv.slice(2);
  const scopeArg = args.find((a) => a.startsWith('--scope='))?.split('=')[1];
  const formatArg = args.find((a) => a.startsWith('--format='))?.split('=')[1];
  const scope = scopeArg === 'all' ? 'all' : 'jet-kero';
  const format = formatArg === 'csv' ? 'csv' : 'md';

  const dataDir = path.resolve(process.cwd(), 'data');
  const outDir = path.resolve(process.cwd(), 'docs', 'claims');
  fs.mkdirSync(outDir, { recursive: true });

  const dataset = loadDatasetFromDir(dataDir);
  const files = generateClaimsFiles(dataset, { scope, format });

  for (const file of files) {
    fs.writeFileSync(path.join(outDir, file.fileName), file.content, 'utf8');
  }

  const totalRows = files.reduce((acc, f) => acc + f.rowCount, 0);
  console.log(
    `[extract-claims] Generated ${files.length} file(s) (${totalRows} claims) under docs/claims/ [scope=${scope}, format=${format}].`
  );
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main();
}
