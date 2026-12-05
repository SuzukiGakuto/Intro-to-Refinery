import type {
  CrudeCut,
  CrudeItem,
  EconomicsConfig,
  KnobItem,
  RuleItem,
} from '../types/data';
import {
  cumulativeYieldAtTemp,
  evaluateDistillationModel,
  evaluateEconomicsSpreadModel,
  evaluateHydrotreatingDutyModel,
  evaluateSpecTrendModel,
  type EconomicsDirection,
  type FractionYieldResult,
  type HdtLoadLevel,
  type SpecEvaluation,
  type SpecStatus,
} from '../domain/engineering';

export type {
  EconomicsDirection,
  FractionYieldResult,
  HdtLoadLevel,
  SpecEvaluation,
  SpecStatus,
};

/**
 * Section 8.1: Piecewise linear interpolation of cumulative yield (wt%).
 * Out-of-range inputs clamp to endpoint values.
 */
export function cumulativeYield(cuts: CrudeCut[], t: number): number {
  return cumulativeYieldAtTemp(cuts, t);
}

/**
 * Section 8.1 & 8.2: Compute atmospheric distillation yields and residual load (wt%).
 */
export function calculateFractionYields(
  crude: CrudeItem,
  keroEndPointC: number,
  knob: KnobItem
): FractionYieldResult {
  const result = evaluateDistillationModel(crude, keroEndPointC, knob);
  if (result.ok) {
    return result.yields;
  }
  return {
    gasLpgWt: 0,
    naphthaWt: 0,
    keroJetWt: 0,
    dieselWt: 0,
    residueWt: 0,
    isAtRangeEdge: false,
    edgeWarningSide: null,
  };
}

/**
 * Section 8.4: Hydrotreating duty lookup from crude sulfur wt%.
 */
export function evaluateHydrotreatingLoad(
  sulfurWt: number | null | undefined,
  rules: RuleItem[]
): HdtLoadLevel {
  const duty = evaluateHydrotreatingDutyModel(sulfurWt, rules);
  return duty.load ?? 'medium';
}

/**
 * Section 8.3: Qualitative Tier 2 spec flag evaluation based on rules.yaml.
 */
export function evaluateSpecFlags(
  keroEndPointC: number,
  crude: CrudeItem,
  rules: RuleItem[]
): Record<string, SpecEvaluation> {
  return evaluateSpecTrendModel(keroEndPointC, crude, rules).evaluations;
}

/**
 * Section 8.6: Conceptual economics direction (Jet vs Diesel).
 */
export function evaluateEconomicsDirection(
  spreadValue: number,
  config: EconomicsConfig
): EconomicsDirection {
  return evaluateEconomicsSpreadModel(spreadValue, config).direction;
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
