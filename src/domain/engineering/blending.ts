import type { EvidenceClassification, LocalizedText, ModelClassification } from '../../types/data';

export type BlendingPropertyKind =
  | 'sulfur'
  | 'density'
  | 'octane_ron'
  | 'flash_point'
  | 'freeze_point'
  | 'viscosity';

export interface BlendComponentInput {
  id: string;
  fraction: number;
  basis: 'mass' | 'vol';
  propertyValue: number | null | undefined;
  unit: string;
  referenceCondition?: string;
}

export type BlendFoundationResult =
  | {
      ok: true;
      kind: BlendingPropertyKind;
      blendedValue: number;
      unit: string;
      basis: 'mass' | 'vol';
      modelClassification: ModelClassification;
      evidenceClassification: EvidenceClassification;
      assumptions: LocalizedText[];
    }
  | {
      ok: false;
      reason:
        | 'empty_components'
        | 'invalid_fraction'
        | 'fraction_sum_mismatch'
        | 'missing_property'
        | 'basis_mismatch'
        | 'unit_mismatch'
        | 'reference_condition_mismatch'
        | 'nonlinear_property_requires_index';
      error: string;
      modelClassification: ModelClassification;
    };

const LINEAR_BASIS_RULES: Partial<Record<BlendingPropertyKind, 'mass' | 'vol'>> = {
  sulfur: 'mass',
  density: 'vol',
};

/**
 * Phase 3A foundation for future blending models.
 * Permits simple linear blending ONLY where physically conservative on the matching basis
 * (mass-weighted sulfur; volume-weighted density at matched reference temperature).
 * Explicitly rejects nonlinear properties (RON, flash point, freeze point, viscosity).
 */
export function evaluateLinearBlendFoundation(
  kind: BlendingPropertyKind,
  components: BlendComponentInput[]
): BlendFoundationResult {
  const modelClassification: ModelClassification = 'simplified_engineering_calculation';

  const requiredBasis = LINEAR_BASIS_RULES[kind];
  if (!requiredBasis) {
    return {
      ok: false,
      reason: 'nonlinear_property_requires_index',
      error: `Property "${kind}" blends non-linearly and cannot use linear averaging without blending indices or interaction models.`,
      modelClassification,
    };
  }

  if (!Array.isArray(components) || components.length === 0) {
    return {
      ok: false,
      reason: 'empty_components',
      error: 'At least one blend component is required.',
      modelClassification,
    };
  }

  let fractionSum = 0;
  const firstUnit = components[0].unit;
  const firstRef = components[0].referenceCondition;

  for (const comp of components) {
    if (!Number.isFinite(comp.fraction) || comp.fraction < 0 || comp.fraction > 1) {
      return {
        ok: false,
        reason: 'invalid_fraction',
        error: `Component "${comp.id}" has invalid fraction ${comp.fraction} (expected 0..1).`,
        modelClassification,
      };
    }
    if (comp.basis !== requiredBasis) {
      return {
        ok: false,
        reason: 'basis_mismatch',
        error: `Blending "${kind}" requires "${requiredBasis}" fraction basis, got "${comp.basis}" on "${comp.id}".`,
        modelClassification,
      };
    }
    if (comp.propertyValue === null || comp.propertyValue === undefined || !Number.isFinite(comp.propertyValue)) {
      return {
        ok: false,
        reason: 'missing_property',
        error: `Component "${comp.id}" is missing "${kind}" value; missing values cannot be replaced with 0.`,
        modelClassification,
      };
    }
    if (comp.unit !== firstUnit) {
      return {
        ok: false,
        reason: 'unit_mismatch',
        error: `Unit mismatch across blend components ("${comp.unit}" vs "${firstUnit}").`,
        modelClassification,
      };
    }
    if (kind === 'density' && comp.referenceCondition !== firstRef) {
      return {
        ok: false,
        reason: 'reference_condition_mismatch',
        error: `Density blending requires matching reference conditions ("${comp.referenceCondition}" vs "${firstRef}").`,
        modelClassification,
      };
    }
    fractionSum += comp.fraction;
  }

  if (Math.abs(fractionSum - 1) > 1e-4) {
    return {
      ok: false,
      reason: 'fraction_sum_mismatch',
      error: `Blend component fractions must sum to 1.0 (got ${fractionSum.toFixed(6)}).`,
      modelClassification,
    };
  }

  const blendedValue = components.reduce(
    (sum, comp) => sum + comp.fraction * (comp.propertyValue as number),
    0
  );

  return {
    ok: true,
    kind,
    blendedValue,
    unit: firstUnit,
    basis: requiredBasis,
    modelClassification,
    evidenceClassification: 'educational_estimate',
    assumptions: [
      {
        ja:
          kind === 'sulfur'
            ? '質量分率（mass basis）による理想線形加重平均です。体積分率との混同は不可です。'
            : '同一基準温度における体積分率（vol basis）の理想加法計算（過剰体積変化なし）です。',
        en:
          kind === 'sulfur'
            ? 'Mass-weighted linear conservation for sulfur; invalid if mixed with volume fractions.'
            : 'Ideal volumetric linear blending at matched reference temperature (neglecting excess volume shrinkage).',
      },
    ],
  };
}
