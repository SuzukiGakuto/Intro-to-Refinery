import type {
  CrudeCut,
  CrudeItem,
  EvidenceClassification,
  KnobItem,
  LocalizedText,
  ModelClassification,
} from '../../types/data';
import { resolveCrudeEvidenceClassification, type TierLevel } from './classification';

export interface FractionYieldResult {
  gasLpgWt: number;
  naphthaWt: number;
  keroJetWt: number;
  dieselWt: number;
  residueWt: number;
  isAtRangeEdge: boolean;
  edgeWarningSide: 'low' | 'high' | null;
}

export type DistillationModelResult =
  | {
      ok: true;
      yields: FractionYieldResult;
      tier: TierLevel;
      evidenceClassification: EvidenceClassification;
      modelClassification: ModelClassification;
      basis: 'wt%';
      distillationMethod: string;
      assumptions: LocalizedText[];
      warnings: LocalizedText[];
    }
  | {
      ok: false;
      error: string;
      modelClassification: ModelClassification;
      evidenceClassification: EvidenceClassification;
    };

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function validateCrudeCutTable(cuts: CrudeCut[]): string | null {
  if (!Array.isArray(cuts) || cuts.length < 2) {
    return 'Crude assay requires at least 2 distillation cut points.';
  }
  for (let i = 0; i < cuts.length; i++) {
    const c = cuts[i];
    if (!Number.isFinite(c.end_c) || !Number.isFinite(c.cum_wt)) {
      return `Cut point [${i}] contains non-finite values.`;
    }
    if (c.cum_wt < 0 || c.cum_wt > 100) {
      return `Cut point [${i}] cumulative yield (${c.cum_wt}) must be within 0..100.`;
    }
    if (i > 0) {
      if (c.end_c <= cuts[i - 1].end_c) {
        return `Cut temperatures must be strictly ascending (cut[${i}].end_c=${c.end_c} <= ${cuts[i - 1].end_c}).`;
      }
      if (c.cum_wt < cuts[i - 1].cum_wt) {
        return `Cumulative yield must be non-decreasing (cut[${i}].cum_wt=${c.cum_wt} < ${cuts[i - 1].cum_wt}).`;
      }
    }
  }
  return null;
}

/**
 * Piecewise linear interpolation of cumulative distillation yield (wt% vs TBP temperature °C).
 * Clamps out-of-range temperatures to endpoint cut yields.
 */
export function cumulativeYieldAtTemp(cuts: CrudeCut[], tempC: number): number {
  if (!Array.isArray(cuts) || cuts.length === 0) return 0;
  if (!Number.isFinite(tempC)) {
    throw new Error(`Temperature must be finite (received ${tempC}).`);
  }
  if (tempC <= cuts[0].end_c) return cuts[0].cum_wt;
  for (let i = 1; i < cuts.length; i++) {
    if (tempC <= cuts[i].end_c) {
      const a = cuts[i - 1];
      const b = cuts[i];
      const span = b.end_c - a.end_c;
      if (span <= 0) return a.cum_wt;
      const ratio = (tempC - a.end_c) / span;
      return a.cum_wt + ratio * (b.cum_wt - a.cum_wt);
    }
  }
  return cuts[cuts.length - 1].cum_wt;
}

/**
 * Inverse piecewise linear interpolation: finds boiling temperature (°C) for a target cumulative yield (wt%).
 * Returns null if targetCumWt falls outside the measured cut-table range (no blind extrapolation).
 */
export function interpolateBoilingTempFromYield(
  cuts: CrudeCut[],
  targetCumWt: number
): number | null {
  if (validateCrudeCutTable(cuts) !== null) return null;
  if (!Number.isFinite(targetCumWt)) return null;
  const first = cuts[0];
  const last = cuts[cuts.length - 1];
  if (targetCumWt < first.cum_wt || targetCumWt > last.cum_wt) {
    return null;
  }
  if (targetCumWt === first.cum_wt) return first.end_c;
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1];
    const b = cuts[i];
    if (targetCumWt <= b.cum_wt) {
      const spanWt = b.cum_wt - a.cum_wt;
      if (spanWt <= 0) return a.end_c;
      const ratio = (targetCumWt - a.cum_wt) / spanWt;
      return round1(a.end_c + ratio * (b.end_c - a.end_c));
    }
  }
  return null;
}

export function evaluateDistillationModel(
  crude: CrudeItem,
  keroEndPointC: number,
  knob: KnobItem
): DistillationModelResult {
  const evidenceClassification = resolveCrudeEvidenceClassification(crude);
  const modelClassification: ModelClassification =
    crude.provenance?.source_verified && crude.tier === 1
      ? 'simplified_engineering_calculation'
      : 'illustrative_conceptual_model';

  if (!Number.isFinite(keroEndPointC)) {
    return {
      ok: false,
      error: 'Kerosene cut end point must be a finite number in °C.',
      modelClassification,
      evidenceClassification,
    };
  }
  if (crude.provenance?.basis === 'vol%') {
    return {
      ok: false,
      error: `Measurement basis mismatch: crude "${crude.id}" declares vol%, whereas the CDU fraction model operates strictly on mass% (wt%) without assuming density.`,
      modelClassification,
      evidenceClassification,
    };
  }
  const cutError = validateCrudeCutTable(crude.cuts);
  if (cutError) {
    return {
      ok: false,
      error: `Invalid crude cut table for "${crude.id}": ${cutError}`,
      modelClassification,
      evidenceClassification,
    };
  }

  const { min, max } = knob.range;
  const clampedT = Math.max(min, Math.min(max, keroEndPointC));
  const edgeWarningSide =
    keroEndPointC <= min ? 'low' : keroEndPointC >= max ? 'high' : null;

  const cumGas = cumulativeYieldAtTemp(crude.cuts, knob.gas_end_c);
  const cumNaphtha = cumulativeYieldAtTemp(crude.cuts, knob.naphtha_end_c);
  const cumKero = cumulativeYieldAtTemp(crude.cuts, clampedT);
  const cumAtm = cumulativeYieldAtTemp(crude.cuts, knob.atm_end_c);

  const gasLpgWt = round1(cumGas);
  const naphthaWt = round1(Math.max(0, cumNaphtha - cumGas));
  const keroJetWt = round1(Math.max(0, cumKero - cumNaphtha));
  const dieselWt = round1(Math.max(0, cumAtm - cumKero));
  const residueWt = round1(Math.max(0, 100 - cumAtm));

  const assumptions: LocalizedText[] = [
    {
      ja: 'TBP換算カット点に基づく区間線形補間（質量％・wt%基準）であり、製品のASTM D86蒸留性状（95％留出温度等）とは一致しません。',
      en: 'Piecewise linear interpolation across TBP-basis cut points (mass% / wt%); not equivalent to ASTM D86 product distillation.',
    },
    {
      ja: `常圧残油は >${crude.provenance?.residue_cut_c ?? knob.atm_end_c}°C 基準（100 - 累積wt%）です。気液平衡・段効率・リフラックス比は計算していません。`,
      en: `Atmospheric residue defined as >${crude.provenance?.residue_cut_c ?? knob.atm_end_c}°C (100 - cumulative wt%). Does not simulate VLE trays or flash thermodynamics.`,
    },
  ];

  const warnings: LocalizedText[] = [];
  if (!crude.provenance?.source_verified) {
    warnings.push({
      ja: '原典アッセイ未照合のTier 2概念ベンチマーク値を使用しています。',
      en: 'Uses Tier 2 conceptual benchmark cuts pending primary assay verification.',
    });
  }
  if (edgeWarningSide !== null) {
    warnings.push({
      ja: 'モデル表示範囲の端に到達しています（範囲外入力は端点値を使用）。',
      en: 'Model boundary reached (out-of-range inputs are clamped to endpoint).',
    });
  }

  return {
    ok: true,
    yields: {
      gasLpgWt,
      naphthaWt,
      keroJetWt,
      dieselWt,
      residueWt,
      isAtRangeEdge: edgeWarningSide !== null,
      edgeWarningSide,
    },
    tier: crude.tier,
    evidenceClassification,
    modelClassification,
    basis: 'wt%',
    distillationMethod: crude.provenance?.distillation_method ?? 'Conceptual TBP',
    assumptions,
    warnings,
  };
}
