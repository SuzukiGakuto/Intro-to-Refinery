import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadDatasetFromDir, validateDataDir, validateDataset } from './validate-data';

const dataDir = path.resolve(process.cwd(), 'data');

test('actual data/ directory passes all section 7.3 validation rules', () => {
  const result = validateDataDir(dataDir);
  assert.equal(result.valid, true, `Expected valid data/, got errors: ${result.errors.join('; ')}`);
  assert.equal(result.errors.length, 0);
});

test('fails when product route references a nonexistent node ID', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.products[0].route.push('nonexistent-unit-xyz');
  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('nonexistent-unit-xyz')));
});

test('fails when edge references a nonexistent node ID', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.edges[0].to = 'ghost-node';
  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('ghost-node')));
});

test('fails when numeric spec is missing source or checked or references nonexistent source', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.specs[0].source = 'missing-ref-id';
  dataset.specs[0].checked = '';
  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('missing-ref-id')));
  assert.ok(result.errors.some((e) => e.includes('checked')));
});

test('fails when published article lacks url or planned article lacks planned_day', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  const published = dataset.articles.find((a) => a.status === 'published');
  const planned = dataset.articles.find((a) => a.status === 'planned');
  assert.ok(published && planned);
  published.url = '';
  delete planned.planned_day;
  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('requires non-empty "url"')));
  assert.ok(result.errors.some((e) => e.includes('requires numeric "planned_day"')));
});

test('fails when scenario or quiz references nonexistent node ID', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.quizzes[0].node = 'nonexistent-quiz-node';
  dataset.scenarios[0].affected_products.push('nonexistent-product');
  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('nonexistent-quiz-node')));
  assert.ok(result.errors.some((e) => e.includes('nonexistent-product')));
});

test('fails when verified node lacks verified_on or contains/references TODO', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  const cdu = dataset.nodes.find((n) => n.id === 'cdu');
  assert.ok(cdu);
  cdu.status = 'verified';
  cdu.verified_on = null;
  const resMissingDate = validateDataset(dataset);
  assert.equal(resMissingDate.valid, false);
  assert.ok(resMissingDate.errors.some((e) => e.includes('verified_on')));

  cdu.verified_on = '2026-11-29';
  // Inject a TODO into kero_end_point to verify B5 blocks verified nodes referencing TODOs
  dataset.knobs[0].rationale_type = 'literature';
  dataset.knobs[0].range_rationale = 'TODO';
  const resWithKnobTodo = validateDataset(dataset);
  assert.equal(resWithKnobTodo.valid, false);
  assert.ok(resWithKnobTodo.errors.some((e) => e.includes('unresolved TODOs')));
});

test('allows ui_display_range rationale without triggering TODO blocker while keeping cdu draft', () => {
  const dataset = loadDatasetFromDir(dataDir);
  const cdu = dataset.nodes.find((n) => n.id === 'cdu');
  assert.ok(cdu);
  assert.equal(cdu.status, 'draft');
  assert.equal(dataset.knobs[0].rationale_type, 'ui_display_range');

  const cloned = structuredClone(dataset);
  const clonedCdu = cloned.nodes.find((n) => n.id === 'cdu')!;
  clonedCdu.status = 'verified';
  clonedCdu.verified_on = '2026-11-29';
  const result = validateDataset(cloned);
  assert.equal(result.valid, true, `Expected ui_display_range not to block verified cdu: ${result.errors.join('; ')}`);
});

test('fails when verified product references a spec containing TODO', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  const asphalt = dataset.products.find((p) => p.id === 'asphalt');
  assert.ok(asphalt);
  asphalt.status = 'verified';
  asphalt.verified_on = '2026-11-29';
  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('asphalt') && e.includes('unresolved TODOs')));
});

test('fails when tier 1 crude lacks source_verified=true or has TODO provenance', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.crudes[0].tier = 1;
  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('tier 1 crude requires provenance.source_verified=true')));
});

test('Phase 3A: fails on non-canonical spec unit, invalid ISO date, or inverted range bounds', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.specs[0].limit.unit = 'C';
  dataset.specs[1].checked = '2026-99-99';
  const condSpec = dataset.specs.find((s) => s.limit.type === 'range')!;
  condSpec.limit.value = '600-50';

  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('non-canonical or missing unit')));
  assert.ok(result.errors.some((e) => e.includes('invalid verification date')));
  assert.ok(result.errors.some((e) => e.includes('lower bound >= upper bound')));
});

test('Phase 3A: fails when vol% basis conflicts with cum_wt cuts or unverified TODO spec claims source_backed', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.crudes[0].provenance!.basis = 'vol%';
  const todoSpec = dataset.specs.find((s) => s.limit.value === 'TODO')!;
  todoSpec.evidence_classification = 'source_backed';

  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('conflicts with mass-basis "cum_wt"')));
  assert.ok(result.errors.some((e) => e.includes('cannot mark a spec containing TODO as "source_backed"')));
});

test('Phase 3A: fails on inverted rule thresholds, overlapping knob cut boundaries, or missing en translation', () => {
  const dataset = structuredClone(loadDatasetFromDir(dataDir));
  dataset.rules[0].thresholds = { warn_above_c: 270, fail_above_c: 260 };
  dataset.knobs[0].naphtha_end_c = 220;
  dataset.nodes[0].name.en = '';

  const result = validateDataset(dataset);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('warn_above_c (270) >= fail_above_c (260)')));
  assert.ok(result.errors.some((e) => e.includes('boiling cut boundaries overlap or invert')));
  assert.ok(result.errors.some((e) => e.includes('missing English translation')));
});


