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
