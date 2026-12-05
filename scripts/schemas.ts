import { z } from 'zod';
import { I18nUiSchema } from './i18nSchema';

const LocalizedTextSchema = z.object({
  ja: z.string().min(1),
  en: z.string().optional(),
});

const RoleIdSchema = z.enum([
  'separate',
  'treat',
  'convert',
  'blend',
  'logistics',
  'utility',
]);

const VerificationStatusSchema = z.enum(['verified', 'draft']);
const TierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const EvidenceClassificationSchema = z.enum([
  'source_backed',
  'literature_relationship',
  'educational_estimate',
  'qualitative_trend',
  'unverified',
]);
const ModelClassificationSchema = z.enum([
  'source_backed_calculation',
  'simplified_engineering_calculation',
  'qualitative_relationship',
  'illustrative_conceptual_model',
]);

export const NodeItemSchema = z.object({
  id: z.string().min(1),
  layer: z.enum(['L0', 'L1', 'L2', 'L3']),
  category: z.string().optional(),
  role: RoleIdSchema,
  optional: z.boolean(),
  name: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  why_needed: LocalizedTextSchema.optional(),
  control_points: LocalizedTextSchema.optional(),
  engineer_note: LocalizedTextSchema.optional(),
  troubles: LocalizedTextSchema.optional(),
  economics_constraint: LocalizedTextSchema.optional(),
  d_hook: z.enum(['D1', 'D2', 'D3', 'D4']).optional(),
  inputs: z.array(z.string()).optional(),
  outputs: z.array(z.string()).optional(),
  children: z.array(z.string()).optional(),
  concepts: z.array(z.string()).optional(),
  articles: z.array(z.string()).optional(),
  symbolId: z.string().optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  status: VerificationStatusSchema.optional(),
  verified_on: z.string().nullable().optional(),
  updated: z.string().min(1),
});

export const EdgeItemSchema = z.object({
  id: z.string().min(1),
  layer: z.enum(['L0', 'L1', 'L2', 'L3']),
  from: z.string().min(1),
  to: z.string().min(1),
  stream: z.string().optional(),
  optional: z.boolean().optional(),
});

export const ProductItemSchema = z.object({
  id: z.string().min(1),
  name: LocalizedTextSchema,
  color_token: z.enum(['teal', 'amber', 'rose', 'emerald', 'slate', 'indigo', 'sky']),
  route: z.array(z.string().min(1)).min(1),
  optional_steps: z.array(z.string()).optional(),
  blend_sources: z.array(z.string()).optional(),
  note: LocalizedTextSchema.optional(),
  checks: z.array(z.string()),
  status: VerificationStatusSchema.optional(),
  verified_on: z.string().nullable().optional(),
  updated: z.string().min(1),
});

export const SpecItemSchema = z.object({
  id: z.string().min(1),
  product: z.string().min(1),
  property: z.string().min(1),
  label: LocalizedTextSchema.optional(),
  grade: z.string().optional(),
  limit: z.object({
    type: z.enum(['max', 'min', 'range', 'grade_dependent']),
    value: z.union([z.number(), z.string()]),
    unit: z.string(),
  }),
  reference_standard: z
    .object({
      name: z.string(),
      url: z.string().optional(),
    })
    .optional(),
  test_method: z.string().optional(),
  measurement_basis: z.string().optional(),
  reference_condition: z.string().optional(),
  evidence_classification: EvidenceClassificationSchema.optional(),
  educational_note: LocalizedTextSchema.optional(),
  source: z.string().min(1),
  checked: z.string().min(1),
});

export const CrudeItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  name_ja: z.string().optional(),
  origin: LocalizedTextSchema.optional(),
  category: LocalizedTextSchema.optional(),
  api: z.number().nullable(),
  api_basis: z.string().optional(),
  sulfur_wt: z.number().nonnegative().nullable(),
  sulfur_basis: z.string().optional(),
  density_kg_m3: z
    .object({
      value: z.number().nullable(),
      unit: z.literal('kg/m³'),
      temperature_c: z.number(),
      method: z.string().optional(),
    })
    .nullable()
    .optional(),
  viscosity: z
    .object({
      value: z.number().nullable(),
      unit: z.enum(['mm²/s', 'cSt']),
      temperature_c: z.number(),
      method: z.string().optional(),
    })
    .nullable()
    .optional(),
  tan_mg_koh_g: z
    .object({
      value: z.number().nullable(),
      unit: z.literal('mg KOH/g'),
      method: z.string().optional(),
    })
    .nullable()
    .optional(),
  tier: TierSchema,
  evidence_classification: EvidenceClassificationSchema.optional(),
  source: z.string().min(1),
  checked: z.string().min(1),
  provenance: z
    .object({
      source_verified: z.boolean(),
      file_name: z.string(),
      sha256: z.string(),
      acquired_date: z.string(),
      residue_cut_c: z.number(),
      cut_definition: z.string().min(1),
      basis: z.enum(['wt%', 'vol%']),
      distillation_method: z.string().optional(),
      pressure_basis: z.string().optional(),
      educational_assumptions: LocalizedTextSchema.optional(),
      source_url: z.string(),
    })
    .optional(),
  notes: LocalizedTextSchema.optional(),
  cuts: z
    .array(
      z.object({
        end_c: z.number(),
        cum_wt: z.number().min(0).max(100),
      })
    )
    .min(2),
});

export const KnobItemSchema = z.object({
  id: z.string().min(1),
  node: z.string().min(1),
  kind: z.enum(['slider', 'toggle', 'select']),
  label: LocalizedTextSchema.optional(),
  cut_note: LocalizedTextSchema.optional(),
  range: z.object({
    min: z.number(),
    max: z.number(),
    default: z.number(),
    step: z.number().positive(),
    unit: z.string().min(1),
  }),
  rationale_type: z.enum(['ui_display_range', 'literature']).optional(),
  range_rationale: z.union([z.string(), LocalizedTextSchema]).optional(),
  measurement_basis: z.string().optional(),
  evidence_classification: EvidenceClassificationSchema.optional(),
  model_classification: ModelClassificationSchema.optional(),
  naphtha_end_c: z.number(),
  atm_end_c: z.number(),
  gas_end_c: z.number(),
  tier: TierSchema,
  source: z.string().min(1),
  checked: z.string().min(1),
});

export const RuleItemSchema = z.object({
  id: z.string().min(1),
  when: z.object({
    knob: z.string().min(1),
    direction: z.enum(['up', 'down']),
  }),
  effect: z.object({
    output: z.string().min(1),
    direction: z.enum(['up', 'down']),
  }),
  thresholds: z
    .object({
      warn_above_c: z.number().optional(),
      fail_above_c: z.number().optional(),
      warn_below_c: z.number().optional(),
      fail_below_c: z.number().optional(),
    })
    .optional(),
  sulfur_bands_wt: z
    .object({
      low_max: z.number(),
      medium_max: z.number(),
    })
    .optional(),
  message: LocalizedTextSchema,
  rule_basis: z.enum(['educational_rule', 'actual_spec']).optional(),
  evidence_classification: EvidenceClassificationSchema.optional(),
  model_classification: ModelClassificationSchema.optional(),
  tier: TierSchema,
  source: z.string().min(1),
  checked: z.string().min(1),
});

export const ConceptItemSchema = z.object({
  id: z.string().min(1),
  layer: z.literal('L3'),
  name: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  mechanism: LocalizedTextSchema.optional(),
  key_point: LocalizedTextSchema.optional(),
  related_nodes: z.array(z.string()),
  articles: z.array(z.string()),
  updated: z.string().min(1),
});

export const ArticleItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.string().optional(),
  status: z.enum(['published', 'planned']),
  planned_day: z.number().optional(),
  nodes: z.array(z.string()),
});

export const PublicationInfoSchema = z.object({
  url: z.string().min(1),
  author: LocalizedTextSchema,
  bio: LocalizedTextSchema,
});

export const ReferenceItemSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['data', 'course', 'gov', 'standard', 'book']),
  title: z.string().min(1),
  lang: z.enum(['ja', 'en']),
  publisher: z.string().min(1),
  url: z.string().min(1),
  license: z.string().min(1),
  checked: z.string().min(1),
  publication_date: z.string().optional(),
  standard_code: z.string().optional(),
  standard_version: z.string().optional(),
  notes: z.string().optional(),
});

export const GlossaryItemSchema = z.object({
  id: z.string().min(1),
  term: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  related_nodes: z.array(z.string()),
});

export const ConstraintItemSchema = z.object({
  id: z.string().min(1),
  label: LocalizedTextSchema,
  affected_nodes: z.array(z.string()),
  chain_steps: z.object({
    ja: z.array(z.string()),
    en: z.array(z.string()),
  }),
  message: LocalizedTextSchema,
});

export const EconomicsConfigSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  disclaimer: LocalizedTextSchema,
  slider: z.object({
    min: z.number(),
    max: z.number(),
    default: z.number(),
    step: z.number().positive(),
    unit: LocalizedTextSchema,
  }),
  thresholds: z.object({
    jet_bias_above: z.number(),
    diesel_bias_below: z.number(),
  }),
  tier: TierSchema,
  evidence_classification: EvidenceClassificationSchema.optional(),
  model_classification: ModelClassificationSchema.optional(),
  source: z.string().min(1),
  checked: z.string().min(1),
});

export const ScenarioItemSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  affected_nodes: z.array(z.string()),
  affected_products: z.array(z.string()),
});

export const QuizItemSchema = z.object({
  id: z.string().min(1),
  node: z.string().min(1),
  question: LocalizedTextSchema,
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        text: LocalizedTextSchema,
        correct: z.boolean(),
      })
    )
    .min(2),
  explanation: LocalizedTextSchema,
});

export const I18nStringsSchema = z.object({
  site: z.object({
    title: z.string().min(1),
    subtitle: z.string().min(1),
    description: z.string().min(1),
    footer_disclaimer: z.string().min(1),
    typical_badge: z.string().min(1),
    updated_label: z.string().min(1),
    sources_link: z.string().min(1),
    about_link: z.string().min(1),
  }),
  nav: z.object({
    home: z.string().min(1),
    map: z.string().min(1),
    chain: z.string().min(1),
    crude: z.string().min(1),
    scenarios: z.string().min(1),
    articles: z.string().min(1),
    glossary: z.string().min(1),
    about: z.string().min(1),
    settings: z.string().min(1),
  }),
  breadcrumbs: z.object({
    l0: z.string().min(1),
    product: z.string().min(1),
    unit: z.string().min(1),
    inside: z.string().min(1),
    concept: z.string().min(1),
  }),
  layout: z.object({
    product_selector_heading: z.string().min(1),
    nav_heading: z.string().min(1),
    panel_heading: z.string().min(1),
    canvas_heading: z.string().min(1),
    skip_to_content: z.string().min(1),
    sheet_stages: z.object({
      peek: z.string().min(1),
      half: z.string().min(1),
      full: z.string().min(1),
    }),
  }),
  tiers: z.object({
    tier1: z.string().min(1),
    tier2: z.string().min(1),
    tier3: z.string().min(1),
  }),
  states: z.object({
    loading: z.string().min(1),
    missing_data: z.string().min(1),
    limit_warning: z.string().min(1),
    offline: z.string().min(1),
  }),
  roles: z.object({
    separate: z.string().min(1),
    treat: z.string().min(1),
    convert: z.string().min(1),
    blend: z.string().min(1),
    logistics: z.string().min(1),
    utility: z.string().min(1),
  }),
  spec_status: z.object({
    ok: z.string().min(1),
    warn: z.string().min(1),
    fail: z.string().min(1),
  }),
  hdt_load: z.object({
    low: z.string().min(1),
    medium: z.string().min(1),
    high: z.string().min(1),
  }),
  article_badges: z.object({
    published: z.string().min(1),
    planned: z.string().min(1),
  }),
  reference_types: z.object({
    data: z.string().min(1),
    course: z.string().min(1),
    gov: z.string().min(1),
    standard: z.string().min(1),
    book: z.string().min(1),
  }),
  verification_status: z.object({
    verified: z.string().min(1),
    draft: z.string().min(1),
  }),
  unverified_source_badge: z.string().min(1),
  grade_dependent: z.string().min(1),
  reference_standard_label: z.string().min(1),
  educational_rule_badge: z.string().min(1),
  educational_rule_tooltip: z.string().min(1),
  ui: I18nUiSchema,
});

export const DatasetSchema = z.object({
  nodes: z.array(NodeItemSchema),
  edges: z.array(EdgeItemSchema),
  products: z.array(ProductItemSchema),
  specs: z.array(SpecItemSchema),
  crudes: z.array(CrudeItemSchema),
  knobs: z.array(KnobItemSchema),
  rules: z.array(RuleItemSchema),
  concepts: z.array(ConceptItemSchema),
  publication: PublicationInfoSchema.optional(),
  articles: z.array(ArticleItemSchema),
  references: z.array(ReferenceItemSchema),
  glossary: z.array(GlossaryItemSchema),
  constraints: z.array(ConstraintItemSchema),
  economics: EconomicsConfigSchema,
  scenarios: z.array(ScenarioItemSchema),
  quizzes: z.array(QuizItemSchema),
  i18nJa: I18nStringsSchema,
  i18nEn: I18nStringsSchema,
});
