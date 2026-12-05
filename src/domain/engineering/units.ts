export type TemperatureUnit = '°C' | 'K';
export type PressureUnit = 'kPa' | 'bar' | 'MPa';
export type SulfurMassUnit = 'mass%' | 'mass ppm';
export type VolumeUnit = 'm³' | 'L' | 'bbl';
export type MassFlowUnit = 't/h' | 't/d';
export type VolumeFlowUnit = 'm³/h' | 'bbl/d' | 'kBD';
export type FlowUnit = MassFlowUnit | VolumeFlowUnit;
export type ViscosityUnit = 'mm²/s' | 'cSt' | 'mPa·s';
export type DensityUnit = 'kg/m³' | 'sg_60_60' | '°API';

export type CanonicalUnit =
  | TemperatureUnit
  | PressureUnit
  | SulfurMassUnit
  | VolumeUnit
  | FlowUnit
  | ViscosityUnit
  | DensityUnit
  | 'wt%'
  | 'vol%'
  | 'RON'
  | 'pS/m'
  | '0.1 mm'
  | 'VI'
  | 'mg KOH/g'
  | 'MSEP / visual';

export interface EngineeringQuantity<U extends string = string> {
  value: number | null;
  unit: U;
  basis?: string;
  referenceCondition?: string;
  method?: string;
}

export type UnitConversionResult<U extends string = string> =
  | {
      ok: true;
      value: number;
      unit: U;
      basis: string;
      referenceCondition?: string;
      notes?: string;
    }
  | {
      ok: false;
      error: string;
    };

const CELSIUS_TO_KELVIN_OFFSET = 273.15;
const LITERS_PER_BBL = 158.987294928;
const WATER_DENSITY_60F_KG_M3 = 999.016;

export const CANONICAL_ENGINEERING_UNITS = new Set<string>([
  '°C',
  'K',
  'kPa',
  'bar',
  'MPa',
  'kg/m³',
  'sg_60_60',
  '°API',
  'mass%',
  'mass ppm',
  'wt%',
  'vol%',
  'm³',
  'L',
  'bbl',
  't/h',
  't/d',
  'm³/h',
  'bbl/d',
  'kBD',
  'mm²/s',
  'cSt',
  'mPa·s',
  'RON',
  'pS/m',
  '0.1 mm',
  'VI',
  'mg KOH/g',
  'MSEP / visual',
  'MSEP / 視覚確認',
]);

export function normalizeUnitSymbol(unit: string): string {
  const trimmed = unit.trim();
  if (trimmed === 'C' || trimmed === 'degC') return '°C';
  if (trimmed === '1/10 mm' || trimmed === 'dmm') return '0.1 mm';
  if (trimmed === 'ppm' || trimmed === 'wt ppm' || trimmed === 'mass_ppm') return 'mass ppm';
  if (trimmed === 'm3') return 'm³';
  if (trimmed === 'm3/h') return 'm³/h';
  if (trimmed === 'kg/m3') return 'kg/m³';
  if (trimmed === 'mm2/s') return 'mm²/s';
  if (trimmed === 'mPa.s') return 'mPa·s';
  return trimmed;
}

export function isCanonicalUnit(unit: string): boolean {
  return CANONICAL_ENGINEERING_UNITS.has(unit.trim());
}

function validateFinite(value: number | null | undefined, label: string): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function convertTemperature(
  value: number | null | undefined,
  from: TemperatureUnit,
  to: TemperatureUnit
): UnitConversionResult<TemperatureUnit> {
  if (!validateFinite(value, 'temperature')) {
    return { ok: false, error: 'Temperature value is missing or non-finite; missing data cannot be substituted with 0.' };
  }
  const kelvin = from === 'K' ? value : value + CELSIUS_TO_KELVIN_OFFSET;
  if (kelvin < 0) {
    return { ok: false, error: `Temperature (${value} ${from}) is below absolute zero (0 K).` };
  }
  const converted = to === 'K' ? kelvin : kelvin - CELSIUS_TO_KELVIN_OFFSET;
  return {
    ok: true,
    value: converted,
    unit: to,
    basis: 'ITS-90 thermodynamic temperature scale',
  };
}

export function convertPressure(
  value: number | null | undefined,
  from: PressureUnit,
  to: PressureUnit,
  basis: 'absolute' | 'gauge' = 'absolute'
): UnitConversionResult<PressureUnit> {
  if (!validateFinite(value, 'pressure')) {
    return { ok: false, error: 'Pressure value is missing or non-finite.' };
  }
  if (basis === 'absolute' && value < 0) {
    return { ok: false, error: `Absolute pressure cannot be negative (${value} ${from}).` };
  }
  const factorToKpa: Record<PressureUnit, number> = {
    kPa: 1,
    bar: 100,
    MPa: 1000,
  };
  const kpa = value * factorToKpa[from];
  return {
    ok: true,
    value: kpa / factorToKpa[to],
    unit: to,
    basis: `${basis} pressure`,
  };
}

export function apiToSpecificGravity60F(
  api: number | null | undefined
): UnitConversionResult<'sg_60_60'> {
  if (!validateFinite(api, 'api')) {
    return { ok: false, error: 'API gravity is missing or non-finite.' };
  }
  if (api <= -10 || api > 100) {
    return { ok: false, error: `API gravity ${api} is outside valid liquid hydrocarbon range (-10..100).` };
  }
  const sg = 141.5 / (api + 131.5);
  return {
    ok: true,
    value: sg,
    unit: 'sg_60_60',
    basis: 'Specific Gravity (60°F / 60°F)',
    referenceCondition: '60°F (15.56°C) relative to water at 60°F',
  };
}

export function specificGravity60FToApi(
  sg60: number | null | undefined
): UnitConversionResult<'°API'> {
  if (!validateFinite(sg60, 'sg_60_60') || sg60 <= 0.5 || sg60 > 1.2) {
    return { ok: false, error: `Specific gravity (60°F/60°F) must be finite within 0.5..1.2 (got ${sg60}).` };
  }
  return {
    ok: true,
    value: 141.5 / sg60 - 131.5,
    unit: '°API',
    basis: 'API Gravity definition at 60°F / 60°F',
    referenceCondition: '60°F (15.56°C)',
  };
}

export function sg60FToDensityAt15_56C(
  sg60: number | null | undefined
): UnitConversionResult<'kg/m³'> {
  if (!validateFinite(sg60, 'sg_60_60') || sg60 <= 0.5 || sg60 > 1.2) {
    return { ok: false, error: `Specific gravity (60°F/60°F) must be finite within 0.5..1.2 (got ${sg60}).` };
  }
  return {
    ok: true,
    value: sg60 * WATER_DENSITY_60F_KG_M3,
    unit: 'kg/m³',
    basis: 'Liquid density at 15.56°C (60°F) derived from SG(60°F/60°F)',
    referenceCondition: '15.56°C (60°F); not equal to density at 15°C without thermal expansion correction (ASTM D1250)',
  };
}

export function convertSulfur(
  value: number | null | undefined,
  from: SulfurMassUnit,
  to: SulfurMassUnit
): UnitConversionResult<SulfurMassUnit> {
  if (!validateFinite(value, 'sulfur')) {
    return { ok: false, error: 'Sulfur value is missing or non-finite.' };
  }
  if (value < 0) {
    return { ok: false, error: `Sulfur concentration cannot be negative (${value} ${from}).` };
  }
  const massPct = from === 'mass%' ? value : value / 10000;
  if (massPct > 100) {
    return { ok: false, error: `Sulfur mass% cannot exceed 100% (got ${massPct}).` };
  }
  const outVal = to === 'mass%' ? massPct : massPct * 10000;
  return {
    ok: true,
    value: outVal,
    unit: to,
    basis: 'Mass basis (1 mass% = 10,000 mass ppm; distinct from vol% or mol ppm)',
  };
}

export function convertVolume(
  value: number | null | undefined,
  from: VolumeUnit,
  to: VolumeUnit,
  referenceCondition = 'Standard liquid volume at matched reference temperature'
): UnitConversionResult<VolumeUnit> {
  if (!validateFinite(value, 'volume')) {
    return { ok: false, error: 'Volume value is missing or non-finite.' };
  }
  if (value < 0) {
    return { ok: false, error: `Volume cannot be negative (${value} ${from}).` };
  }
  const liters =
    from === 'L' ? value : from === 'm³' ? value * 1000 : value * LITERS_PER_BBL;
  const outVal =
    to === 'L' ? liters : to === 'm³' ? liters / 1000 : liters / LITERS_PER_BBL;
  return {
    ok: true,
    value: outVal,
    unit: to,
    basis: 'Volumetric (1 bbl = 158.9873 L = 0.1589873 m³)',
    referenceCondition,
  };
}

function isMassFlow(u: FlowUnit): u is MassFlowUnit {
  return u === 't/h' || u === 't/d';
}

export function convertFlow(
  value: number | null | undefined,
  from: FlowUnit,
  to: FlowUnit,
  densityContext?: { densityKgM3: number; referenceCondition: string }
): UnitConversionResult<FlowUnit> {
  if (!validateFinite(value, 'flow')) {
    return { ok: false, error: 'Flow rate is missing or non-finite.' };
  }
  if (value < 0) {
    return { ok: false, error: `Flow rate cannot be negative (${value} ${from}).` };
  }
  const fromMass = isMassFlow(from);
  const toMass = isMassFlow(to);

  if (fromMass === toMass) {
    if (fromMass) {
      const tPerH = from === 't/h' ? value : value / 24;
      return {
        ok: true,
        value: to === 't/h' ? tPerH : tPerH * 24,
        unit: to,
        basis: 'Mass flow basis',
      };
    }
    const m3PerH =
      from === 'm³/h'
        ? value
        : from === 'bbl/d'
          ? (value * LITERS_PER_BBL) / 1000 / 24
          : (value * 1000 * LITERS_PER_BBL) / 1000 / 24;
    const out =
      to === 'm³/h'
        ? m3PerH
        : to === 'bbl/d'
          ? (m3PerH * 24 * 1000) / LITERS_PER_BBL
          : (m3PerH * 24) / LITERS_PER_BBL;
    return {
      ok: true,
      value: out,
      unit: to,
      basis: 'Volumetric flow basis',
      referenceCondition: densityContext?.referenceCondition ?? 'Matched reference temperature required',
    };
  }

  if (!densityContext || !validateFinite(densityContext.densityKgM3, 'density') || densityContext.densityKgM3 <= 0) {
    return {
      ok: false,
      error: `Cannot convert between mass flow (${from}) and volumetric flow (${to}) without positive density (kg/m³) and reference condition.`,
    };
  }
  if (!densityContext.referenceCondition || densityContext.referenceCondition.trim() === '') {
    return {
      ok: false,
      error: 'Cross-basis flow conversion requires explicit density referenceCondition (temperature/pressure).',
    };
  }

  if (fromMass) {
    const tPerH = from === 't/h' ? value : value / 24;
    const m3PerH = (tPerH * 1000) / densityContext.densityKgM3;
    const out =
      to === 'm³/h'
        ? m3PerH
        : to === 'bbl/d'
          ? (m3PerH * 24 * 1000) / LITERS_PER_BBL
          : (m3PerH * 24) / LITERS_PER_BBL;
    return {
      ok: true,
      value: out,
      unit: to,
      basis: 'Mass-to-volumetric flow using explicit liquid density',
      referenceCondition: densityContext.referenceCondition,
    };
  }

  const m3PerH =
    from === 'm³/h'
      ? value
      : from === 'bbl/d'
        ? (value * LITERS_PER_BBL) / 1000 / 24
        : (value * 1000 * LITERS_PER_BBL) / 1000 / 24;
  const tPerH = (m3PerH * densityContext.densityKgM3) / 1000;
  return {
    ok: true,
    value: to === 't/h' ? tPerH : tPerH * 24,
    unit: to,
    basis: 'Volumetric-to-mass flow using explicit liquid density',
    referenceCondition: densityContext.referenceCondition,
  };
}

export function convertViscosity(
  value: number | null | undefined,
  from: ViscosityUnit,
  to: ViscosityUnit,
  temperatureC: number | null | undefined,
  densityAtTempKgM3?: number
): UnitConversionResult<ViscosityUnit> {
  if (!validateFinite(value, 'viscosity') || value <= 0) {
    return { ok: false, error: 'Viscosity must be a positive finite number.' };
  }
  if (!validateFinite(temperatureC, 'temperature_c')) {
    return { ok: false, error: 'Viscosity requires an explicit measurement temperature (°C).' };
  }
  const isFromDynamic = from === 'mPa·s';
  const isToDynamic = to === 'mPa·s';

  if (isFromDynamic === isToDynamic) {
    return {
      ok: true,
      value,
      unit: to,
      basis: isFromDynamic ? 'Dynamic viscosity (1 mPa·s = 1 cP)' : 'Kinematic viscosity (1 mm²/s = 1 cSt)',
      referenceCondition: `${temperatureC} °C`,
    };
  }

  if (!validateFinite(densityAtTempKgM3, 'density') || densityAtTempKgM3 <= 0) {
    return {
      ok: false,
      error: `Cannot convert between kinematic (${from}) and dynamic (${to}) viscosity without density at ${temperatureC} °C.`,
    };
  }

  const densityGPerCm3 = densityAtTempKgM3 / 1000;
  const out = isFromDynamic ? value / densityGPerCm3 : value * densityGPerCm3;
  return {
    ok: true,
    value: out,
    unit: to,
    basis: 'Kinematic/dynamic conversion via density at matched measurement temperature',
    referenceCondition: `${temperatureC} °C, ρ=${densityAtTempKgM3} kg/m³`,
  };
}
