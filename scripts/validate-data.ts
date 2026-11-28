import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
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
  NodeItem,
  ProductItem,
  QuizItem,
  ReferenceItem,
  RuleItem,
  ScenarioItem,
  SpecItem,
} from '../src/types/data';

export interface Dataset {
  nodes: NodeItem[];
  edges: EdgeItem[];
  products: ProductItem[];
  specs: SpecItem[];
  crudes: CrudeItem[];
  knobs: KnobItem[];
  rules: RuleItem[];
  concepts: ConceptItem[];
  articles: ArticleItem[];
  references: ReferenceItem[];
  glossary: GlossaryItem[];
  constraints: ConstraintItem[];
  economics: EconomicsConfig;
  scenarios: ScenarioItem[];
  quizzes: QuizItem[];
  i18nJa: I18nStrings;
  i18nEn: I18nStrings;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  todos: string[];
}

function readYamlFile<T>(filePath: string): T {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Required data file is missing: ${filePath}`);
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  return parse(raw) as T;
}

export function loadDatasetFromDir(dataDir: string): Dataset {
  const nodesDoc = readYamlFile<{ nodes?: NodeItem[] }>(path.join(dataDir, 'nodes.yaml'));
  const edgesDoc = readYamlFile<{ edges?: EdgeItem[] }>(path.join(dataDir, 'edges.yaml'));
  const productsDoc = readYamlFile<{ products?: ProductItem[] }>(path.join(dataDir, 'products.yaml'));
  const specsDoc = readYamlFile<{ specs?: SpecItem[] }>(path.join(dataDir, 'specs.yaml'));
  const knobsDoc = readYamlFile<{ knobs?: KnobItem[] }>(path.join(dataDir, 'knobs.yaml'));
  const rulesDoc = readYamlFile<{ rules?: RuleItem[] }>(path.join(dataDir, 'rules.yaml'));
  const conceptsDoc = readYamlFile<{ concepts?: ConceptItem[] }>(path.join(dataDir, 'concepts.yaml'));
  const articlesDoc = readYamlFile<{ articles?: ArticleItem[] }>(path.join(dataDir, 'articles.yaml'));
  const referencesDoc = readYamlFile<{ references?: ReferenceItem[] }>(path.join(dataDir, 'references.yaml'));
  const glossaryDoc = readYamlFile<{ glossary?: GlossaryItem[] }>(path.join(dataDir, 'glossary.yaml'));
  const constraintsDoc = readYamlFile<{ constraints?: ConstraintItem[] }>(path.join(dataDir, 'constraints.yaml'));
  const economicsDoc = readYamlFile<{ economics: EconomicsConfig }>(path.join(dataDir, 'economics.yaml'));
  const scenariosDoc = readYamlFile<{ scenarios?: ScenarioItem[] }>(path.join(dataDir, 'scenarios.yaml'));
  const quizzesDoc = readYamlFile<{ quizzes?: QuizItem[] }>(path.join(dataDir, 'quizzes.yaml'));
  const i18nJa = readYamlFile<I18nStrings>(path.join(dataDir, 'i18n', 'ja.yaml'));
  const i18nEn = readYamlFile<I18nStrings>(path.join(dataDir, 'i18n', 'en.yaml'));

  const crudesDir = path.join(dataDir, 'crudes');
  const crudes: CrudeItem[] = [];
  if (fs.existsSync(crudesDir)) {
    const crudeFiles = fs
      .readdirSync(crudesDir)
      .filter((name) => name.endsWith('.yaml') || name.endsWith('.yml'))
      .sort();
    for (const file of crudeFiles) {
      const doc = readYamlFile<{ crudes?: CrudeItem[] }>(path.join(crudesDir, file));
      if (Array.isArray(doc?.crudes)) {
        crudes.push(...doc.crudes);
      }
    }
  }

  return {
    nodes: nodesDoc?.nodes ?? [],
    edges: edgesDoc?.edges ?? [],
    products: productsDoc?.products ?? [],
    specs: specsDoc?.specs ?? [],
    crudes,
    knobs: knobsDoc?.knobs ?? [],
    rules: rulesDoc?.rules ?? [],
    concepts: conceptsDoc?.concepts ?? [],
    articles: articlesDoc?.articles ?? [],
    references: referencesDoc?.references ?? [],
    glossary: glossaryDoc?.glossary ?? [],
    constraints: constraintsDoc?.constraints ?? [],
    economics: economicsDoc.economics,
    scenarios: scenariosDoc?.scenarios ?? [],
    quizzes: quizzesDoc?.quizzes ?? [],
    i18nJa,
    i18nEn,
  };
}

function collectDuplicateIds(items: Array<{ id: string }>, label: string, errors: string[]): Set<string> {
  const ids = new Set<string>();
  for (const item of items) {
    if (!item?.id || typeof item.id !== 'string') {
      errors.push(`${label}: item is missing string "id"`);
      continue;
    }
    if (ids.has(item.id)) {
      errors.push(`${label}: duplicate id "${item.id}"`);
    }
    ids.add(item.id);
  }
  return ids;
}

function scanTodos(value: unknown, trail: string, todos: string[]): void {
  if (value === 'TODO') {
    todos.push(trail);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, idx) => scanTodos(entry, `${trail}[${idx}]`, todos));
    return;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      scanTodos(val, `${trail}.${key}`, todos);
    }
  }
}

export function validateDataset(dataset: Dataset): ValidationResult {
  const errors: string[] = [];
  const todos: string[] = [];

  const nodeIds = collectDuplicateIds(dataset.nodes, 'nodes.yaml', errors);
  collectDuplicateIds(dataset.edges, 'edges.yaml', errors);
  const productIds = collectDuplicateIds(dataset.products, 'products.yaml', errors);
  const specIds = collectDuplicateIds(dataset.specs, 'specs.yaml', errors);
  collectDuplicateIds(dataset.crudes, 'crudes/*.yaml', errors);
  const knobIds = collectDuplicateIds(dataset.knobs, 'knobs.yaml', errors);
  collectDuplicateIds(dataset.rules, 'rules.yaml', errors);
  const conceptIds = collectDuplicateIds(dataset.concepts, 'concepts.yaml', errors);
  const articleIds = collectDuplicateIds(dataset.articles, 'articles.yaml', errors);
  const referenceIds = collectDuplicateIds(dataset.references, 'references.yaml', errors);
  collectDuplicateIds(dataset.glossary, 'glossary.yaml', errors);
  collectDuplicateIds(dataset.constraints, 'constraints.yaml', errors);
  collectDuplicateIds(dataset.scenarios, 'scenarios.yaml', errors);
  collectDuplicateIds(dataset.quizzes, 'quizzes.yaml', errors);

  // 1. Nodes cross-references
  for (const node of dataset.nodes) {
    for (const conceptId of node.concepts ?? []) {
      if (!conceptIds.has(conceptId)) {
        errors.push(`nodes.yaml (${node.id}): referenced concept "${conceptId}" does not exist in concepts.yaml`);
      }
    }
    for (const articleId of node.articles ?? []) {
      if (!articleIds.has(articleId)) {
        errors.push(`nodes.yaml (${node.id}): referenced article "${articleId}" does not exist in articles.yaml`);
      }
    }
  }

  // 2. Edges cross-references
  for (const edge of dataset.edges) {
    if (!nodeIds.has(edge.from)) {
      errors.push(`edges.yaml (${edge.id}): "from" node "${edge.from}" does not exist in nodes.yaml`);
    }
    if (!nodeIds.has(edge.to)) {
      errors.push(`edges.yaml (${edge.id}): "to" node "${edge.to}" does not exist in nodes.yaml`);
    }
  }

  // 3. Products route & checks
  for (const product of dataset.products) {
    if (!Array.isArray(product.route) || product.route.length === 0) {
      errors.push(`products.yaml (${product.id}): "route" must be a non-empty array`);
    } else {
      for (const stepNodeId of product.route) {
        if (!nodeIds.has(stepNodeId)) {
          errors.push(`products.yaml (${product.id}): route node "${stepNodeId}" does not exist in nodes.yaml`);
        }
      }
    }
    for (const optStep of product.optional_steps ?? []) {
      if (!nodeIds.has(optStep)) {
        errors.push(`products.yaml (${product.id}): optional_steps node "${optStep}" does not exist in nodes.yaml`);
      }
    }
    for (const blendNode of product.blend_sources ?? []) {
      if (!nodeIds.has(blendNode)) {
        errors.push(`products.yaml (${product.id}): blend_sources node "${blendNode}" does not exist in nodes.yaml`);
      }
    }
    for (const specId of product.checks ?? []) {
      if (!specIds.has(specId)) {
        errors.push(`products.yaml (${product.id}): check "${specId}" does not exist in specs.yaml`);
      }
    }
  }

  // 4. Specs numeric source/checked
  for (const spec of dataset.specs) {
    if (!productIds.has(spec.product)) {
      errors.push(`specs.yaml (${spec.id}): product "${spec.product}" does not exist in products.yaml`);
    }
    if (!spec.source || typeof spec.source !== 'string') {
      errors.push(`specs.yaml (${spec.id}): numeric data requires "source"`);
    } else if (!referenceIds.has(spec.source)) {
      errors.push(`specs.yaml (${spec.id}): source "${spec.source}" does not exist in references.yaml`);
    }
    if (!spec.checked || typeof spec.checked !== 'string') {
      errors.push(`specs.yaml (${spec.id}): numeric data requires "checked" date`);
    }
  }

  // 5. Crudes numeric source/checked and monotonic cuts
  for (const crude of dataset.crudes) {
    if (!crude.source || typeof crude.source !== 'string') {
      errors.push(`crudes (${crude.id}): numeric data requires "source"`);
    } else if (!referenceIds.has(crude.source)) {
      errors.push(`crudes (${crude.id}): source "${crude.source}" does not exist in references.yaml`);
    }
    if (!crude.checked || typeof crude.checked !== 'string') {
      errors.push(`crudes (${crude.id}): numeric data requires "checked" date`);
    }
    for (let i = 1; i < crude.cuts.length; i++) {
      if (crude.cuts[i].end_c <= crude.cuts[i - 1].end_c) {
        errors.push(`crudes (${crude.id}): cuts.end_c must be strictly ascending`);
      }
      if (crude.cuts[i].cum_wt < crude.cuts[i - 1].cum_wt) {
        errors.push(`crudes (${crude.id}): cuts.cum_wt must be non-decreasing`);
      }
    }
  }

  // 6. Knobs numeric source/checked
  for (const knob of dataset.knobs) {
    if (!nodeIds.has(knob.node)) {
      errors.push(`knobs.yaml (${knob.id}): node "${knob.node}" does not exist in nodes.yaml`);
    }
    if (!knob.source || typeof knob.source !== 'string') {
      errors.push(`knobs.yaml (${knob.id}): numeric data requires "source"`);
    } else if (!referenceIds.has(knob.source)) {
      errors.push(`knobs.yaml (${knob.id}): source "${knob.source}" does not exist in references.yaml`);
    }
    if (!knob.checked || typeof knob.checked !== 'string') {
      errors.push(`knobs.yaml (${knob.id}): numeric data requires "checked" date`);
    }
  }

  // 7. Rules cross-references
  for (const rule of dataset.rules) {
    if (rule.when.knob !== 'crude_sulfur' && !knobIds.has(rule.when?.knob)) {
      errors.push(`rules.yaml (${rule.id}): when.knob "${rule.when?.knob}" does not exist in knobs.yaml`);
    }
    if (!rule.source || typeof rule.source !== 'string') {
      errors.push(`rules.yaml (${rule.id}): rule requires "source"`);
    } else if (!referenceIds.has(rule.source)) {
      errors.push(`rules.yaml (${rule.id}): source "${rule.source}" does not exist in references.yaml`);
    }
    if (!rule.checked || typeof rule.checked !== 'string') {
      errors.push(`rules.yaml (${rule.id}): rule requires "checked" date`);
    }
  }

  // 8. Concepts
  for (const concept of dataset.concepts) {
    for (const relNodeId of concept.related_nodes ?? []) {
      if (!nodeIds.has(relNodeId)) {
        errors.push(`concepts.yaml (${concept.id}): related_node "${relNodeId}" does not exist in nodes.yaml`);
      }
    }
    for (const articleId of concept.articles ?? []) {
      if (!articleIds.has(articleId)) {
        errors.push(`concepts.yaml (${concept.id}): article "${articleId}" does not exist in articles.yaml`);
      }
    }
  }

  // 9. Articles
  for (const article of dataset.articles) {
    if (article.status === 'published') {
      if (!article.url || typeof article.url !== 'string' || article.url.trim() === '') {
        errors.push(`articles.yaml (${article.id}): status "published" requires non-empty "url"`);
      }
    } else if (article.status === 'planned') {
      if (typeof article.planned_day !== 'number' || Number.isNaN(article.planned_day)) {
        errors.push(`articles.yaml (${article.id}): status "planned" requires numeric "planned_day"`);
      }
    }
    for (const nId of article.nodes ?? []) {
      if (!nodeIds.has(nId)) {
        errors.push(`articles.yaml (${article.id}): node "${nId}" does not exist in nodes.yaml`);
      }
    }
  }

  // 10. Glossary, Constraints, Economics, Scenarios, Quizzes
  for (const term of dataset.glossary) {
    for (const nId of term.related_nodes ?? []) {
      if (!nodeIds.has(nId)) {
        errors.push(`glossary.yaml (${term.id}): related_node "${nId}" does not exist in nodes.yaml`);
      }
    }
  }

  for (const constraint of dataset.constraints) {
    for (const nId of constraint.affected_nodes ?? []) {
      if (!nodeIds.has(nId)) {
        errors.push(`constraints.yaml (${constraint.id}): affected_node "${nId}" does not exist in nodes.yaml`);
      }
    }
  }

  if (!dataset.economics?.source || !referenceIds.has(dataset.economics.source)) {
    errors.push(`economics.yaml: source "${dataset.economics?.source}" must exist in references.yaml`);
  }
  if (!dataset.economics?.checked) {
    errors.push('economics.yaml: numeric data requires "checked"');
  }

  for (const scenario of dataset.scenarios) {
    for (const nId of scenario.affected_nodes ?? []) {
      if (!nodeIds.has(nId)) {
        errors.push(`scenarios.yaml (${scenario.id}): affected_node "${nId}" does not exist in nodes.yaml`);
      }
    }
    for (const pId of scenario.affected_products ?? []) {
      if (!productIds.has(pId)) {
        errors.push(`scenarios.yaml (${scenario.id}): affected_product "${pId}" does not exist in products.yaml`);
      }
    }
  }

  for (const quiz of dataset.quizzes) {
    if (!nodeIds.has(quiz.node)) {
      errors.push(`quizzes.yaml (${quiz.id}): node "${quiz.node}" does not exist in nodes.yaml`);
    }
  }

  // 11. i18n R1 checks
  if (!dataset.i18nJa?.site?.footer_disclaimer || !dataset.i18nEn?.site?.footer_disclaimer) {
    errors.push('i18n: site.footer_disclaimer (R1) is required in both ja.yaml and en.yaml');
  }

  scanTodos(dataset, 'data', todos);

  return {
    valid: errors.length === 0,
    errors,
    todos,
  };
}

export function validateDataDir(dataDir: string): ValidationResult {
  const dataset = loadDatasetFromDir(dataDir);
  return validateDataset(dataset);
}

function main() {
  const dataDir = path.resolve(process.cwd(), 'data');
  const result = validateDataDir(dataDir);

  if (result.todos.length > 0) {
    console.warn(`[validate-data] Pending TODO values (${result.todos.length}):`);
    for (const todoPath of result.todos) {
      console.warn(`  - ${todoPath}`);
    }
  }

  if (!result.valid) {
    console.error(`[validate-data] Validation failed with ${result.errors.length} error(s):`);
    for (const err of result.errors) {
      console.error(`  ✗ ${err}`);
    }
    process.exit(1);
  }

  console.log('[validate-data] All YAML data cross-references and schema rules passed.');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main();
}
