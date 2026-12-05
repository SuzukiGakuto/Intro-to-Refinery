import type { CrudeItem, LocalizedText } from '../../types/data';

export type AssayPropertyKey = 'api' | 'sulfur' | 'density' | 'viscosity' | 'tan';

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

export function isKnownNumber(val: number | null | undefined): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

export function assessCrudeAssayReadiness(crude: CrudeItem): CrudeAssayReadiness {
  const availableProperties: AssayPropertyKey[] = [];
  const unknownProperties: AssayPropertyKey[] = [];

  if (isKnownNumber(crude.api)) availableProperties.push('api');
  else unknownProperties.push('api');

  if (isKnownNumber(crude.sulfur_wt)) availableProperties.push('sulfur');
  else unknownProperties.push('sulfur');

  if (crude.density_kg_m3 && isKnownNumber(crude.density_kg_m3.value)) availableProperties.push('density');
  else unknownProperties.push('density');

  if (crude.viscosity && isKnownNumber(crude.viscosity.value)) availableProperties.push('viscosity');
  else unknownProperties.push('viscosity');

  if (crude.tan_mg_koh_g && isKnownNumber(crude.tan_mg_koh_g.value)) availableProperties.push('tan');
  else unknownProperties.push('tan');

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
      en: `Only ${crude.cuts.length} cut points are defined; Phase 3B continuous TBP / vacuum cut-point exploration needs finer boiling points including >370°C.`,
    });
  }
  if (unknownProperties.includes('density') || unknownProperties.includes('viscosity') || unknownProperties.includes('tan')) {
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
