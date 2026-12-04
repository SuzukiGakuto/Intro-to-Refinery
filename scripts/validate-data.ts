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
  PublicationInfo,
  QuizItem,
  ReferenceItem,
  RuleItem,
  ScenarioItem,
  SpecItem,
} from '../src/types/data';
import { isSafeExternalUrl } from '../src/utils/router';
import { DatasetSchema } from './schemas';

export interface Dataset {
  nodes: NodeItem[];
  edges: EdgeItem[];
  products: ProductItem[];
  specs: SpecItem[];
  crudes: CrudeItem[];
  knobs: KnobItem[];
  rules: RuleItem[];
  concepts: ConceptItem[];
  publication?: PublicationInfo;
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
  const articlesDoc = readYamlFile<{ publication?: PublicationInfo; articles?: ArticleItem[] }>(
    path.join(dataDir, 'articles.yaml')
  );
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
    publication: articlesDoc?.publication,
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

function collectTodoPaths(value: unknown, trail: string, out: string[] = []): string[] {
  if (value === 'TODO') {
    out.push(trail);
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, idx) => collectTodoPaths(entry, `${trail}[${idx}]`, out));
    return out;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      collectTodoPaths(val, `${trail}.${key}`, out);
    }
  }
  return out;
}

function collectKeyPaths(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return prefix ? [prefix] : [];
  }
  const paths: string[] = [];
  for (const key of Object.keys(obj as Record<string, unknown>).sort()) {
    const nextPrefix = prefix ? `${prefix}.${key}` : key;
    const val = (obj as Record<string, unknown>)[key];
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      paths.push(...collectKeyPaths(val, nextPrefix));
    } else {
      paths.push(nextPrefix);
    }
  }
  return paths;
}

export function validateDataset(dataset: Dataset): ValidationResult {
  const errors: string[] = [];
  const todos: string[] = [];

  const schemaCheck = DatasetSchema.safeParse(dataset);
  if (!schemaCheck.success) {
    for (const issue of schemaCheck.error.issues) {
      const loc = issue.path.length > 0 ? issue.path.join('.') : 'root';
      errors.push(`schema (${loc}): ${issue.message}`);
    }
  }

  const jaKeys = collectKeyPaths(dataset.i18nJa);
  const enKeys = collectKeyPaths(dataset.i18nEn);
  const jaSet = new Set(jaKeys);
  const enSet = new Set(enKeys);
  for (const k of jaKeys) {
    if (!enSet.has(k)) errors.push(`i18n parity: key "${k}" exists in ja.yaml but is missing in en.yaml`);
  }
  for (const k of enKeys) {
    if (!jaSet.has(k)) errors.push(`i18n parity: key "${k}" exists in en.yaml but is missing in ja.yaml`);
  }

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

  const specById = new Map(dataset.specs.map((s) => [s.id, s]));
  const conceptById = new Map(dataset.concepts.map((c) => [c.id, c]));
  const refById = new Map(dataset.references.map((r) => [r.id, r]));

  // 0. References sanity
  for (const ref of dataset.references) {
    if (!ref.url || typeof ref.url !== 'string') {
      errors.push(`references.yaml (${ref.id}): requires "url" (or "TODO")`);
    } else if (ref.url !== 'TODO' && !isSafeExternalUrl(ref.url)) {
      errors.push(`references.yaml (${ref.id}): "url" must be an http/https URL or "TODO"`);
    }
    if (!ref.checked || typeof ref.checked !== 'string') {
      errors.push(`references.yaml (${ref.id}): requires "checked" date`);
    }
  }

  // 1. Nodes cross-references & Phase B1/B5 verification status
  for (const node of dataset.nodes) {
    if (node.status !== 'verified' && node.status !== 'draft') {
      errors.push(`nodes.yaml (${node.id}): "status" must be "verified" or "draft"`);
    }
    if (node.status === 'verified') {
      if (!node.verified_on || typeof node.verified_on !== 'string' || node.verified_on.trim() === '') {
        errors.push(`nodes.yaml (${node.id}): status "verified" requires non-empty "verified_on" date`);
      }
      const todoPaths: string[] = [
        ...collectTodoPaths(node, node.id),
        ...(node.concepts ?? []).flatMap((cid) => {
          const c = conceptById.get(cid);
          return c ? collectTodoPaths(c, `concepts.${cid}`) : [];
        }),
        ...dataset.knobs
          .filter((k) => k.node === node.id)
          .flatMap((k) => {
            const ref = refById.get(k.source);
            const knobForTodoScan =
              k.rationale_type === 'ui_display_range'
                ? { ...k, range_rationale: undefined }
                : k;
            return [
              ...collectTodoPaths(knobForTodoScan, `knobs.${k.id}`),
              ...(ref ? collectTodoPaths(ref, `references.${k.source}`) : []),
            ];
          }),
      ];
      if (todoPaths.length > 0) {
        errors.push(
          `nodes.yaml (${node.id}): status "verified" cannot contain unresolved TODOs (${todoPaths.join(', ')})`
        );
      }
    }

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

  // 3. Products route, checks & Phase B1/B5 verification status
  for (const product of dataset.products) {
    if (product.status !== 'verified' && product.status !== 'draft') {
      errors.push(`products.yaml (${product.id}): "status" must be "verified" or "draft"`);
    }
    if (product.status === 'verified') {
      if (!product.verified_on || typeof product.verified_on !== 'string' || product.verified_on.trim() === '') {
        errors.push(`products.yaml (${product.id}): status "verified" requires non-empty "verified_on" date`);
      }
      const todoPaths: string[] = [
        ...collectTodoPaths(product, product.id),
        ...(product.checks ?? []).flatMap((sid) => {
          const s = specById.get(sid);
          if (!s) return [];
          const ref = refById.get(s.source);
          return [
            ...collectTodoPaths(s, `specs.${sid}`),
            ...(ref ? collectTodoPaths(ref, `references.${s.source}`) : []),
          ];
        }),
      ];
      if (todoPaths.length > 0) {
        errors.push(
          `products.yaml (${product.id}): status "verified" cannot contain unresolved TODOs (${todoPaths.join(', ')})`
        );
      }
    }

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

  // 4. Specs numeric source/checked & B9 grade_dependent standard metadata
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
    if (spec.limit?.type === 'grade_dependent') {
      if (!spec.reference_standard || typeof spec.reference_standard.name !== 'string') {
        errors.push(`specs.yaml (${spec.id}): grade_dependent spec requires "reference_standard.name" (or "TODO")`);
      } else if (
        spec.reference_standard.url &&
        spec.reference_standard.url !== 'TODO' &&
        !isSafeExternalUrl(spec.reference_standard.url)
      ) {
        errors.push(`specs.yaml (${spec.id}): reference_standard.url must be an http/https URL or "TODO"`);
      }
    }
  }

  // 5. Crudes numeric source/checked, provenance (B7/B8) and monotonic cuts
  for (const crude of dataset.crudes) {
    if (!crude.source || typeof crude.source !== 'string') {
      errors.push(`crudes (${crude.id}): numeric data requires "source"`);
    } else if (!referenceIds.has(crude.source)) {
      errors.push(`crudes (${crude.id}): source "${crude.source}" does not exist in references.yaml`);
    }
    if (!crude.checked || typeof crude.checked !== 'string') {
      errors.push(`crudes (${crude.id}): numeric data requires "checked" date`);
    }
    if (!crude.provenance || typeof crude.provenance.source_verified !== 'boolean') {
      errors.push(`crudes (${crude.id}): provenance block with boolean "source_verified" is required`);
    } else {
      if (crude.provenance.basis !== 'wt%' && crude.provenance.basis !== 'vol%') {
        errors.push(`crudes (${crude.id}): provenance.basis must be "wt%" or "vol%"`);
      }
      if (typeof crude.provenance.residue_cut_c !== 'number' || Number.isNaN(crude.provenance.residue_cut_c)) {
        errors.push(`crudes (${crude.id}): provenance.residue_cut_c must be a number`);
      }
      if (!crude.provenance.cut_definition || typeof crude.provenance.cut_definition !== 'string') {
        errors.push(`crudes (${crude.id}): provenance.cut_definition is required`);
      }
      if (crude.tier === 1) {
        const provTodos = collectTodoPaths(crude.provenance, `${crude.id}.provenance`);
        if (!crude.provenance.source_verified || provTodos.length > 0) {
          errors.push(
            `crudes (${crude.id}): tier 1 crude requires provenance.source_verified=true with no unresolved TODOs`
          );
        }
      }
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

  // 6. Knobs numeric source/checked & rationale_type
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
    if (knob.rationale_type === 'ui_display_range') {
      const rationaleText =
        typeof knob.range_rationale === 'string'
          ? knob.range_rationale
          : knob.range_rationale?.ja;
      if (!rationaleText || rationaleText.trim() === '' || rationaleText === 'TODO') {
        errors.push(`knobs.yaml (${knob.id}): rationale_type "ui_display_range" requires non-TODO "range_rationale" text`);
      }
    }
  }

  // 7. Rules cross-references & rule_basis (B3)
  for (const rule of dataset.rules) {
    if (rule.when.knob !== 'crude_sulfur' && !knobIds.has(rule.when?.knob)) {
      errors.push(`rules.yaml (${rule.id}): when.knob "${rule.when?.knob}" does not exist in knobs.yaml`);
    }
    if (rule.rule_basis !== 'educational_rule' && rule.rule_basis !== 'actual_spec') {
      errors.push(`rules.yaml (${rule.id}): "rule_basis" must be "educational_rule" or "actual_spec"`);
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

  // 9. Articles & Publication
  if (dataset.publication?.url && !isSafeExternalUrl(dataset.publication.url)) {
    errors.push('articles.yaml (publication): "url" must use http/https protocol');
  }
  for (const article of dataset.articles) {
    if (article.status === 'published') {
      if (!article.url || typeof article.url !== 'string' || article.url.trim() === '') {
        errors.push(`articles.yaml (${article.id}): status "published" requires non-empty "url"`);
      } else if (!isSafeExternalUrl(article.url)) {
        errors.push(`articles.yaml (${article.id}): "url" must use http/https protocol`);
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

  // 11. i18n R1 & Phase B checks
  if (!dataset.i18nJa?.site?.footer_disclaimer || !dataset.i18nEn?.site?.footer_disclaimer) {
    errors.push('i18n: site.footer_disclaimer (R1) is required in both ja.yaml and en.yaml');
  }
  if (!dataset.i18nJa?.verification_status?.draft || !dataset.i18nEn?.verification_status?.draft) {
    errors.push('i18n: verification_status is required in both ja.yaml and en.yaml');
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
