import type {
  CrudeItem,
  EconomicsConfig,
  EvidenceClassification,
  LocalizedText,
  ModelClassification,
  RuleItem,
} from '../../types/data';

export type SpecStatus = 'ok' | 'warn' | 'fail';
export type HdtLoadLevel = 'low' | 'medium' | 'high';
export type EconomicsDirection = 'jet' | 'balanced' | 'diesel';

export interface SpecEvaluation {
  specId: string;
  status: SpecStatus;
  evidenceClassification: EvidenceClassification;
  ruleMessage?: LocalizedText;
}

export interface HdtDutyModelResult {
  ok: boolean;
  load: HdtLoadLevel | null;
  error?: string;
  modelClassification: ModelClassification;
  evidenceClassification: EvidenceClassification;
}

export interface SpecTrendModelResult {
  evaluations: Record<string, SpecEvaluation>;
  modelClassification: ModelClassification;
  evidenceClassification: EvidenceClassification;
  assumptions: LocalizedText[];
}

export function evaluateHydrotreatingDutyModel(
  sulfurWt: number | null | undefined,
  rules: RuleItem[]
): HdtDutyModelResult {
  if (typeof sulfurWt !== 'number' || !Number.isFinite(sulfurWt) || sulfurWt < 0) {
    return {
      ok: false,
      load: null,
      error: 'Crude sulfur (mass%) is missing or invalid; missing sulfur cannot be defaulted to 0.',
      modelClassification: 'qualitative_relationship',
      evidenceClassification: 'qualitative_trend',
    };
  }
  const sulfurRule = rules.find((r) => r.when.knob === 'crude_sulfur');
  const lowMax = sulfurRule?.sulfur_bands_wt?.low_max ?? 0.5;
  const medMax = sulfurRule?.sulfur_bands_wt?.medium_max ?? 1.8;

  const load: HdtLoadLevel =
    sulfurWt <= lowMax ? 'low' : sulfurWt <= medMax ? 'medium' : 'high';

  return {
    ok: true,
    load,
    modelClassification: 'qualitative_relationship',
    evidenceClassification: sulfurRule?.evidence_classification ?? 'qualitative_trend',
  };
}

export function evaluateSpecTrendModel(
  keroEndPointC: number,
  crude: CrudeItem,
  rules: RuleItem[]
): SpecTrendModelResult {
  const freezeRule = rules.find((r) => r.id === 'rule-freeze-endpoint');
  const flashRule = rules.find((r) => r.id === 'rule-flash-endpoint');
  const sulfurDuty = evaluateHydrotreatingDutyModel(crude.sulfur_wt, rules);

  const safeKero = Number.isFinite(keroEndPointC) ? keroEndPointC : 240;

  const freezeWarn = freezeRule?.thresholds?.warn_above_c ?? 250;
  const freezeFail = freezeRule?.thresholds?.fail_above_c ?? 265;
  let freezeStatus: SpecStatus = 'ok';
  if (safeKero >= freezeFail) freezeStatus = 'fail';
  else if (safeKero >= freezeWarn) freezeStatus = 'warn';

  const flashWarn = flashRule?.thresholds?.warn_below_c ?? 220;
  const flashFail = flashRule?.thresholds?.fail_below_c ?? 210;
  let flashStatus: SpecStatus = 'ok';
  if (safeKero <= flashFail) flashStatus = 'fail';
  else if (safeKero <= flashWarn) flashStatus = 'warn';

  const sulfurStatus: SpecStatus =
    sulfurDuty.load === 'high' ? 'warn' : 'ok';

  return {
    modelClassification: 'qualitative_relationship',
    evidenceClassification: 'qualitative_trend',
    assumptions: [
      {
        ja: 'カット温度と硫黄分に応じた教育用の定性傾向（仮ルール）であり、製品試験・規格合否の計算ではありません。',
        en: 'Qualitative educational trend flags based on cut temperature and crude sulfur duty; not actual specification compliance testing.',
      },
    ],
    evaluations: {
      'jet-freeze': {
        specId: 'jet-freeze',
        status: freezeStatus,
        evidenceClassification: 'qualitative_trend',
        ruleMessage: freezeRule?.message,
      },
      'jet-flash': {
        specId: 'jet-flash',
        status: flashStatus,
        evidenceClassification: 'qualitative_trend',
        ruleMessage: flashRule?.message,
      },
      'jet-sulfur': {
        specId: 'jet-sulfur',
        status: sulfurStatus,
        evidenceClassification: 'qualitative_trend',
      },
      'jet-water': {
        specId: 'jet-water',
        status: 'ok',
        evidenceClassification: 'qualitative_trend',
      },
      'jet-conductivity': {
        specId: 'jet-conductivity',
        status: 'ok',
        evidenceClassification: 'qualitative_trend',
      },
      'kero-flash': {
        specId: 'kero-flash',
        status: flashStatus,
        evidenceClassification: 'qualitative_trend',
        ruleMessage: flashRule?.message,
      },
      'kero-sulfur': {
        specId: 'kero-sulfur',
        status: sulfurStatus,
        evidenceClassification: 'qualitative_trend',
      },
      'diesel-sulfur': {
        specId: 'diesel-sulfur',
        status: sulfurStatus,
        evidenceClassification: 'qualitative_trend',
      },
    },
  };
}

export function evaluateEconomicsSpreadModel(
  spreadValue: number,
  config: EconomicsConfig
): {
  direction: EconomicsDirection;
  modelClassification: ModelClassification;
  evidenceClassification: EvidenceClassification;
} {
  const safeVal = Number.isFinite(spreadValue) ? spreadValue : config.slider.default;
  const direction: EconomicsDirection =
    safeVal >= config.thresholds.jet_bias_above
      ? 'jet'
      : safeVal <= config.thresholds.diesel_bias_below
        ? 'diesel'
        : 'balanced';

  return {
    direction,
    modelClassification: config.model_classification ?? 'illustrative_conceptual_model',
    evidenceClassification: config.evidence_classification ?? 'qualitative_trend',
  };
}
