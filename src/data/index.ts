import nodesRaw from '../../data/nodes.yaml';
import edgesRaw from '../../data/edges.yaml';
import productsRaw from '../../data/products.yaml';
import specsRaw from '../../data/specs.yaml';
import wtiLightRaw from '../../data/crudes/wti-light.yaml';
import tapisRaw from '../../data/crudes/tapis.yaml';
import arabLightRaw from '../../data/crudes/arab-light.yaml';
import arabHeavyRaw from '../../data/crudes/arab-heavy.yaml';
import knobsRaw from '../../data/knobs.yaml';
import rulesRaw from '../../data/rules.yaml';
import conceptsRaw from '../../data/concepts.yaml';
import articlesRaw from '../../data/articles.yaml';
import referencesRaw from '../../data/references.yaml';
import glossaryRaw from '../../data/glossary.yaml';
import constraintsRaw from '../../data/constraints.yaml';
import economicsRaw from '../../data/economics.yaml';
import scenariosRaw from '../../data/scenarios.yaml';
import quizzesRaw from '../../data/quizzes.yaml';
import i18nJaRaw from '../../data/i18n/ja.yaml';
import i18nEnRaw from '../../data/i18n/en.yaml';

import type {
  ArticleItem,
  ConceptItem,
  ConstraintItem,
  CrudeItem,
  EconomicsConfig,
  EdgeItem,
  GlossaryItem,
  I18nStrings,
  KnobItem,
  Lang,
  LocalizedText,
  NodeItem,
  ProductItem,
  PublicationInfo,
  QuizItem,
  ReferenceItem,
  RuleItem,
  ScenarioItem,
  SpecItem,
} from '../types/data';

export const nodes = (nodesRaw as unknown as { nodes: NodeItem[] }).nodes;
export const edges = (edgesRaw as unknown as { edges: EdgeItem[] }).edges;
export const products = (productsRaw as unknown as { products: ProductItem[] }).products;
export const specs = (specsRaw as unknown as { specs: SpecItem[] }).specs;
export const crudes: CrudeItem[] = [
  ...((wtiLightRaw as unknown as { crudes: CrudeItem[] }).crudes ?? []),
  ...((tapisRaw as unknown as { crudes: CrudeItem[] }).crudes ?? []),
  ...((arabLightRaw as unknown as { crudes: CrudeItem[] }).crudes ?? []),
  ...((arabHeavyRaw as unknown as { crudes: CrudeItem[] }).crudes ?? []),
];
export const knobs = (knobsRaw as unknown as { knobs: KnobItem[] }).knobs;
export const rules = (rulesRaw as unknown as { rules: RuleItem[] }).rules;
export const concepts = (conceptsRaw as unknown as { concepts: ConceptItem[] }).concepts;
const parsedArticlesDoc = articlesRaw as unknown as {
  publication?: PublicationInfo;
  articles: ArticleItem[];
};
export const articles = parsedArticlesDoc.articles;

function derivePublicationUrl(items: ArticleItem[]): string {
  const firstPublished = items.find((a) => a.status === 'published' && a.url);
  if (!firstPublished?.url) return '';
  try {
    const parsed = new URL(firstPublished.url);
    const authorSlug = parsed.pathname.split('/').filter(Boolean)[0];
    return authorSlug ? `${parsed.origin}/${authorSlug}` : parsed.origin;
  } catch {
    return '';
  }
}

export const publication: PublicationInfo = parsedArticlesDoc.publication ?? {
  url: derivePublicationUrl(articles),
  author: { ja: 'Oil-kun', en: 'Oil-kun' },
  bio: { ja: '', en: '' },
};
export const references = (referencesRaw as unknown as { references: ReferenceItem[] }).references;
export const glossary = (glossaryRaw as unknown as { glossary: GlossaryItem[] }).glossary;
export const constraints = (constraintsRaw as unknown as { constraints: ConstraintItem[] }).constraints;
export const economics = (economicsRaw as unknown as { economics: EconomicsConfig }).economics;
export const scenarios = (scenariosRaw as unknown as { scenarios: ScenarioItem[] }).scenarios;
export const quizzes = (quizzesRaw as unknown as { quizzes: QuizItem[] }).quizzes;

export const i18nByLang: Record<Lang, I18nStrings> = {
  ja: i18nJaRaw as unknown as I18nStrings,
  en: i18nEnRaw as unknown as I18nStrings,
};

export function pickText(text: LocalizedText | undefined, lang: Lang): string {
  if (!text) return '';
  if (lang === 'en' && text.en) return text.en;
  return text.ja;
}

export function formatText(template: string, vars: Record<string, string | number>): string {
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}

export function getNodeById(id: string): NodeItem | undefined {
  return nodes.find((n) => n.id === id);
}

export function getProductById(id: string): ProductItem | undefined {
  return products.find((p) => p.id === id);
}

export function getCrudeById(id: string): CrudeItem | undefined {
  return crudes.find((c) => c.id === id);
}

export function getConceptById(id: string): ConceptItem | undefined {
  return concepts.find((c) => c.id === id);
}

export function getArticleById(id: string): ArticleItem | undefined {
  return articles.find((a) => a.id === id);
}

export function getReferenceById(id: string): ReferenceItem | undefined {
  return references.find((r) => r.id === id);
}

export function getSpecsForProduct(productId: string): SpecItem[] {
  return specs.filter((s) => s.product === productId);
}

export function getQuizzesForNode(nodeId: string): QuizItem[] {
  return quizzes.filter((q) => q.node === nodeId);
}

export function getLatestUpdatedDate(): string {
  const dates = [
    ...nodes.map((n) => n.updated),
    ...products.map((p) => p.updated),
    ...concepts.map((c) => c.updated),
  ].filter(Boolean);
  return dates.sort().at(-1) ?? '2026-11-28';
}
