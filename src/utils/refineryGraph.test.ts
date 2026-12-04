import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import type { EdgeItem, NodeItem, ProductItem } from '../types/data';
import {
  analyzeProductPathway,
  classifyEdgeCategory,
  getUnitConnectivityContext,
  getUnitProcessSection,
} from './refineryGraph';
import { translateStreamLabel } from './streamLabels';

const dataDir = path.resolve(process.cwd(), 'data');
const nodesDoc = parse(fs.readFileSync(path.join(dataDir, 'nodes.yaml'), 'utf8')) as {
  nodes: NodeItem[];
};
const edgesDoc = parse(fs.readFileSync(path.join(dataDir, 'edges.yaml'), 'utf8')) as {
  edges: EdgeItem[];
};
const productsDoc = parse(fs.readFileSync(path.join(dataDir, 'products.yaml'), 'utf8')) as {
  products: ProductItem[];
};

const nodes = nodesDoc.nodes;
const edges = edgesDoc.edges;
const products = productsDoc.products;

test('every L1 unit maps deterministically to a process section', () => {
  const l1Nodes = nodes.filter((n) => n.layer === 'L1');
  assert.ok(l1Nodes.length >= 23);
  for (const node of l1Nodes) {
    const sec = getUnitProcessSection(node.id, node.role);
    assert.ok(sec.id.length > 0);
    assert.ok(sec.label.ja.length > 0);
    assert.ok((sec.label.en ?? '').length > 0);
  }
  assert.equal(getUnitProcessSection('crude-tank', 'logistics').id, 'receipt');
  assert.equal(getUnitProcessSection('cdu', 'separate').id, 'atmospheric');
  assert.equal(getUnitProcessSection('vdu', 'separate').id, 'vacuum');
  assert.equal(getUnitProcessSection('fcc', 'convert').id, 'conversion');
  assert.equal(getUnitProcessSection('kero-hdt', 'treat').id, 'treating');
  assert.equal(getUnitProcessSection('h2-plant', 'utility').id, 'h2-sulfur');
  assert.equal(getUnitProcessSection('blender', 'blend').id, 'blending');
  assert.equal(getUnitProcessSection('loading', 'logistics').id, 'logistics');
  assert.equal(getUnitProcessSection('utilities', 'utility').id, 'utilities');
});

test('all 7 products resolve clean pathways with stream labels derived from edges.yaml', () => {
  assert.equal(products.length, 7);
  for (const product of products) {
    const analysis = analyzeProductPathway(product, nodes, edges, true);
    assert.equal(analysis.stages.length, product.route.length);
    for (let i = 0; i < analysis.stages.length - 1; i++) {
      const stage = analysis.stages[i];
      assert.ok(
        stage.outgoingEdge,
        `Product ${product.id} step ${stage.unitId} -> ${analysis.stages[i + 1].unitId} must have an L1 edge in edges.yaml`
      );
      const jaLabel = translateStreamLabel(stage.outgoingEdge?.stream, 'ja');
      const enLabel = translateStreamLabel(stage.outgoingEdge?.stream, 'en');
      assert.ok(jaLabel.length > 0);
      assert.ok(enLabel.length > 0);
    }
  }
});

test('gasoline pathway identifies converging blend branch (cdu -> vdu -> fcc -> blender)', () => {
  const gasoline = products.find((p) => p.id === 'gasoline');
  assert.ok(gasoline);
  const analysis = analyzeProductPathway(gasoline, nodes, edges, true);

  assert.equal(analysis.convergingBranches.length, 1);
  assert.deepEqual(analysis.convergingBranches[0].unitIds, ['cdu', 'vdu', 'fcc', 'blender']);
  assert.ok(analysis.branchUnitIds.has('vdu'));
  assert.ok(analysis.branchUnitIds.has('fcc'));
  assert.ok(analysis.branchEdgeIds.has('e-cdu-vdu'));
  assert.ok(analysis.branchEdgeIds.has('e-vdu-fcc'));
  assert.ok(analysis.branchEdgeIds.has('e-fcc-blender'));
  assert.ok(analysis.convergingNodeIds.has('blender'));
  assert.ok(analysis.branchingNodeIds.has('cdu'));
});

test('jet fuel pathway marks kero-hdt optional and h2-plant as utility support', () => {
  const jet = products.find((p) => p.id === 'jet');
  assert.ok(jet);
  const analysis = analyzeProductPathway(jet, nodes, edges, true);

  assert.ok(analysis.optionalUnitIds.has('kero-hdt'));
  assert.ok(analysis.supportUtilityUnitIds.has('h2-plant'));
  assert.ok(analysis.supportUtilityEdgeIds.has('e-h2-kero'));
  assert.ok(analysis.branchUnitIds.has('qc-release'));
  assert.ok(analysis.optionalEdgeIds.has('e-tank-qc'));

  const analysisNoQc = analyzeProductPathway(jet, nodes, edges, false);
  assert.equal(analysisNoQc.branchUnitIds.has('qc-release'), false);
});

test('classifyEdgeCategory distinguishes material, optional, and utility connections', () => {
  const nodeById = new Map(nodes.filter((n) => n.layer === 'L1').map((n) => [n.id, n]));
  const cduKero = edges.find((e) => e.id === 'e-cdu-kero')!;
  const h2Kero = edges.find((e) => e.id === 'e-h2-kero')!;
  const tankQc = edges.find((e) => e.id === 'e-tank-qc')!;

  assert.equal(classifyEdgeCategory(cduKero, nodeById), 'material');
  assert.equal(classifyEdgeCategory(h2Kero, nodeById), 'utility');
  assert.equal(classifyEdgeCategory(tankQc, nodeById), 'optional');
});

test('getUnitConnectivityContext returns direct upstream/downstream neighbors and product context', () => {
  const gasoline = products.find((p) => p.id === 'gasoline')!;
  const gasolinePathway = analyzeProductPathway(gasoline, nodes, edges, true);

  const blenderCtx = getUnitConnectivityContext(
    'blender',
    nodes,
    edges,
    products,
    gasolinePathway,
    'en',
    true
  );
  assert.ok(blenderCtx);
  assert.equal(blenderCtx.section.id, 'blending');
  assert.deepEqual(
    blenderCtx.upstream.map((u) => u.unit.id).sort(),
    ['diesel-hdt', 'fcc', 'lube-base', 'reformer']
  );
  assert.deepEqual(
    blenderCtx.downstream.map((d) => d.unit.id),
    ['product-tank']
  );
  assert.equal(blenderCtx.roleInSelectedProduct?.status, 'trunk');
  assert.ok(
    (blenderCtx.roleInSelectedProduct?.convergesFromLabels ?? []).length >= 2
  );

  const fccCtx = getUnitConnectivityContext(
    'fcc',
    nodes,
    edges,
    products,
    gasolinePathway,
    'ja',
    true
  );
  assert.ok(fccCtx);
  assert.equal(fccCtx.roleInSelectedProduct?.status, 'branch');
  assert.equal(fccCtx.roleInSelectedProduct?.outgoingStreamLabel, '分解ガソリン等');
});
