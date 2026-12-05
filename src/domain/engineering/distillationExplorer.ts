import type {
  CrudeCut,
  CrudeItem,
  EvidenceClassification,
  KnobItem,
  LocalizedText,
  ModelClassification,
} from '../../types/data';
import { resolveCrudeEvidenceClassification, type TierLevel } from './classification';
import {
  cumulativeYieldAtTemp,
  roundYield1,
  validateCrudeCutTable,
} from './distillation';

export interface CutBoundarySet {
  gasEndC: number;
  naphthaEndC: number;
  keroEndC: number;
  dieselEndC: number;
}

export type CutBoundaryField = 'naphthaEndC' | 'keroEndC' | 'dieselEndC' | 'general';

export interface CutBoundaryValidation {
  valid: boolean;
  errors: Array<{ field: CutBoundaryField; message: LocalizedText }>;
  supportedRangeC: { min: number; max: number };
}

export interface InteractiveFractionAllocation {
  id: 'gas-lpg' | 'naphtha' | 'kero-jet' | 'diesel' | 'residue';
  label: LocalizedText;
  downstreamUnitId: string;
  lowerTempC: number | null;
  upperTempC: number | null;
  cumStartWt: number;
  cumEndWt: number;
  yieldWt: number;
  deltaFromDefaultWt: number;
  unit: 'wt%' | 'vol%';
  calculationClassification: ModelClassification;
  evidenceClassification: EvidenceClassification;
  limitations: LocalizedText;
}

export interface CurveSamplePoint {
  tempC: number;
  cumYield: number;
  isMeasuredKnot: boolean;
}

export type InteractiveDistillationResult =
  | {
      ok: true;
      crudeId: string;
      basis: 'wt%';
      distillationMethod: string;
      evidenceClassification: EvidenceClassification;
      modelClassification: ModelClassification;
      tier: TierLevel;
      boundaries: CutBoundarySet;
      defaultBoundaries: CutBoundarySet;
      supportedRangeC: { min: number; max: number };
      curvePoints: CurveSamplePoint[];
      fractions: InteractiveFractionAllocation[];
      totalWt: number;
      boundaryMarkers: Array<{
        id: 'gas' | 'naphtha' | 'kero' | 'diesel';
        label: LocalizedText;
        tempC: number;
        cumYield: number;
      }>;
      tradeoffSummary: LocalizedText;
      assumptions: LocalizedText[];
      warnings: LocalizedText[];
    }
  | {
      ok: false;
      crudeId: string;
      error: LocalizedText;
      evidenceClassification: EvidenceClassification;
      modelClassification: ModelClassification;
    };

export function getDefaultCutBoundaries(knob: KnobItem): CutBoundarySet {
  return {
    gasEndC: knob.gas_end_c,
    naphthaEndC: knob.naphtha_end_c,
    keroEndC: knob.range.default,
    dieselEndC: knob.atm_end_c,
  };
}

export function evaluateCurvePointAtTemp(
  cuts: CrudeCut[],
  tempC: number
): { tempC: number; cumYield: number; inRange: boolean; clampedTo: 'low' | 'high' | null } {
  if (validateCrudeCutTable(cuts) !== null) {
    throw new Error('Cannot evaluate cumulative curve on an invalid cut table.');
  }
  if (!Number.isFinite(tempC)) {
    throw new Error(`Temperature must be finite (received ${tempC}).`);
  }
  const minT = cuts[0].end_c;
  const maxT = cuts[cuts.length - 1].end_c;
  if (tempC < minT) {
    return { tempC: minT, cumYield: cuts[0].cum_wt, inRange: false, clampedTo: 'low' };
  }
  if (tempC > maxT) {
    return { tempC: maxT, cumYield: cuts[cuts.length - 1].cum_wt, inRange: false, clampedTo: 'high' };
  }
  return { tempC, cumYield: cumulativeYieldAtTemp(cuts, tempC), inRange: true, clampedTo: null };
}

export function validateCutBoundaries(
  boundaries: CutBoundarySet,
  cuts: CrudeCut[],
  knob: KnobItem
): CutBoundaryValidation {
  const minSupported = cuts.length >= 2 ? cuts[0].end_c : knob.gas_end_c;
  const maxSupported = cuts.length >= 2 ? cuts[cuts.length - 1].end_c : knob.atm_end_c;
  const errors: CutBoundaryValidation['errors'] = [];

  if (
    !Number.isFinite(boundaries.naphthaEndC) ||
    !Number.isFinite(boundaries.keroEndC) ||
    !Number.isFinite(boundaries.dieselEndC)
  ) {
    errors.push({
      field: 'general',
      message: {
        ja: 'カット温度には有効な数値を入力してください。',
        en: 'Enter finite numeric temperatures for all cut boundaries.',
      },
    });
    return { valid: false, errors, supportedRangeC: { min: minSupported, max: maxSupported } };
  }

  if (boundaries.naphthaEndC < 100 || boundaries.naphthaEndC > 220) {
    errors.push({
      field: 'naphthaEndC',
      message: {
        ja: 'ナフサ/灯油カットは 100〜220°C の範囲で指定してください。',
        en: 'Naphtha/Kerosene cut must stay between 100°C and 220°C.',
      },
    });
  }
  if (boundaries.keroEndC < knob.range.min || boundaries.keroEndC > knob.range.max) {
    errors.push({
      field: 'keroEndC',
      message: {
        ja: `灯油/軽油カットは ${knob.range.min}〜${knob.range.max}°C の範囲で指定してください。`,
        en: `Kerosene/Diesel cut must stay between ${knob.range.min}°C and ${knob.range.max}°C.`,
      },
    });
  }
  if (boundaries.dieselEndC < 290 || boundaries.dieselEndC > maxSupported) {
    errors.push({
      field: 'dieselEndC',
      message: {
        ja: `軽油/残油カットはデータ範囲内の 290〜${maxSupported}°C で指定してください（データ外挿は不可）。`,
        en: `Diesel/Residue cut must stay within 290–${maxSupported}°C (no extrapolation beyond curve range).`,
      },
    });
  }

  if (boundaries.naphthaEndC <= boundaries.gasEndC + 5) {
    errors.push({
      field: 'naphthaEndC',
      message: {
        ja: `ナフサ/灯油カットはガス上限（${boundaries.gasEndC}°C）より高く設定してください。`,
        en: `Naphtha/Kero cut must exceed the gas end (${boundaries.gasEndC}°C).`,
      },
    });
  }
  if (boundaries.naphthaEndC >= boundaries.keroEndC - 5) {
    errors.push({
      field: 'naphthaEndC',
      message: {
        ja: `ナフサ/灯油カットは灯油/軽油カット（${boundaries.keroEndC}°C）より少なくとも5°C低くしてください。`,
        en: `Naphtha/Kero cut must remain at least 5°C below Kero/Diesel (${boundaries.keroEndC}°C).`,
      },
    });
  }
  if (boundaries.keroEndC >= boundaries.dieselEndC - 5) {
    errors.push({
      field: 'keroEndC',
      message: {
        ja: `灯油/軽油カットは軽油/残油カット（${boundaries.dieselEndC}°C）より少なくとも5°C低くしてください。`,
        en: `Kero/Diesel cut must remain at least 5°C below Diesel/Residue (${boundaries.dieselEndC}°C).`,
      },
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    supportedRangeC: { min: minSupported, max: maxSupported },
  };
}

function buildTradeoffMessage(
  fractions: InteractiveFractionAllocation[],
  boundaries: CutBoundarySet,
  defaults: CutBoundarySet
): LocalizedText {
  const shifted = fractions.filter((f) => Math.abs(f.deltaFromDefaultWt) >= 0.1);
  if (shifted.length === 0) {
    return {
      ja: `標準設定（${defaults.naphthaEndC} / ${defaults.keroEndC} / ${defaults.dieselEndC}°C）を表示中です。各カット境界を動かすと隣接留分間の配分変化を確認できます。`,
      en: `Showing standard cuts (${defaults.naphthaEndC} / ${defaults.keroEndC} / ${defaults.dieselEndC}°C). Move any boundary to inspect allocation shifts between adjacent fractions.`,
    };
  }
  const jaParts = shifted.map(
    (f) => `${f.label.ja} ${f.deltaFromDefaultWt > 0 ? '+' : ''}${f.deltaFromDefaultWt.toFixed(1)} wt%`
  );
  const enParts = shifted.map(
    (f) => `${f.label.en ?? f.label.ja} ${f.deltaFromDefaultWt > 0 ? '+' : ''}${f.deltaFromDefaultWt.toFixed(1)} wt%`
  );
  return {
    ja: `標準カット比の変化（${boundaries.naphthaEndC}/${boundaries.keroEndC}/${boundaries.dieselEndC}°C）: ${jaParts.join(' · ')}。蒸留カット移動は沸点範囲の再配分であり、製品規格合否や塔の段効率を単独で決めるものではありません。`,
    en: `Shift vs standard cuts (${boundaries.naphthaEndC}/${boundaries.keroEndC}/${boundaries.dieselEndC}°C): ${enParts.join(' · ')}. Adjusting cuts reallocates boiling ranges only and does not determine column efficiency or finished specs.`,
  };
}

export function evaluateInteractiveDistillation(
  crude: CrudeItem,
  boundaries: CutBoundarySet,
  knob: KnobItem
): InteractiveDistillationResult {
  const evidenceClassification = resolveCrudeEvidenceClassification(crude);
  const modelClassification: ModelClassification =
    crude.provenance?.source_verified && crude.tier === 1
      ? 'simplified_engineering_calculation'
      : 'illustrative_conceptual_model';

  if (crude.provenance?.basis === 'vol%') {
    return {
      ok: false,
      crudeId: crude.id,
      error: {
        ja: `計測基準の不一致: ${crude.name} は vol% 基準であり、wt% 基準のCDUモデルと混在計算できません。`,
        en: `Basis mismatch: ${crude.name} reports vol% and cannot be evaluated on the mass% (wt%) model without measured density.`,
      },
      evidenceClassification,
      modelClassification,
    };
  }

  const cutErr = validateCrudeCutTable(crude.cuts);
  if (cutErr) {
    return {
      ok: false,
      crudeId: crude.id,
      error: {
        ja: `${crude.name} の蒸留データが不完全なため曲線を計算できません（${cutErr}）。`,
        en: `Insufficient or invalid distillation cut table for ${crude.name} (${cutErr}).`,
      },
      evidenceClassification,
      modelClassification,
    };
  }

  const validation = validateCutBoundaries(boundaries, crude.cuts, knob);
  if (!validation.valid) {
    return {
      ok: false,
      crudeId: crude.id,
      error: validation.errors[0].message,
      evidenceClassification,
      modelClassification,
    };
  }

  const defaults = getDefaultCutBoundaries(knob);
  const computeAllocations = (b: CutBoundarySet) => ({
    cGas: cumulativeYieldAtTemp(crude.cuts, b.gasEndC),
    cNaph: cumulativeYieldAtTemp(crude.cuts, b.naphthaEndC),
    cKero: cumulativeYieldAtTemp(crude.cuts, b.keroEndC),
    cDiesel: cumulativeYieldAtTemp(crude.cuts, b.dieselEndC),
  });

  const cur = computeAllocations(boundaries);
  const base = computeAllocations(defaults);
  const limNote: LocalizedText = {
    ja: '限定カット点の線形補間（沸点帯配分のみ）。気液平衡・製品規格は未反映。',
    en: 'Piecewise-linear boiling-range allocation only; does not simulate VLE or finished specs.',
  };

  const rows: Array<{
    id: InteractiveFractionAllocation['id'];
    label: LocalizedText;
    unitId: string;
    lo: number | null;
    hi: number | null;
    c0: number;
    c1: number;
    b0: number;
    b1: number;
  }> = [
    { id: 'gas-lpg', label: { ja: 'ガス・LPG', en: 'Gas / LPG' }, unitId: 'gas-plant', lo: null, hi: boundaries.gasEndC, c0: 0, c1: cur.cGas, b0: 0, b1: base.cGas },
    { id: 'naphtha', label: { ja: 'ナフサ', en: 'Naphtha' }, unitId: 'naphtha-hdt', lo: boundaries.gasEndC, hi: boundaries.naphthaEndC, c0: cur.cGas, c1: cur.cNaph, b0: base.cGas, b1: base.cNaph },
    { id: 'kero-jet', label: { ja: '灯油・ジェット', en: 'Kero / Jet' }, unitId: 'kero-hdt', lo: boundaries.naphthaEndC, hi: boundaries.keroEndC, c0: cur.cNaph, c1: cur.cKero, b0: base.cNaph, b1: base.cKero },
    { id: 'diesel', label: { ja: '軽油', en: 'Diesel' }, unitId: 'diesel-hdt', lo: boundaries.keroEndC, hi: boundaries.dieselEndC, c0: cur.cKero, c1: cur.cDiesel, b0: base.cKero, b1: base.cDiesel },
    { id: 'residue', label: { ja: '常圧残油', en: 'Atm. Residue' }, unitId: 'vdu', lo: boundaries.dieselEndC, hi: null, c0: cur.cDiesel, c1: 100, b0: base.cDiesel, b1: 100 },
  ];

  const fractions: InteractiveFractionAllocation[] = rows.map((r) => {
    const yieldWt = roundYield1(Math.max(0, r.c1 - r.c0));
    const baseWt = roundYield1(Math.max(0, r.b1 - r.b0));
    return {
      id: r.id,
      label: r.label,
      downstreamUnitId: r.unitId,
      lowerTempC: r.lo,
      upperTempC: r.hi,
      cumStartWt: roundYield1(r.c0),
      cumEndWt: roundYield1(r.c1),
      yieldWt,
      deltaFromDefaultWt: roundYield1(yieldWt - baseWt),
      unit: 'wt%',
      calculationClassification: modelClassification,
      evidenceClassification,
      limitations: limNote,
    };
  });

  return {
    ok: true,
    crudeId: crude.id,
    basis: 'wt%',
    distillationMethod: crude.provenance?.distillation_method ?? 'Conceptual TBP',
    evidenceClassification,
    modelClassification,
    tier: crude.tier,
    boundaries,
    defaultBoundaries: defaults,
    supportedRangeC: validation.supportedRangeC,
    curvePoints: crude.cuts.map((c) => ({
      tempC: c.end_c,
      cumYield: roundYield1(c.cum_wt),
      isMeasuredKnot: true,
    })),
    fractions,
    totalWt: roundYield1(fractions.reduce((sum, f) => sum + f.yieldWt, 0)),
    boundaryMarkers: [
      { id: 'gas', label: { ja: 'ガス上限', en: 'Gas' }, tempC: boundaries.gasEndC, cumYield: roundYield1(cur.cGas) },
      { id: 'naphtha', label: { ja: 'ナフサ/灯油', en: 'Naphtha/Kero' }, tempC: boundaries.naphthaEndC, cumYield: roundYield1(cur.cNaph) },
      { id: 'kero', label: { ja: '灯油/軽油', en: 'Kero/Diesel' }, tempC: boundaries.keroEndC, cumYield: roundYield1(cur.cKero) },
      { id: 'diesel', label: { ja: '軽油/残油', en: 'Diesel/Resid' }, tempC: boundaries.dieselEndC, cumYield: roundYield1(cur.cDiesel) },
    ],
    tradeoffSummary: buildTradeoffMessage(fractions, boundaries, defaults),
    assumptions: [
      {
        ja: '公開代表値に基づく概念TBP（真沸点）換算カット点の区間線形補間です（質量％・wt%基準）。製品のASTM D86蒸留曲線ではありません。',
        en: 'Piecewise-linear interpolation over conceptual TBP-basis cut points (mass% / wt%); not an ASTM D86 distillation curve.',
      },
    ],
    warnings: crude.provenance?.source_verified
      ? []
      : [
          {
            ja: 'Tier 2概念ベンチマーク値（原典PDF/Excel照合前）による表示です。',
            en: 'Tier 2 unverified conceptual benchmark values pending primary assay file verification.',
          },
        ],
  };
}
