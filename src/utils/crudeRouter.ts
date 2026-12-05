import { extractQueryParam } from './router';

export type CrudeMode = 'overview' | 'assay' | 'distillation' | 'compare';

export const VALID_CRUDE_MODES = new Set<CrudeMode>([
  'overview',
  'assay',
  'distillation',
  'compare',
]);

export interface CrudeQueryState {
  crudeId: string | null;
  compareCrudeId: string | null;
  mode: CrudeMode | null;
  naphthaEndC: number | null;
  keroEndC: number | null;
  dieselEndC: number | null;
  learn: boolean;
  hadInvalidParam: boolean;
}

export function parseCrudeQueryState(
  search: string,
  validCrudeIds: ReadonlySet<string>,
  bounds: {
    gasEndC: number;
    keroMin: number;
    keroMax: number;
    maxDieselC: number;
    defaults: { naphthaEndC: number; keroEndC: number; dieselEndC: number };
  }
): CrudeQueryState {
  const rawCrude = extractQueryParam(search, 'crude');
  const rawCompare = extractQueryParam(search, 'compare');
  const rawMode = extractQueryParam(search, 'mode');
  const rawNaphtha = extractQueryParam(search, 'naphtha');
  const rawKero = extractQueryParam(search, 'kero');
  const rawDiesel = extractQueryParam(search, 'diesel');
  const rawLearn = extractQueryParam(search, 'learn');

  let hadInvalid = false;

  const crudeId = rawCrude !== null && validCrudeIds.has(rawCrude) ? rawCrude : null;
  if (rawCrude !== null && crudeId === null) hadInvalid = true;

  const compareCrudeId = rawCompare !== null && validCrudeIds.has(rawCompare) ? rawCompare : null;
  if (rawCompare !== null && compareCrudeId === null) hadInvalid = true;

  const mode =
    rawMode !== null && VALID_CRUDE_MODES.has(rawMode as CrudeMode)
      ? (rawMode as CrudeMode)
      : null;
  if (rawMode !== null && mode === null) hadInvalid = true;

  const parseTemp = (raw: string | null, min: number, max: number): number | null => {
    if (raw === null) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max) {
      hadInvalid = true;
      return null;
    }
    return Math.round(n);
  };

  let naphthaEndC = parseTemp(rawNaphtha, 100, 220);
  let keroEndC = parseTemp(rawKero, bounds.keroMin, bounds.keroMax);
  let dieselEndC = parseTemp(rawDiesel, 290, bounds.maxDieselC);

  const effNaph = naphthaEndC ?? bounds.defaults.naphthaEndC;
  const effKero = keroEndC ?? bounds.defaults.keroEndC;
  const effDiesel = dieselEndC ?? bounds.defaults.dieselEndC;

  if (effNaph <= bounds.gasEndC + 5 || effNaph >= effKero - 5 || effKero >= effDiesel - 5) {
    hadInvalid = true;
    naphthaEndC = null;
    keroEndC = null;
    dieselEndC = null;
  }

  let learn = false;
  if (rawLearn !== null) {
    if (rawLearn === '1' || rawLearn === 'true') learn = true;
    else if (rawLearn !== '0' && rawLearn !== 'false') hadInvalid = true;
  }

  return {
    crudeId,
    compareCrudeId,
    mode,
    naphthaEndC,
    keroEndC,
    dieselEndC,
    learn,
    hadInvalidParam: hadInvalid,
  };
}

export function buildCrudeUrl(params: {
  crudeId?: string | null;
  compareCrudeId?: string | null;
  mode?: CrudeMode | null;
  naphthaEndC?: number | null;
  keroEndC?: number | null;
  dieselEndC?: number | null;
  learn?: boolean;
  defaults?: { naphthaEndC: number; keroEndC: number; dieselEndC: number };
}): string {
  const s = new URLSearchParams();
  if (params.crudeId) s.set('crude', params.crudeId);
  if (params.compareCrudeId) s.set('compare', params.compareCrudeId);
  if (params.mode && params.mode !== 'overview') s.set('mode', params.mode);
  if (params.naphthaEndC != null && params.naphthaEndC !== params.defaults?.naphthaEndC) {
    s.set('naphtha', String(params.naphthaEndC));
  }
  if (params.keroEndC != null && params.keroEndC !== params.defaults?.keroEndC) {
    s.set('kero', String(params.keroEndC));
  }
  if (params.dieselEndC != null && params.dieselEndC !== params.defaults?.dieselEndC) {
    s.set('diesel', String(params.dieselEndC));
  }
  if (params.learn) s.set('learn', '1');
  const q = s.toString();
  return q ? `/crude/?${q}` : '/crude/';
}
