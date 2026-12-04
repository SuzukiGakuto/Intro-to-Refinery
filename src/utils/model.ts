import type {
  CrudeCut,
  CrudeItem,
  EconomicsConfig,
  KnobItem,
  RuleItem,
} from '../types/data';

export type SpecStatus = 'ok' | 'warn' | 'fail';
export type HdtLoadLevel = 'low' | 'medium' | 'high';
export type EconomicsDirection = 'jet' | 'balanced' | 'diesel';

export interface FractionYieldResult {
  gasLpgWt: number;
  naphthaWt: number;
  keroJetWt: number;
  dieselWt: number;
  residueWt: number;
  isAtRangeEdge: boolean;
  edgeWarningSide: 'low' | 'high' | null;
}

export interface SpecEvaluation {
  specId: string;
  status: SpecStatus;
  ruleMessage?: { ja: string; en?: string };
}

/**
 * Section 8.1: Piecewise linear interpolation of cumulative yield (wt%).
 * Out-of-range inputs clamp to endpoint values.
 */
export function cumulativeYield(cuts: CrudeCut[], t: number): number {
  if (cuts.length === 0) return 0;
  if (t <= cuts[0].end_c) return cuts[0].cum_wt;
  for (let i = 1; i < cuts.length; i++) {
    if (t <= cuts[i].end_c) {
      const a = cuts[i - 1];
      const b = cuts[i];
      const r = (t - a.end_c) / (b.end_c - a.end_c);
      return a.cum_wt + r * (b.cum_wt - a.cum_wt);
    }
  }
  return cuts[cuts.length - 1].cum_wt;
}

/**
 * Section 8.1 & 8.2: Compute atmospheric distillation yields and residual load (wt%).
 */
export function calculateFractionYields(
  crude: CrudeItem,
  keroEndPointC: number,
  knob: KnobItem
): FractionYieldResult {
  const { min, max } = knob.range;
  const clampedT = Math.max(min, Math.min(max, keroEndPointC));
  const edgeWarningSide =
    keroEndPointC <= min ? 'low' : keroEndPointC >= max ? 'high' : null;

  const cumGas = cumulativeYield(crude.cuts, knob.gas_end_c);
  const cumNaphtha = cumulativeYield(crude.cuts, knob.naphtha_end_c);
  const cumKero = cumulativeYield(crude.cuts, clampedT);
  const cumAtm = cumulativeYield(crude.cuts, knob.atm_end_c);

  const gasLpgWt = round1(cumGas);
  const naphthaWt = round1(Math.max(0, cumNaphtha - cumGas));
  const keroJetWt = round1(Math.max(0, cumKero - cumNaphtha));
  const dieselWt = round1(Math.max(0, cumAtm - cumKero));
  const residueWt = round1(Math.max(0, 100 - cumAtm));

  return {
    gasLpgWt,
    naphthaWt,
    keroJetWt,
    dieselWt,
    residueWt,
    isAtRangeEdge: edgeWarningSide !== null,
    edgeWarningSide,
  };
}

/**
 * Section 8.4: Hydrotreating duty lookup from crude sulfur wt%.
 */
export function evaluateHydrotreatingLoad(
  sulfurWt: number,
  rules: RuleItem[]
): HdtLoadLevel {
  const sulfurRule = rules.find((r) => r.when.knob === 'crude_sulfur');
  const lowMax = sulfurRule?.sulfur_bands_wt?.low_max ?? 0.5;
  const medMax = sulfurRule?.sulfur_bands_wt?.medium_max ?? 1.8;

  if (sulfurWt <= lowMax) return 'low';
  if (sulfurWt <= medMax) return 'medium';
  return 'high';
}

/**
 * Section 8.3: Qualitative Tier 2 spec flag evaluation based on rules.yaml.
 */
export function evaluateSpecFlags(
  keroEndPointC: number,
  crude: CrudeItem,
  rules: RuleItem[]
): Record<string, SpecEvaluation> {
  const freezeRule = rules.find((r) => r.id === 'rule-freeze-endpoint');
  const flashRule = rules.find((r) => r.id === 'rule-flash-endpoint');
  const sulfurLoad = evaluateHydrotreatingLoad(crude.sulfur_wt, rules);

  // Freeze point (increases when kero cut end point rises)
  const freezeWarn = freezeRule?.thresholds?.warn_above_c ?? 250;
  const freezeFail = freezeRule?.thresholds?.fail_above_c ?? 265;
  let freezeStatus: SpecStatus = 'ok';
  if (keroEndPointC >= freezeFail) freezeStatus = 'fail';
  else if (keroEndPointC >= freezeWarn) freezeStatus = 'warn';

  // Flash point (decreases when kero cut end point drops)
  const flashWarn = flashRule?.thresholds?.warn_below_c ?? 220;
  const flashFail = flashRule?.thresholds?.fail_below_c ?? 210;
  let flashStatus: SpecStatus = 'ok';
  if (keroEndPointC <= flashFail) flashStatus = 'fail';
  else if (keroEndPointC <= flashWarn) flashStatus = 'warn';

  // Sulfur (relative HDT severity indicator)
  const sulfurStatus: SpecStatus =
    sulfurLoad === 'high' ? 'warn' : 'ok';

  return {
    'jet-freeze': {
      specId: 'jet-freeze',
      status: freezeStatus,
      ruleMessage: freezeRule?.message,
    },
    'jet-flash': {
      specId: 'jet-flash',
      status: flashStatus,
      ruleMessage: flashRule?.message,
    },
    'jet-sulfur': {
      specId: 'jet-sulfur',
      status: sulfurStatus,
    },
    'jet-water': {
      specId: 'jet-water',
      status: 'ok',
    },
    'jet-conductivity': {
      specId: 'jet-conductivity',
      status: 'ok',
    },
    'kero-flash': {
      specId: 'kero-flash',
      status: flashStatus,
      ruleMessage: flashRule?.message,
    },
    'kero-sulfur': {
      specId: 'kero-sulfur',
      status: sulfurStatus,
    },
    'diesel-sulfur': {
      specId: 'diesel-sulfur',
      status: sulfurStatus,
    },
  };
}

/**
 * Section 8.6: Conceptual economics direction (Jet vs Diesel).
 */
export function evaluateEconomicsDirection(
  spreadValue: number,
  config: EconomicsConfig
): EconomicsDirection {
  if (spreadValue >= config.thresholds.jet_bias_above) return 'jet';
  if (spreadValue <= config.thresholds.diesel_bias_below) return 'diesel';
  return 'balanced';
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export type AnalyticsEventName =
  | 'route_selected'
  | 'crude_changed'
  | 'slider_changed'
  | 'article_clicked'
  | 'tour_started'
  | 'tour_restarted'
  | 'tour_skipped';

export interface AnalyticsRecord {
  event: AnalyticsEventName;
  detail: Record<string, string | number>;
  ts: number;
}

const sessionEvents: AnalyticsRecord[] = [];

/**
 * Section 10: Cookie-free analytics event emission.
 */
export function trackEvent(
  event: AnalyticsEventName,
  detail: Record<string, string | number>
): void {
  const entry: AnalyticsRecord = { event, detail, ts: Date.now() };
  sessionEvents.push(entry);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('refinery:analytics', { detail: entry }));
  }
}

export function getSessionAnalytics(): readonly AnalyticsRecord[] {
  return sessionEvents;
}
