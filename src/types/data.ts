export type Lang = 'ja' | 'en';

export type LayerId = 'L0' | 'L1' | 'L2' | 'L3';

export type VerificationStatus = 'verified' | 'draft';

export type RoleId =
  | 'separate'
  | 'treat'
  | 'convert'
  | 'blend'
  | 'logistics'
  | 'utility';

export interface LocalizedText {
  ja: string;
  en?: string;
}

export interface NodeItem {
  id: string;
  layer: LayerId;
  category?: string;
  role: RoleId;
  optional: boolean;
  name: LocalizedText;
  summary: LocalizedText;
  why_needed?: LocalizedText;
  control_points?: LocalizedText;
  engineer_note?: LocalizedText;
  troubles?: LocalizedText;
  economics_constraint?: LocalizedText;
  d_hook?: 'D1' | 'D2' | 'D3' | 'D4';
  inputs?: string[];
  outputs?: string[];
  children?: string[];
  concepts?: string[];
  articles?: string[];
  symbolId?: string;
  position?: { x: number; y: number };
  status?: VerificationStatus;
  verified_on?: string | null;
  updated: string;
}

export interface EdgeItem {
  id: string;
  layer: LayerId;
  from: string;
  to: string;
  stream?: string;
  optional?: boolean;
}

export type ProductColorToken =
  | 'teal'
  | 'amber'
  | 'rose'
  | 'emerald'
  | 'slate'
  | 'indigo'
  | 'sky';

export interface ProductItem {
  id: string;
  name: LocalizedText;
  color_token: ProductColorToken;
  route: string[];
  optional_steps?: string[];
  blend_sources?: string[];
  note?: LocalizedText;
  checks: string[];
  status?: VerificationStatus;
  verified_on?: string | null;
  updated: string;
}

export type NumericOrTodo = number | string;

export interface SpecLimit {
  type: 'max' | 'min' | 'range' | 'grade_dependent';
  value: NumericOrTodo;
  unit: string;
}

export interface SpecReferenceStandard {
  name: string;
  url?: string;
}

export interface SpecItem {
  id: string;
  product: string;
  property: string;
  label?: LocalizedText;
  limit: SpecLimit;
  reference_standard?: SpecReferenceStandard;
  source: string;
  checked: string;
}

export interface CrudeCut {
  end_c: number;
  cum_wt: number;
}

export interface CrudeProvenance {
  source_verified: boolean;
  file_name: string;
  sha256: string;
  acquired_date: string;
  residue_cut_c: number;
  cut_definition: string;
  basis: 'wt%' | 'vol%';
  source_url: string;
}

export interface CrudeItem {
  id: string;
  name: string;
  name_ja?: string;
  category?: LocalizedText;
  api: number;
  sulfur_wt: number;
  tier: 1 | 2 | 3;
  source: string;
  checked: string;
  provenance?: CrudeProvenance;
  notes?: LocalizedText;
  cuts: CrudeCut[];
}

export interface KnobRange {
  min: number;
  max: number;
  default: number;
  step: number;
  unit: string;
}

export interface KnobItem {
  id: string;
  node: string;
  kind: 'slider' | 'toggle' | 'select';
  label?: LocalizedText;
  cut_note?: LocalizedText;
  range: KnobRange;
  rationale_type?: 'ui_display_range' | 'literature';
  range_rationale?: string | LocalizedText;
  naphtha_end_c: number;
  atm_end_c: number;
  gas_end_c: number;
  tier: 1 | 2 | 3;
  source: string;
  checked: string;
}

export interface RuleItem {
  id: string;
  when: {
    knob: string;
    direction: 'up' | 'down';
  };
  effect: {
    output: string;
    direction: 'up' | 'down';
  };
  thresholds?: {
    warn_above_c?: number;
    fail_above_c?: number;
    warn_below_c?: number;
    fail_below_c?: number;
  };
  sulfur_bands_wt?: {
    low_max: number;
    medium_max: number;
  };
  message: LocalizedText;
  rule_basis?: 'educational_rule' | 'actual_spec';
  tier: 1 | 2 | 3;
  source: string;
  checked: string;
}

export interface ConceptItem {
  id: string;
  layer: 'L3';
  name: LocalizedText;
  summary: LocalizedText;
  mechanism?: LocalizedText;
  key_point?: LocalizedText;
  related_nodes: string[];
  articles: string[];
  updated: string;
}

export interface ArticleItem {
  id: string;
  title: string;
  url?: string;
  status: 'published' | 'planned';
  planned_day?: number;
  nodes: string[];
}

export interface ReferenceItem {
  id: string;
  type: 'data' | 'course' | 'gov' | 'standard' | 'book';
  title: string;
  lang: 'ja' | 'en';
  publisher: string;
  url: string;
  license: string;
  checked: string;
}

export interface GlossaryItem {
  id: string;
  term: LocalizedText;
  summary: LocalizedText;
  related_nodes: string[];
}

export interface ConstraintItem {
  id: string;
  label: LocalizedText;
  affected_nodes: string[];
  chain_steps: {
    ja: string[];
    en: string[];
  };
  message: LocalizedText;
}

export interface EconomicsConfig {
  id: string;
  title: LocalizedText;
  disclaimer: LocalizedText;
  slider: {
    min: number;
    max: number;
    default: number;
    step: number;
    unit: LocalizedText;
  };
  thresholds: {
    jet_bias_above: number;
    diesel_bias_below: number;
  };
  tier: 1 | 2 | 3;
  source: string;
  checked: string;
}

export interface ScenarioItem {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  affected_nodes: string[];
  affected_products: string[];
}

export interface QuizItem {
  id: string;
  node: string;
  question: LocalizedText;
  options: Array<{
    id: string;
    text: LocalizedText;
    correct: boolean;
  }>;
  explanation: LocalizedText;
}

export interface I18nStrings {
  site: {
    title: string;
    subtitle: string;
    footer_disclaimer: string;
    typical_badge: string;
    updated_label: string;
    sources_link: string;
  };
  nav: {
    home: string;
    map: string;
    chain: string;
    crude: string;
    articles: string;
    glossary: string;
    settings: string;
  };
  breadcrumbs: {
    l0: string;
    product: string;
    unit: string;
    inside: string;
    concept: string;
  };
  layout: {
    product_selector_heading: string;
    nav_heading: string;
    panel_heading: string;
    canvas_heading: string;
    skip_to_content: string;
    sheet_stages: {
      peek: string;
      half: string;
      full: string;
    };
  };
  tiers: {
    tier1: string;
    tier2: string;
    tier3: string;
  };
  states: {
    loading: string;
    missing_data: string;
    limit_warning: string;
    offline: string;
  };
  roles: Record<RoleId, string>;
  spec_status: {
    ok: string;
    warn: string;
    fail: string;
  };
  hdt_load: {
    low: string;
    medium: string;
    high: string;
  };
  article_badges: {
    published: string;
    planned: string;
  };
  reference_types: {
    data: string;
    course: string;
    gov: string;
    standard: string;
    book: string;
  };
  verification_status: {
    verified: string;
    draft: string;
  };
  unverified_source_badge: string;
  grade_dependent: string;
  reference_standard_label: string;
  educational_rule_badge: string;
  educational_rule_tooltip: string;
}

export type PageSectionId = 'hero' | 'map' | 'toolbar';

export type UnitDetailSectionKey =
  | 'why_needed'
  | 'control_points'
  | 'troubles'
  | 'economics_constraint'
  | 'engineer_note';

export interface SectionOverride {
  title?: LocalizedText;
  description?: LocalizedText;
  visible?: boolean;
}

export interface GridCell {
  col: number;
  row: number;
}

export interface EditorOverrides {
  sections: Partial<Record<PageSectionId, SectionOverride>>;
  sectionOrder?: PageSectionId[];
  unitSectionOrder?: UnitDetailSectionKey[];
  unitSectionTitles?: Partial<Record<UnitDetailSectionKey, LocalizedText>>;
  unitPositions: Record<string, { x: number; y: number }>;
  unitSymbols: Record<string, string>;
  updatedNodes: Record<string, Partial<NodeItem>>;
  addedNodes: NodeItem[];
  deletedNodeIds: string[];
  addedEdges: EdgeItem[];
  deletedEdgeIds: string[];
  updatedProducts: Record<string, Partial<ProductItem>>;
  updatedConcepts: Record<string, Partial<ConceptItem>>;
  updatedAt?: string;
}
