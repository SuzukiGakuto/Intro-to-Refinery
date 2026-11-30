import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadDatasetFromDir, type Dataset } from './validate-data';

function escapeMd(val: string): string {
  return val.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

export function renderThresholdLedger(dataset: Dataset): string {
  const refMap = new Map(dataset.references.map((r) => [r.id, r]));

  const confirmedSpecs = dataset.specs.filter(
    (s) => s.limit.value !== 'TODO' && s.limit.type !== 'grade_dependent'
  );
  const gradeDependentConfirmed = dataset.specs.filter(
    (s) =>
      s.limit.type === 'grade_dependent' &&
      s.reference_standard &&
      s.reference_standard.name !== 'TODO'
  );
  const todoSpecs = dataset.specs.filter(
    (s) =>
      s.limit.value === 'TODO' ||
      s.reference_standard?.name === 'TODO' ||
      s.reference_standard?.url === 'TODO'
  );

  const lines: string[] = [
    '# しきい値・規格限界 台帳（Threshold Ledger）',
    '',
    '本台帳は、サイト内の判定・警告・歩留まりモデル・規格表示に使われている **すべての閾値** を一元化し、以下を明確に区別する（フェーズB・B3）：',
    '1. **実際の規格限界（出典あり）**: 公的・国際規格（ASTM / Def Stan / JIS / 品確法）に基づく数値限界または規格参照。',
    '2. **教育用の仮ルール（出典なし）**: 学習サイト上の傾向表示に使う概念的な閾値。画面では「判定」ではなく **「傾向（教育用の仮ルール）」** と表示し、ツールチップに「教育用の仮ルールで、実測に基づく判定ではありません」を明記する。',
    '3. **TODO（未確定）**: 原典確認・規格番号照合前の項目。推測で埋めず、確認後に更新する。',
    '',
    '---',
    '',
    '## 1. 実際の規格限界（出典あり）',
    '',
    '| ID | 対象製品 | 項目 | 限界種別 | 値・単位 | 参照規格・出典 | 確認日 |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const s of confirmedSpecs) {
    const ref = refMap.get(s.source);
    lines.push(
      `| \`${s.id}\` | \`${s.product}\` | ${escapeMd(s.label?.ja ?? s.property)} | \`${s.limit.type}\` | \`${String(s.limit.value)} ${s.limit.unit}\` | ${escapeMd(ref ? `${s.source}: ${ref.title}` : s.source)} | ${s.checked} |`
    );
  }

  for (const s of gradeDependentConfirmed) {
    lines.push(
      `| \`${s.id}\` | \`${s.product}\` | ${escapeMd(s.label?.ja ?? s.property)} | \`grade_dependent\` | グレード依存（単一値なし・単位: ${escapeMd(s.limit.unit)}） | ${escapeMd(s.reference_standard?.name ?? s.source)} | ${s.checked} |`
    );
  }

  lines.push(
    '',
    '---',
    '',
    '## 2. 教育用の仮ルール（出典なし・画面表現は「傾向」）',
    '',
    '> 以下の閾値は教育目的のモデル挙動を説明するための仮設定であり、実プラントの設計・出荷判定には使用できません。',
    '',
    '| ソースファイル / ID | 区分 | パラメータ・閾値 | 画面での扱い | 出典メタ情報 | 確認日 |',
    '| --- | --- | --- | --- | --- | --- |'
  );

  for (const r of dataset.rules) {
    const thresholdParts: string[] = [];
    if (r.thresholds?.warn_above_c !== undefined) thresholdParts.push(`要注意 >= ${r.thresholds.warn_above_c}°C`);
    if (r.thresholds?.fail_above_c !== undefined) thresholdParts.push(`超過 >= ${r.thresholds.fail_above_c}°C`);
    if (r.thresholds?.warn_below_c !== undefined) thresholdParts.push(`要注意 <= ${r.thresholds.warn_below_c}°C`);
    if (r.thresholds?.fail_below_c !== undefined) thresholdParts.push(`超過 <= ${r.thresholds.fail_below_c}°C`);
    if (r.sulfur_bands_wt) {
      thresholdParts.push(
        `低負荷 <= ${r.sulfur_bands_wt.low_max} wt% / 中負荷 <= ${r.sulfur_bands_wt.medium_max} wt% / 高負荷 > ${r.sulfur_bands_wt.medium_max} wt%`
      );
    }
    lines.push(
      `| \`rules.yaml / ${r.id}\` | \`${r.rule_basis ?? 'educational_rule'}\` (Tier ${r.tier}) | ${escapeMd(thresholdParts.join(' / '))} | 傾向（教育用の仮ルール）＋ツールチップ | ${escapeMd(r.source)}（閾値自体の原典なし） | ${r.checked} |`
    );
  }

  for (const k of dataset.knobs) {
    const rationaleText =
      typeof k.range_rationale === 'string'
        ? k.range_rationale
        : k.range_rationale?.ja ?? 'TODO';
    const typeLabel = k.rationale_type === 'ui_display_range' ? ' [ui_display_range]' : '';
    lines.push(
      `| \`knobs.yaml / ${k.id}\` | 操作スライダー範囲 (Tier ${k.tier})${typeLabel} | min=${k.range.min}°${k.range.unit}, max=${k.range.max}°${k.range.unit}, default=${k.range.default}°${k.range.unit}, step=${k.range.step}°${k.range.unit} / gas=${k.gas_end_c}°C, naphtha=${k.naphtha_end_c}°C, atm=${k.atm_end_c}°C | TBP換算モデル（ASTM D86等との違いを注記・表示範囲: ${escapeMd(rationaleText)}） | ${escapeMd(k.source)} | ${k.checked} |`
    );
  }

  const econ = dataset.economics;
  lines.push(
    `| \`economics.yaml / ${econ.id}\` | 概念スプレッド閾値 (Tier ${econ.tier}) | min=${econ.slider.min}, max=${econ.slider.max}, jet_bias >= ${econ.thresholds.jet_bias_above}, diesel_bias <= ${econ.thresholds.diesel_bias_below} | 方向性イメージ表示のみ | ${escapeMd(econ.source)}（仮想ポイント） | ${econ.checked} |`
  );

  lines.push(
    '',
    '---',
    '',
    '## 3. TODO（未確定・参照規格／根拠待ち）',
    '',
    '| ファイル / ID | 対象項目 | 現状値 / 参照規格 | 必要な対応 |',
    '| --- | --- | --- | --- |'
  );

  for (const k of dataset.knobs.filter(
    (item) => item.rationale_type !== 'ui_display_range' && item.range_rationale === 'TODO'
  )) {
    lines.push(
      `| \`knobs.yaml / ${k.id}\` | \`range_rationale\`（${k.range.min}〜${k.range.max}°C の根拠） | \`TODO\` | 教科書・公開文献から TBP 灯油カット範囲の根拠を確定する |`
    );
  }

  for (const s of todoSpecs) {
    const refStd = s.reference_standard
      ? `${s.reference_standard.name} (${s.reference_standard.url ?? 'TODO'})`
      : '未設定';
    lines.push(
      `| \`specs.yaml / ${s.id}\` | ${escapeMd(s.label?.ja ?? s.property)} | value=\`${String(s.limit.value)}\` (${s.limit.type}) / 参照規格=\`${escapeMd(refStd)}\` | 単一規格値がないため画面は「グレード依存」表示。参照規格名・URLの確定要否を確認する |`
    );
  }

  lines.push('');
  return lines.join('\n');
}

function main() {
  const dataDir = path.resolve(process.cwd(), 'data');
  const outPath = path.resolve(process.cwd(), 'docs', 'threshold-ledger.md');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const dataset = loadDatasetFromDir(dataDir);
  const content = renderThresholdLedger(dataset);
  fs.writeFileSync(outPath, content, 'utf8');
  console.log('[generate-threshold-ledger] Wrote docs/threshold-ledger.md');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main();
}
