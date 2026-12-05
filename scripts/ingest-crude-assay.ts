import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse, stringify } from 'yaml';
import type { CrudeCut, CrudeItem } from '../src/types/data';

export interface IngestAssayOptions {
  crudeYamlPath: string;
  sourceFilePath: string;
  tableFilePath: string;
  sourceUrl?: string;
  acquiredDate?: string;
  api?: number;
  sulfurWt?: number;
  residueCutC?: number;
  basis?: 'wt%' | 'vol%';
  apply?: boolean;
}

export interface IngestAssayResult {
  crudeId: string;
  sha256: string;
  previousYaml: string;
  nextYaml: string;
  diffLines: string[];
  applied: boolean;
}

export function computeFileSha256(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function parseCutTableFile(tableFilePath: string): CrudeCut[] {
  const raw = fs.readFileSync(tableFilePath, 'utf8').trim();
  let cuts: CrudeCut[];

  if (tableFilePath.endsWith('.json')) {
    const parsed = JSON.parse(raw) as Array<{ end_c: number; cum_wt: number }>;
    if (!Array.isArray(parsed)) {
      throw new Error('JSON cut table must be an array of { end_c, cum_wt }');
    }
    cuts = parsed.map((row) => ({
      end_c: Number(row.end_c),
      cum_wt: Number(row.cum_wt),
    }));
  } else {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));
    cuts = [];
    for (const line of lines) {
      const [colA, colB] = line.split(',').map((s) => s.trim());
      if (colA === 'end_c' && colB === 'cum_wt') continue;
      const end_c = Number(colA);
      const cum_wt = Number(colB);
      if (Number.isNaN(end_c) || Number.isNaN(cum_wt)) {
        throw new Error(`Invalid CSV cut table row: "${line}"`);
      }
      cuts.push({ end_c, cum_wt });
    }
  }

  if (cuts.length === 0) {
    throw new Error(`Cut table is empty: ${tableFilePath}`);
  }
  for (let i = 1; i < cuts.length; i++) {
    if (cuts[i].end_c <= cuts[i - 1].end_c) {
      throw new Error(`cuts.end_c must be strictly ascending (row ${i})`);
    }
    if (cuts[i].cum_wt < cuts[i - 1].cum_wt) {
      throw new Error(`cuts.cum_wt must be non-decreasing (row ${i})`);
    }
  }
  return cuts;
}

export function buildLineDiff(beforeText: string, afterText: string): string[] {
  const before = beforeText.split(/\r?\n/);
  const after = afterText.split(/\r?\n/);
  const maxLen = Math.max(before.length, after.length);
  const diff: string[] = [];

  for (let i = 0; i < maxLen; i++) {
    const b = before[i];
    const a = after[i];
    if (b === a) continue;
    if (b !== undefined) diff.push(`- ${b}`);
    if (a !== undefined) diff.push(`+ ${a}`);
  }
  return diff;
}

export function ingestCrudeAssay(options: IngestAssayOptions): IngestAssayResult {
  if (!fs.existsSync(options.crudeYamlPath)) {
    throw new Error(`Crude YAML not found: ${options.crudeYamlPath}`);
  }
  if (!fs.existsSync(options.sourceFilePath)) {
    throw new Error(`Original source file not found: ${options.sourceFilePath}`);
  }
  if (!fs.existsSync(options.tableFilePath)) {
    throw new Error(`Cut table file not found: ${options.tableFilePath}`);
  }

  const previousYaml = fs.readFileSync(options.crudeYamlPath, 'utf8');
  const doc = parse(previousYaml) as { crudes?: CrudeItem[] };
  const crude = doc?.crudes?.[0];
  if (!crude) {
    throw new Error(`Expected crudes[0] in ${options.crudeYamlPath}`);
  }

  const sha256 = computeFileSha256(options.sourceFilePath);
  const cuts = parseCutTableFile(options.tableFilePath);
  const acquiredDate = options.acquiredDate ?? new Date().toISOString().slice(0, 10);
  const residueCutC = options.residueCutC ?? crude.provenance?.residue_cut_c ?? 370;
  const basis = options.basis ?? crude.provenance?.basis ?? 'wt%';
  const sourceUrl = options.sourceUrl ?? crude.provenance?.source_url ?? 'TODO';

  const verified = sourceUrl !== 'TODO';
  const updatedCrude: CrudeItem = {
    ...crude,
    api: options.api ?? crude.api,
    sulfur_wt: options.sulfurWt ?? crude.sulfur_wt,
    tier: verified ? 1 : crude.tier,
    evidence_classification: verified ? 'source_backed' : 'unverified',
    checked: acquiredDate,
    provenance: {
      source_verified: verified,
      file_name: path.basename(options.sourceFilePath),
      sha256,
      acquired_date: acquiredDate,
      residue_cut_c: residueCutC,
      cut_definition: `Atmospheric residue >${residueCutC}°C (100 - cum_wt@${residueCutC}°C)`,
      basis,
      distillation_method: crude.provenance?.distillation_method ?? 'TBP',
      pressure_basis:
        crude.provenance?.pressure_basis ?? 'Atmospheric equivalent (101.325 kPa / 760 mmHg)',
      educational_assumptions: crude.provenance?.educational_assumptions,
      source_url: sourceUrl,
    },
    cuts,
  };

  const nextYaml = stringify({ crudes: [updatedCrude] }, { lineWidth: 0 });
  const diffLines = buildLineDiff(previousYaml, nextYaml);

  if (options.apply) {
    fs.writeFileSync(options.crudeYamlPath, nextYaml, 'utf8');
  }

  return {
    crudeId: crude.id,
    sha256,
    previousYaml,
    nextYaml,
    diffLines,
    applied: Boolean(options.apply),
  };
}

function getArg(args: string[], flag: string): string | undefined {
  const eq = args.find((a) => a.startsWith(`${flag}=`));
  if (eq) return eq.slice(flag.length + 1);
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return undefined;
}

function main() {
  const args = process.argv.slice(2);
  const crudeId = getArg(args, '--crude');
  const sourceFile = getArg(args, '--source');
  const tableFile = getArg(args, '--table');
  const sourceUrl = getArg(args, '--url');
  const acquiredDate = getArg(args, '--date');
  const apiArg = getArg(args, '--api');
  const sulfurArg = getArg(args, '--sulfur');
  const residueArg = getArg(args, '--residue-cut');
  const basisArg = getArg(args, '--basis');
  const apply = args.includes('--apply');

  if (!crudeId || !sourceFile || !tableFile) {
    console.error(
      'Usage: npm run ingest:crude -- --crude <id> --source <data/sources/raw> --table <data/sources/cuts.csv> [--url <url>] [--date YYYY-MM-DD] [--api N] [--sulfur N] [--basis wt%|vol%] [--apply]'
    );
    process.exit(1);
  }

  const result = ingestCrudeAssay({
    crudeYamlPath: path.resolve(process.cwd(), 'data', 'crudes', `${crudeId}.yaml`),
    sourceFilePath: path.resolve(process.cwd(), sourceFile),
    tableFilePath: path.resolve(process.cwd(), tableFile),
    sourceUrl,
    acquiredDate,
    api: apiArg !== undefined ? Number(apiArg) : undefined,
    sulfurWt: sulfurArg !== undefined ? Number(sulfurArg) : undefined,
    residueCutC: residueArg !== undefined ? Number(residueArg) : undefined,
    basis: basisArg === 'vol%' ? 'vol%' : basisArg === 'wt%' ? 'wt%' : undefined,
    apply,
  });

  console.log(`[ingest-crude] crude=${result.crudeId}, sha256=${result.sha256}`);
  if (result.diffLines.length === 0) {
    console.log('[ingest-crude] No differences detected.');
  } else {
    console.log('[ingest-crude] Diff against existing YAML:');
    for (const line of result.diffLines) {
      console.log(`  ${line}`);
    }
  }
  console.log(
    result.applied
      ? `[ingest-crude] Applied changes to data/crudes/${result.crudeId}.yaml.`
      : '[ingest-crude] Dry-run complete. Re-run with --apply to write changes.'
  );
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main();
}
