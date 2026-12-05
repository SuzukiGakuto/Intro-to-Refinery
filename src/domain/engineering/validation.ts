import type {
  CrudeItem,
  EconomicsConfig,
  EvidenceClassification,
  KnobItem,
  LocalizedText,
  ReferenceItem,
  RuleItem,
  SpecItem,
} from '../../types/data';
import { isSafeExternalUrl } from '../../utils/router';
import { isCanonicalUnit } from './units';

export const VALID_EVIDENCE_CLASSIFICATIONS = new Set<EvidenceClassification>([
  'source_backed',
  'literature_relationship',
  'educational_estimate',
  'qualitative_trend',
  'unverified',
]);

export function formatValidationError(
  file: string,
  entryId: string,
  field: string,
  nature: string,
  expected: string
): string {
  return `[${file}] (entry: ${entryId}) field "${field}": ${nature}. Expected: ${expected}`;
}

export function isValidIsoDate(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = Date.parse(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed);
}

export function validateLocalizedTranslations(
  obj: unknown,
  fileLabel: string,
  entryId: string,
  trail: string,
  errors: string[]
): void {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((entry, idx) =>
      validateLocalizedTranslations(entry, fileLabel, entryId, `${trail}[${idx}]`, errors)
    );
    return;
  }
  const rec = obj as Record<string, unknown>;
  if ('ja' in rec) {
    const jaVal = rec.ja;
    const enVal = rec.en;
    if (typeof jaVal !== 'string' || jaVal.trim() === '') {
      errors.push(
        formatValidationError(fileLabel, entryId, `${trail}.ja`, 'missing Japanese text', 'non-empty Japanese string')
      );
    }
    if (typeof enVal !== 'string' || enVal.trim() === '') {
      errors.push(
        formatValidationError(fileLabel, entryId, `${trail}.en`, 'missing English translation', 'non-empty English string matching ja')
      );
    }
    return;
  }
  for (const [k, v] of Object.entries(rec)) {
    validateLocalizedTranslations(v, fileLabel, entryId, trail ? `${trail}.${k}` : k, errors);
  }
}

export function validateSpecIntegrity(
  spec: SpecItem,
  referenceIds: Set<string>,
  productIds: Set<string>,
  errors: string[]
): void {
  const file = 'specs.yaml';
  if (!productIds.has(spec.product)) {
    errors.push(formatValidationError(file, spec.id, 'product', `unknown product "${spec.product}"`, 'an id defined in products.yaml'));
  }
  if (!spec.source || !referenceIds.has(spec.source)) {
    errors.push(formatValidationError(file, spec.id, 'source', `missing or unknown reference "${spec.source}"`, 'a valid reference id from references.yaml'));
  }
  if (!isValidIsoDate(spec.checked)) {
    errors.push(formatValidationError(file, spec.id, 'checked', `invalid verification date "${spec.checked}"`, 'YYYY-MM-DD date string'));
  }
  if (spec.evidence_classification && !VALID_EVIDENCE_CLASSIFICATIONS.has(spec.evidence_classification)) {
    errors.push(formatValidationError(file, spec.id, 'evidence_classification', `invalid classification "${spec.evidence_classification}"`, 'one of source_backed | literature_relationship | educational_estimate | qualitative_trend | unverified'));
  }

  const unit = spec.limit?.unit;
  if (!unit || unit.trim() === '' || !isCanonicalUnit(unit)) {
    errors.push(formatValidationError(file, spec.id, 'limit.unit', `non-canonical or missing unit "${unit}"`, 'a canonical engineering unit (e.g., °C, mass%, pS/m, RON, 0.1 mm, VI)'));
  }

  if (spec.limit.type === 'grade_dependent') {
    if (typeof spec.limit.value === 'number') {
      errors.push(formatValidationError(file, spec.id, 'limit.value', 'grade_dependent spec carries a single scalar number', 'string "TODO" or "grade_dependent" instead of an unrepresentative single number'));
    }
    if (!spec.reference_standard || typeof spec.reference_standard.name !== 'string' || spec.reference_standard.name.trim() === '') {
      errors.push(formatValidationError(file, spec.id, 'reference_standard.name', 'missing standard name for grade_dependent spec', 'standard identifier or "TODO"'));
    } else if (
      spec.reference_standard.url &&
      spec.reference_standard.url !== 'TODO' &&
      !isSafeExternalUrl(spec.reference_standard.url)
    ) {
      errors.push(formatValidationError(file, spec.id, 'reference_standard.url', `unsafe or invalid URL "${spec.reference_standard.url}"`, 'https:// URL or "TODO"'));
    }
  } else if (spec.limit.type === 'range') {
    const raw = String(spec.limit.value);
    const match = raw.match(/^\s*(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (!match) {
      errors.push(formatValidationError(file, spec.id, 'limit.value', `invalid range format "${raw}"`, '"min-max" numeric bounds (e.g., "50-600")'));
    } else if (Number(match[1]) >= Number(match[2])) {
      errors.push(formatValidationError(file, spec.id, 'limit.value', `lower bound >= upper bound in "${raw}"`, 'strictly ascending range min < max'));
    }
  } else {
    if (typeof spec.limit.value !== 'number' || !Number.isFinite(spec.limit.value)) {
      errors.push(formatValidationError(file, spec.id, 'limit.value', `numeric spec (${spec.limit.type}) has non-numeric value "${String(spec.limit.value)}"`, 'a finite number'));
    } else if (spec.property === 'total_sulfur' && (spec.limit.value < 0 || spec.limit.value > 100)) {
      errors.push(formatValidationError(file, spec.id, 'limit.value', `sulfur limit ${spec.limit.value} out of 0..100% bounds`, '0 <= sulfur <= 100 mass%'));
    } else if ((spec.property === 'flash_point' || spec.property === 'freeze_point') && (spec.limit.value < -150 || spec.limit.value > 400)) {
      errors.push(formatValidationError(file, spec.id, 'limit.value', `temperature limit ${spec.limit.value} out of physical petroleum range (-150..400 °C)`, 'value in °C within [-150, 400]'));
    } else if (spec.property === 'octane_ron' && (spec.limit.value < 40 || spec.limit.value > 120)) {
      errors.push(formatValidationError(file, spec.id, 'limit.value', `RON ${spec.limit.value} out of realistic gasoline range (40..120)`, '40 <= RON <= 120'));
    }
  }

  const hasTodo =
    spec.limit.value === 'TODO' ||
    spec.reference_standard?.name === 'TODO' ||
    spec.reference_standard?.url === 'TODO';
  if (hasTodo && spec.evidence_classification === 'source_backed') {
    errors.push(formatValidationError(file, spec.id, 'evidence_classification', 'cannot mark a spec containing TODO as "source_backed"', 'use "unverified" or resolve the standard reference'));
  }

  validateLocalizedTranslations(spec.label, file, spec.id, 'label', errors);
  validateLocalizedTranslations(spec.educational_note, file, spec.id, 'educational_note', errors);
}

export function validateCrudeIntegrity(
  crude: CrudeItem,
  referenceIds: Set<string>,
  errors: string[]
): void {
  const file = `crudes/${crude.id}.yaml`;
  if (!crude.source || !referenceIds.has(crude.source)) {
    errors.push(formatValidationError(file, crude.id, 'source', `missing or unknown reference "${crude.source}"`, 'a valid reference id in references.yaml'));
  }
  if (!isValidIsoDate(crude.checked)) {
    errors.push(formatValidationError(file, crude.id, 'checked', `invalid checked date "${crude.checked}"`, 'YYYY-MM-DD date'));
  }
  if (crude.evidence_classification && !VALID_EVIDENCE_CLASSIFICATIONS.has(crude.evidence_classification)) {
    errors.push(formatValidationError(file, crude.id, 'evidence_classification', `invalid classification "${crude.evidence_classification}"`, 'valid EvidenceClassification value'));
  }

  if (crude.api !== null && (!Number.isFinite(crude.api) || crude.api < -5 || crude.api > 85)) {
    errors.push(formatValidationError(file, crude.id, 'api', `API gravity ${crude.api} outside credible crude range (-5..85)`, 'finite number in [-5, 85] or null if unknown'));
  }
  if (crude.sulfur_wt !== null && (!Number.isFinite(crude.sulfur_wt) || crude.sulfur_wt < 0 || crude.sulfur_wt > 10)) {
    errors.push(formatValidationError(file, crude.id, 'sulfur_wt', `crude sulfur ${crude.sulfur_wt} outside range (0..10 mass%)`, 'finite number in [0, 10] or null if unknown'));
  }
  if (crude.density_kg_m3 && crude.density_kg_m3.value !== null) {
    if (!Number.isFinite(crude.density_kg_m3.value) || crude.density_kg_m3.value < 500 || crude.density_kg_m3.value > 1200) {
      errors.push(formatValidationError(file, crude.id, 'density_kg_m3.value', `density ${crude.density_kg_m3.value} outside range (500..1200 kg/m³)`, 'finite density at explicit temperature_c'));
    }
  }
  if (crude.tan_mg_koh_g && crude.tan_mg_koh_g.value !== null) {
    if (!Number.isFinite(crude.tan_mg_koh_g.value) || crude.tan_mg_koh_g.value < 0 || crude.tan_mg_koh_g.value > 15) {
      errors.push(formatValidationError(file, crude.id, 'tan_mg_koh_g.value', `TAN ${crude.tan_mg_koh_g.value} outside range (0..15 mg KOH/g)`, 'finite number >= 0'));
    }
  }

  if (!crude.provenance || typeof crude.provenance.source_verified !== 'boolean') {
    errors.push(formatValidationError(file, crude.id, 'provenance.source_verified', 'missing boolean source_verified flag', 'true or false'));
  } else {
    if (crude.provenance.basis !== 'wt%' && crude.provenance.basis !== 'vol%') {
      errors.push(formatValidationError(file, crude.id, 'provenance.basis', `invalid yield basis "${crude.provenance.basis}"`, '"wt%" or "vol%"'));
    }
    if (crude.provenance.basis === 'vol%' && crude.cuts.some((c) => typeof c.cum_wt === 'number')) {
      errors.push(formatValidationError(file, crude.id, 'provenance.basis', 'basis "vol%" conflicts with mass-basis "cum_wt" cut table', '"wt%" basis when cuts report cum_wt'));
    }
    if (!Number.isFinite(crude.provenance.residue_cut_c) || crude.provenance.residue_cut_c < 250 || crude.provenance.residue_cut_c > 550) {
      errors.push(formatValidationError(file, crude.id, 'provenance.residue_cut_c', `residue cut ${crude.provenance.residue_cut_c} outside atmospheric residue range (250..550 °C)`, 'finite number in [250, 550]'));
    }
    if (!crude.provenance.cut_definition || crude.provenance.cut_definition.trim() === '') {
      errors.push(formatValidationError(file, crude.id, 'provenance.cut_definition', 'missing cut_definition', 'non-empty description (e.g. "Atmospheric residue >370°C")'));
    }
    if (crude.provenance.source_url !== 'TODO' && !isSafeExternalUrl(crude.provenance.source_url)) {
      errors.push(formatValidationError(file, crude.id, 'provenance.source_url', `invalid URL "${crude.provenance.source_url}"`, 'https:// URL or "TODO"'));
    }
    if (crude.provenance.acquired_date !== 'TODO' && !isValidIsoDate(crude.provenance.acquired_date)) {
      errors.push(formatValidationError(file, crude.id, 'provenance.acquired_date', `invalid date "${crude.provenance.acquired_date}"`, 'YYYY-MM-DD or "TODO"'));
    }

    const hasTodoInProv =
      crude.provenance.file_name === 'TODO' ||
      crude.provenance.sha256 === 'TODO' ||
      crude.provenance.acquired_date === 'TODO' ||
      crude.provenance.source_url === 'TODO';

    if (crude.tier === 1 && (!crude.provenance.source_verified || hasTodoInProv)) {
      errors.push(formatValidationError(file, crude.id, 'tier', 'tier 1 crude requires provenance.source_verified=true with no unresolved TODOs', 'source_verified: true and verified provenance fields (file_name, sha256, acquired_date, source_url)'));
    }
    if (!crude.provenance.source_verified && crude.evidence_classification === 'source_backed') {
      errors.push(formatValidationError(file, crude.id, 'evidence_classification', 'unverified crude (source_verified=false) cannot be labeled "source_backed"', '"unverified" or "educational_estimate"'));
    }
  }

  for (let i = 0; i < crude.cuts.length; i++) {
    const cut = crude.cuts[i];
    if (!Number.isFinite(cut.end_c) || cut.end_c < -100 || cut.end_c > 850) {
      errors.push(formatValidationError(file, crude.id, `cuts[${i}].end_c`, `boiling temperature ${cut.end_c} out of range (-100..850 °C)`, 'finite temperature in [-100, 850]'));
    }
    if (!Number.isFinite(cut.cum_wt) || cut.cum_wt < 0 || cut.cum_wt > 100) {
      errors.push(formatValidationError(file, crude.id, `cuts[${i}].cum_wt`, `cumulative yield ${cut.cum_wt} out of 0..100 wt%`, '0 <= cum_wt <= 100'));
    }
    if (i > 0) {
      if (cut.end_c <= crude.cuts[i - 1].end_c) {
        errors.push(formatValidationError(file, crude.id, `cuts[${i}].end_c`, `non-ascending cut temperature (${cut.end_c} <= ${crude.cuts[i - 1].end_c})`, 'strictly ascending end_c'));
      }
      if (cut.cum_wt < crude.cuts[i - 1].cum_wt) {
        errors.push(formatValidationError(file, crude.id, `cuts[${i}].cum_wt`, `decreasing cumulative yield (${cut.cum_wt} < ${crude.cuts[i - 1].cum_wt})`, 'monotonically non-decreasing cum_wt'));
      }
    }
  }

  validateLocalizedTranslations(crude.category, file, crude.id, 'category', errors);
  validateLocalizedTranslations(crude.notes, file, crude.id, 'notes', errors);
  validateLocalizedTranslations(crude.origin, file, crude.id, 'origin', errors);
}

export function validateKnobAndRuleIntegrity(
  knobs: KnobItem[],
  rules: RuleItem[],
  economics: EconomicsConfig,
  nodeIds: Set<string>,
  knobIds: Set<string>,
  referenceIds: Set<string>,
  errors: string[]
): void {
  for (const knob of knobs) {
    const file = 'knobs.yaml';
    if (!nodeIds.has(knob.node)) {
      errors.push(formatValidationError(file, knob.id, 'node', `unknown node "${knob.node}"`, 'a valid node id from nodes.yaml'));
    }
    if (!referenceIds.has(knob.source)) {
      errors.push(formatValidationError(file, knob.id, 'source', `unknown reference "${knob.source}"`, 'a valid reference id from references.yaml'));
    }
    if (!isValidIsoDate(knob.checked)) {
      errors.push(formatValidationError(file, knob.id, 'checked', `invalid date "${knob.checked}"`, 'YYYY-MM-DD'));
    }
    if (!isCanonicalUnit(knob.range.unit)) {
      errors.push(formatValidationError(file, knob.id, 'range.unit', `non-canonical unit "${knob.range.unit}"`, 'canonical unit such as "°C"'));
    }
    const { min, max, default: def, step } = knob.range;
    if (!(min < max && def >= min && def <= max && step > 0)) {
      errors.push(formatValidationError(file, knob.id, 'range', `invalid range bounds min=${min}, default=${def}, max=${max}, step=${step}`, 'min <= default <= max with min < max and step > 0'));
    }
    if (!(knob.gas_end_c < knob.naphtha_end_c && knob.naphtha_end_c < min && max < knob.atm_end_c)) {
      errors.push(formatValidationError(file, knob.id, 'gas_end_c/naphtha_end_c/atm_end_c', 'boiling cut boundaries overlap or invert', 'gas_end_c < naphtha_end_c < range.min <= range.max < atm_end_c'));
    }
    if (knob.rationale_type === 'ui_display_range') {
      const rText = typeof knob.range_rationale === 'string' ? knob.range_rationale : knob.range_rationale?.ja;
      if (!rText || rText.trim() === '' || rText === 'TODO') {
        errors.push(formatValidationError(file, knob.id, 'range_rationale', 'missing explanation for ui_display_range', 'non-TODO explanatory text'));
      }
    }
  }

  for (const rule of rules) {
    const file = 'rules.yaml';
    if (rule.when.knob !== 'crude_sulfur' && !knobIds.has(rule.when.knob)) {
      errors.push(formatValidationError(file, rule.id, 'when.knob', `unknown knob "${rule.when.knob}"`, 'a knob id in knobs.yaml or "crude_sulfur"'));
    }
    if (rule.rule_basis !== 'educational_rule' && rule.rule_basis !== 'actual_spec') {
      errors.push(formatValidationError(file, rule.id, 'rule_basis', `invalid rule_basis "${rule.rule_basis}"`, '"educational_rule" or "actual_spec"'));
    }
    if (rule.rule_basis === 'actual_spec' && rule.tier === 3) {
      errors.push(formatValidationError(file, rule.id, 'tier', 'actual_spec rule cannot use Tier 3 (illustrative model)', 'Tier 1 or Tier 2 with authoritative source'));
    }
    if (!referenceIds.has(rule.source)) {
      errors.push(formatValidationError(file, rule.id, 'source', `unknown reference "${rule.source}"`, 'a valid reference id in references.yaml'));
    }
    if (!isValidIsoDate(rule.checked)) {
      errors.push(formatValidationError(file, rule.id, 'checked', `invalid date "${rule.checked}"`, 'YYYY-MM-DD'));
    }
    if (rule.thresholds?.warn_above_c !== undefined && rule.thresholds?.fail_above_c !== undefined) {
      if (rule.thresholds.warn_above_c >= rule.thresholds.fail_above_c) {
        errors.push(formatValidationError(file, rule.id, 'thresholds', `warn_above_c (${rule.thresholds.warn_above_c}) >= fail_above_c (${rule.thresholds.fail_above_c})`, 'warn_above_c < fail_above_c'));
      }
    }
    if (rule.thresholds?.fail_below_c !== undefined && rule.thresholds?.warn_below_c !== undefined) {
      if (rule.thresholds.fail_below_c >= rule.thresholds.warn_below_c) {
        errors.push(formatValidationError(file, rule.id, 'thresholds', `fail_below_c (${rule.thresholds.fail_below_c}) >= warn_below_c (${rule.thresholds.warn_below_c})`, 'fail_below_c < warn_below_c'));
      }
    }
    if (rule.sulfur_bands_wt) {
      const { low_max, medium_max } = rule.sulfur_bands_wt;
      if (low_max < 0 || low_max >= medium_max) {
        errors.push(formatValidationError(file, rule.id, 'sulfur_bands_wt', `invalid sulfur bands low_max=${low_max}, medium_max=${medium_max}`, '0 <= low_max < medium_max'));
      }
    }
  }

  if (economics) {
    const file = 'economics.yaml';
    if (!referenceIds.has(economics.source)) {
      errors.push(formatValidationError(file, economics.id, 'source', `unknown reference "${economics.source}"`, 'a valid reference id in references.yaml'));
    }
    if (!isValidIsoDate(economics.checked)) {
      errors.push(formatValidationError(file, economics.id, 'checked', `invalid date "${economics.checked}"`, 'YYYY-MM-DD'));
    }
    if (economics.thresholds.diesel_bias_below >= economics.thresholds.jet_bias_above) {
      errors.push(formatValidationError(file, economics.id, 'thresholds', 'diesel_bias_below >= jet_bias_above', 'diesel_bias_below < jet_bias_above'));
    }
  }
}

export function validateReferenceIntegrity(ref: ReferenceItem, errors: string[]): void {
  const file = 'references.yaml';
  if (!ref.url || typeof ref.url !== 'string') {
    errors.push(formatValidationError(file, ref.id, 'url', 'missing url', 'http/https URL or "TODO"'));
  } else if (ref.url !== 'TODO' && !isSafeExternalUrl(ref.url)) {
    errors.push(formatValidationError(file, ref.id, 'url', `invalid or unsafe URL "${ref.url}"`, 'http/https URL or "TODO"'));
  }
  if (!isValidIsoDate(ref.checked)) {
    errors.push(formatValidationError(file, ref.id, 'checked', `invalid checked date "${ref.checked}"`, 'YYYY-MM-DD'));
  }
}

export function hasBothLanguages(text: LocalizedText | undefined): boolean {
  return Boolean(text?.ja?.trim() && text?.en?.trim());
}
