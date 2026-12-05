import type {
  CrudeItem,
  EvidenceClassification,
  Lang,
  LocalizedText,
  ModelClassification,
  ReferenceItem,
  SpecItem,
} from '../../types/data';

export type TierLevel = 1 | 2 | 3;

export interface ClassificationMeta {
  id: EvidenceClassification;
  label: LocalizedText;
  description: LocalizedText;
  tone: 'emerald' | 'sky' | 'amber' | 'slate' | 'rose';
}

export const EVIDENCE_CLASSIFICATIONS: Record<EvidenceClassification, ClassificationMeta> = {
  source_backed: {
    id: 'source_backed',
    label: {
      ja: '1. 出典に基づく実測・規格値',
      en: '1. Source-Backed Measurement / Spec',
    },
    description: {
      ja: '公開規格（JIS / ASTM / Def Stan 等）または原典アッセイに直接裏付けられた数値です。',
      en: 'Backed directly by a public specification standard or verified primary crude assay.',
    },
    tone: 'emerald',
  },
  literature_relationship: {
    id: 'literature_relationship',
    label: {
      ja: '2. 技術文献に基づく工学的関係',
      en: '2. Authoritative Literature Relationship',
    },
    description: {
      ja: '製油技術書や公開教材等の一般的な工学的関係に基づく表現です。',
      en: 'Grounded in established process engineering relationships from technical literature.',
    },
    tone: 'sky',
  },
  educational_estimate: {
    id: 'educational_estimate',
    label: {
      ja: '3. 簡略化された教育用概算',
      en: '3. Simplified Educational Estimate',
    },
    description: {
      ja: '学習モデル用に線形補間や典型レンジ等で簡略化した概算値です。',
      en: 'Simplified educational estimate (e.g., linear cut interpolation or benchmark range).',
    },
    tone: 'amber',
  },
  qualitative_trend: {
    id: 'qualitative_trend',
    label: {
      ja: '4. 定性的な概念傾向',
      en: '4. Qualitative Conceptual Trend',
    },
    description: {
      ja: '方向性や負荷の大小のみを示す教育用の定性ルールで、実測判定ではありません。',
      en: 'Directional educational trend rule only; not a laboratory compliance test.',
    },
    tone: 'slate',
  },
  unverified: {
    id: 'unverified',
    label: {
      ja: '5. 未検証・不完全な情報',
      en: '5. Unverified / Incomplete Data',
    },
    description: {
      ja: '原典ファイル照合前・単一規格未確定・またはデータ欠損のため未検証として扱っています。',
      en: 'Primary source not yet verified, grade-dependent without a single limit, or incomplete.',
    },
    tone: 'rose',
  },
};

export const MODEL_CLASSIFICATIONS: Record<
  ModelClassification,
  { id: ModelClassification; label: LocalizedText; description: LocalizedText }
> = {
  source_backed_calculation: {
    id: 'source_backed_calculation',
    label: {
      ja: '原典根拠に基づく計算',
      en: 'Source-Backed Calculation',
    },
    description: {
      ja: '照合済み原典データと定義済み単位換算式のみを用いた決定論的計算です。',
      en: 'Deterministic calculation over verified primary data and exact unit definitions.',
    },
  },
  simplified_engineering_calculation: {
    id: 'simplified_engineering_calculation',
    label: {
      ja: '簡易工学モデル計算',
      en: 'Simplified Engineering Calculation',
    },
    description: {
      ja: '限定された代表カット点の区間線形補間など、単純化を伴う工学モデルです。',
      en: 'Simplified engineering calculation (e.g., piecewise linear interpolation across sparse cuts).',
    },
  },
  qualitative_relationship: {
    id: 'qualitative_relationship',
    label: {
      ja: '定性的な傾向関係',
      en: 'Qualitative Relationship',
    },
    description: {
      ja: 'カット温度や硫黄分に応じた運転負荷・規格余裕の傾向のみを示します。',
      en: 'Qualitative directional relationship showing property or unit duty trends.',
    },
  },
  illustrative_conceptual_model: {
    id: 'illustrative_conceptual_model',
    label: {
      ja: '概念説明用イラストモデル',
      en: 'Illustrative Conceptual Model',
    },
    description: {
      ja: '未照合ベンチマーク値や仮想スプレッドを用いた教育用概念モデルです。設計・運転判断には使えません。',
      en: 'Illustrative educational model using unverified benchmarks or conceptual spreads.',
    },
  },
};

export interface ProvenanceDisplayData {
  tier?: TierLevel;
  evidenceClassification: EvidenceClassification;
  modelClassification?: ModelClassification;
  sourceId: string;
  sourceTitle: string;
  publisher?: string;
  checkedDate: string;
  sourceVerified: boolean;
  measurementMethod?: string;
  measurementBasis?: string;
  referenceCondition?: string;
  grade?: string;
  assumptions?: LocalizedText;
}

export function resolveCrudeEvidenceClassification(crude: CrudeItem): EvidenceClassification {
  if (!crude.provenance?.source_verified || crude.tier !== 1) {
    return crude.evidence_classification === 'educational_estimate' && !crude.provenance?.source_verified
      ? 'unverified'
      : crude.evidence_classification ?? 'unverified';
  }
  return crude.evidence_classification ?? 'source_backed';
}

export function resolveSpecEvidenceClassification(spec: SpecItem): EvidenceClassification {
  const hasTodo =
    spec.limit.value === 'TODO' ||
    spec.reference_standard?.name === 'TODO' ||
    spec.reference_standard?.url === 'TODO';
  if (hasTodo) {
    return spec.evidence_classification === 'qualitative_trend'
      ? 'qualitative_trend'
      : 'unverified';
  }
  return spec.evidence_classification ?? 'source_backed';
}

export function buildCrudeProvenanceDisplay(
  crude: CrudeItem,
  reference?: ReferenceItem
): ProvenanceDisplayData {
  const isVerified = Boolean(crude.provenance?.source_verified);
  const basisLabel = crude.provenance
    ? `${crude.provenance.basis} · ${crude.provenance.cut_definition}`
    : crude.sulfur_basis ?? 'wt%';

  return {
    tier: crude.tier,
    evidenceClassification: resolveCrudeEvidenceClassification(crude),
    modelClassification: isVerified
      ? 'simplified_engineering_calculation'
      : 'illustrative_conceptual_model',
    sourceId: crude.source,
    sourceTitle: reference?.title ?? crude.source,
    publisher: reference?.publisher,
    checkedDate: crude.checked,
    sourceVerified: isVerified,
    measurementMethod: crude.provenance?.distillation_method ?? 'Conceptual TBP',
    measurementBasis: basisLabel,
    referenceCondition: crude.provenance?.pressure_basis,
    assumptions: crude.provenance?.educational_assumptions,
  };
}

export function pickClassificationLabel(
  classification: EvidenceClassification,
  lang: Lang
): string {
  const meta = EVIDENCE_CLASSIFICATIONS[classification];
  return lang === 'en' && meta.label.en ? meta.label.en : meta.label.ja;
}

export function pickModelClassificationLabel(
  modelClass: ModelClassification,
  lang: Lang
): string {
  const meta = MODEL_CLASSIFICATIONS[modelClass];
  return lang === 'en' && meta.label.en ? meta.label.en : meta.label.ja;
}
