import type { CrudeItem, LocalizedText, RuleItem } from '../../types/data';
import { resolveCrudeEvidenceClassification } from './classification';
import { cumulativeYieldAtTemp } from './distillation';
import { evaluateHydrotreatingDutyModel } from './properties';

export type AssayPropertyKey = 'api' | 'sulfur' | 'density' | 'viscosity' | 'tan';

export type CrudeGravityBand = 'light' | 'medium' | 'heavy' | 'unknown';
export type CrudeSulfurBand = 'sweet' | 'intermediate' | 'sour' | 'unknown';

export interface CrudeAssayReadiness {
  crudeId: string;
  isVerifiedPrimaryAssay: boolean;
  distillationMethod: string;
  pressureBasis: string;
  yieldBasis: 'wt%' | 'vol%' | 'unknown';
  residueCutC: number | null;
  supportsCumulativeYieldCurve: boolean;
  supportsBoilingTempFromYield: boolean;
  definedFractionBoundsC: number[];
  availableProperties: AssayPropertyKey[];
  unknownProperties: AssayPropertyKey[];
  missingForPhase3B: LocalizedText[];
}

export interface CrudeCharacteristicSummary {
  gravityBand: CrudeGravityBand;
  sulfurBand: CrudeSulfurBand;
  hdtLoad: 'low' | 'medium' | 'high' | null;
  residueWtAt370: number | null;
  lightDistillateWt: number | null;
  middleDistillateWt: number | null;
}

export interface CrudeComparisonCompatibility {
  compatible: boolean;
  canCompareCurves: boolean;
  canCompareBulkProperties: boolean;
  sharedBasis: 'wt%' | 'vol%' | null;
  sharedMethod: string | null;
  sameVerificationTier: boolean;
  reasons: LocalizedText[];
  implications: LocalizedText[];
}

export function isKnownNumber(val: number | null | undefined): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

export function classifyCrudeGravity(api: number | null | undefined): CrudeGravityBand {
  if (!isKnownNumber(api)) return 'unknown';
  if (api >= 38) return 'light';
  if (api >= 31.1) return 'medium';
  return 'heavy';
}

export function classifyCrudeSulfur(sulfurWt: number | null | undefined): CrudeSulfurBand {
  if (!isKnownNumber(sulfurWt)) return 'unknown';
  if (sulfurWt <= 0.5) return 'sweet';
  if (sulfurWt <= 1.5) return 'intermediate';
  return 'sour';
}

export function assessCrudeCharacteristics(
  crude: CrudeItem,
  rules: RuleItem[]
): CrudeCharacteristicSummary {
  const gravityBand = classifyCrudeGravity(crude.api);
  const sulfurBand = classifyCrudeSulfur(crude.sulfur_wt);
  const hdtResult = evaluateHydrotreatingDutyModel(crude.sulfur_wt, rules);
  const readiness = assessCrudeAssayReadiness(crude);

  let residueWtAt370: number | null = null;
  let lightDistillateWt: number | null = null;
  let middleDistillateWt: number | null = null;

  if (readiness.supportsCumulativeYieldCurve) {
    const cum175 = cumulativeYieldAtTemp(crude.cuts, 175);
    const cum370 = cumulativeYieldAtTemp(crude.cuts, 370);
    lightDistillateWt = Math.round(cum175 * 10) / 10;
    middleDistillateWt = Math.round(Math.max(0, cum370 - cum175) * 10) / 10;
    residueWtAt370 = Math.round(Math.max(0, 100 - cum370) * 10) / 10;
  }

  return {
    gravityBand,
    sulfurBand,
    hdtLoad: hdtResult.load,
    residueWtAt370,
    lightDistillateWt,
    middleDistillateWt,
  };
}

export function assessCrudeAssayReadiness(crude: CrudeItem): CrudeAssayReadiness {
  const availableProperties: AssayPropertyKey[] = [];
  const unknownProperties: AssayPropertyKey[] = [];

  if (isKnownNumber(crude.api)) availableProperties.push('api');
  else unknownProperties.push('api');

  if (isKnownNumber(crude.sulfur_wt)) availableProperties.push('sulfur');
  else unknownProperties.push('sulfur');

  if (crude.density_kg_m3 && isKnownNumber(crude.density_kg_m3.value)) {
    availableProperties.push('density');
  } else {
    unknownProperties.push('density');
  }

  if (crude.viscosity && isKnownNumber(crude.viscosity.value)) {
    availableProperties.push('viscosity');
  } else {
    unknownProperties.push('viscosity');
  }

  if (crude.tan_mg_koh_g && isKnownNumber(crude.tan_mg_koh_g.value)) {
    availableProperties.push('tan');
  } else {
    unknownProperties.push('tan');
  }

  const cutsValid =
    Array.isArray(crude.cuts) &&
    crude.cuts.length >= 2 &&
    crude.cuts.every((c, idx) => {
      if (!isKnownNumber(c.end_c) || !isKnownNumber(c.cum_wt) || c.cum_wt < 0 || c.cum_wt > 100) {
        return false;
      }
      if (idx > 0) {
        if (c.end_c <= crude.cuts[idx - 1].end_c) return false;
        if (c.cum_wt < crude.cuts[idx - 1].cum_wt) return false;
      }
      return true;
    });

  const yieldBasis = crude.provenance?.basis ?? 'unknown';
  const distillationMethod = crude.provenance?.distillation_method ?? 'Unspecified';
  const pressureBasis =
    crude.provenance?.pressure_basis ?? 'Atmospheric equivalent (unspecified)';
  const residueCutC = isKnownNumber(crude.provenance?.residue_cut_c)
    ? crude.provenance!.residue_cut_c
    : null;
  const isVerifiedPrimaryAssay = Boolean(crude.provenance?.source_verified && crude.tier === 1);

  const missingForPhase3B: LocalizedText[] = [];
  if (!isVerifiedPrimaryAssay) {
    missingForPhase3B.push({
      ja: '原典アッセイファイル（PDF/Excel）とSHA-256照合が未完了のためTier 2概念値です。',
      en: 'Primary assay file (PDF/Excel) and SHA-256 verification are pending; values remain Tier 2 benchmarks.',
    });
  }
  if (!cutsValid || crude.cuts.length < 7) {
    missingForPhase3B.push({
      ja: `蒸留カット点が${crude.cuts.length}点のみのため、連続TBP曲線・真空留分(VGO/VR)の高精度補間には追加カット点（例: IBP, 370°C超）が必要です。`,
      en: `Only ${crude.cuts.length} cut points are defined; continuous TBP / vacuum cut-point exploration needs finer boiling points including >370°C.`,
    });
  }
  if (
    unknownProperties.includes('density') ||
    unknownProperties.includes('viscosity') ||
    unknownProperties.includes('tan')
  ) {
    missingForPhase3B.push({
      ja: '密度（15°C kg/m³）・動粘度・全酸価（TAN）は原典未取得のため明示的に「不明（未取得）」としています。',
      en: 'Density (kg/m³ at 15°C), viscosity, and TAN are explicitly unknown until primary assay ingestion.',
    });
  }

  return {
    crudeId: crude.id,
    isVerifiedPrimaryAssay,
    distillationMethod,
    pressureBasis,
    yieldBasis,
    residueCutC,
    supportsCumulativeYieldCurve: cutsValid && yieldBasis === 'wt%',
    supportsBoilingTempFromYield: cutsValid && yieldBasis === 'wt%',
    definedFractionBoundsC: cutsValid ? crude.cuts.map((c) => c.end_c) : [],
    availableProperties,
    unknownProperties,
    missingForPhase3B,
  };
}

function normalizeMethodFamily(method: string): string {
  const m = method.trim().toLowerCase();
  if (m.includes('tbp')) return 'TBP';
  if (m.includes('d86')) return 'ASTM D86';
  if (m.includes('d2892')) return 'TBP';
  if (m.includes('efv')) return 'EFV';
  return m || 'unspecified';
}

export function assessCrudeComparisonCompatibility(
  crudeA: CrudeItem,
  crudeB: CrudeItem,
  rules: RuleItem[]
): CrudeComparisonCompatibility {
  const readyA = assessCrudeAssayReadiness(crudeA);
  const readyB = assessCrudeAssayReadiness(crudeB);
  const evA = resolveCrudeEvidenceClassification(crudeA);
  const evB = resolveCrudeEvidenceClassification(crudeB);

  const reasons: LocalizedText[] = [];
  const implications: LocalizedText[] = [];

  const basisMatch =
    readyA.yieldBasis !== 'unknown' &&
    readyB.yieldBasis !== 'unknown' &&
    readyA.yieldBasis === readyB.yieldBasis;
  const methodFamA = normalizeMethodFamily(readyA.distillationMethod);
  const methodFamB = normalizeMethodFamily(readyB.distillationMethod);
  const methodMatch = methodFamA === methodFamB && methodFamA !== 'unspecified';

  if (!readyA.supportsCumulativeYieldCurve || !readyB.supportsCumulativeYieldCurve) {
    reasons.push({
      ja: 'いずれかの原油に有効な累積蒸留カット表（wt%）がないため、蒸留曲線の重ね合わせ比較を無効化しています。',
      en: 'Cumulative curve comparison is disabled because one or both crudes lack a valid distillation cut table on a supported basis.',
    });
  }
  if (!basisMatch) {
    reasons.push({
      ja: `歩留まり基準が異なるため（${readyA.yieldBasis} と ${readyB.yieldBasis}）、密度変換なしで直接重ねて比較できません。`,
      en: `Yield basis mismatch (${readyA.yieldBasis} vs ${readyB.yieldBasis}) prevents direct overlay without measured density conversion.`,
    });
  }
  if (!methodMatch) {
    reasons.push({
      ja: `蒸留試験法が異なるため（${readyA.distillationMethod} と ${readyB.distillationMethod}）、同一軸での直接比較は誤解を招くため無効化しています。`,
      en: `Incompatible distillation methods (${readyA.distillationMethod} vs ${readyB.distillationMethod}) cannot be plotted on the same axis as equivalent curves.`,
    });
  }

  const canCompareCurves =
    readyA.supportsCumulativeYieldCurve &&
    readyB.supportsCumulativeYieldCurve &&
    basisMatch &&
    methodMatch;

  const canCompareBulkProperties =
    (isKnownNumber(crudeA.api) && isKnownNumber(crudeB.api)) ||
    (isKnownNumber(crudeA.sulfur_wt) && isKnownNumber(crudeB.sulfur_wt));

  if (canCompareCurves) {
    const sumA = assessCrudeCharacteristics(crudeA, rules);
    const sumB = assessCrudeCharacteristics(crudeB, rules);

    if (sumA.residueWtAt370 !== null && sumB.residueWtAt370 !== null) {
      const diffRes = Math.round((sumB.residueWtAt370 - sumA.residueWtAt370) * 10) / 10;
      if (Math.abs(diffRes) >= 1) {
        const heavierName = diffRes > 0 ? crudeB.name : crudeA.name;
        const lighterName = diffRes > 0 ? crudeA.name : crudeB.name;
        implications.push({
          ja: `${heavierName} は常圧残油（>370°C）が ${Math.abs(diffRes).toFixed(1)} wt% 多く、減圧蒸留（VDU）や重質油分解・残油処理装置の処理負荷が大きくなります（${lighterName} 比）。`,
          en: `${heavierName} leaves ${Math.abs(diffRes).toFixed(1)} wt% more >370°C atmospheric residue than ${lighterName}, increasing relative load on VDU and heavy-oil conversion units.`,
        });
      }
    }

    if (sumA.lightDistillateWt !== null && sumB.lightDistillateWt !== null) {
      const diffLight = Math.round((sumA.lightDistillateWt - sumB.lightDistillateWt) * 10) / 10;
      if (Math.abs(diffLight) >= 1) {
        const higherLight = diffLight > 0 ? crudeA.name : crudeB.name;
        implications.push({
          ja: `軽質留分（<175°C：ガス・ナフサ合計）は ${higherLight} が ${Math.abs(diffLight).toFixed(1)} wt% 高く、直留ナフサ系の供給比率が高い傾向が見られます。`,
          en: `${higherLight} provides ${Math.abs(diffLight).toFixed(1)} wt% more light (<175°C gas + naphtha) straight-run material on this conceptual TBP basis.`,
        });
      }
    }
  }

  if (isKnownNumber(crudeA.sulfur_wt) && isKnownNumber(crudeB.sulfur_wt)) {
    const diffS = Math.round((crudeB.sulfur_wt - crudeA.sulfur_wt) * 100) / 100;
    if (Math.abs(diffS) >= 0.1) {
      const higherSulfur = diffS > 0 ? crudeB : crudeA;
      const lowerSulfur = diffS > 0 ? crudeA : crudeB;
      implications.push({
        ja: `硫黄分は ${higherSulfur.name}（${higherSulfur.sulfur_wt} mass%）が ${lowerSulfur.name}（${lowerSulfur.sulfur_wt} mass%）より高く、水素化精製（HDT）・水素供給・硫黄回収（SRU）の重要性が高まります。`,
        en: `${higherSulfur.name} carries higher sulfur (${higherSulfur.sulfur_wt} mass% vs ${lowerSulfur.sulfur_wt} mass% in ${lowerSulfur.name}), raising hydrotreating (HDT), hydrogen, and sulfur-recovery (SRU) importance.`,
      });
    }
  }

  implications.push({
    ja: '注意：API比重や硫黄分だけで収率や製油所採算は決まりません。同じAPI値でも産地により留分バランスや分解適性が異なります。',
    en: 'Caveat: API gravity and sulfur alone do not determine refinery yields or profitability; boiling-range shape and downstream unit configuration govern final output.',
  });

  if (evA === 'unverified' || evB === 'unverified') {
    reasons.push({
      ja: '比較対象の少なくとも一方にTier 2（原典未照合）の概念TBPデータが含まれます。',
      en: 'At least one selected crude uses Tier 2 unverified conceptual benchmark cuts.',
    });
  }

  return {
    compatible: canCompareCurves || canCompareBulkProperties,
    canCompareCurves,
    canCompareBulkProperties,
    sharedBasis: basisMatch ? (readyA.yieldBasis as 'wt%' | 'vol%') : null,
    sharedMethod: methodMatch ? readyA.distillationMethod : null,
    sameVerificationTier: crudeA.tier === crudeB.tier && evA === evB,
    reasons,
    implications,
  };
}
