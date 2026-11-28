import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cellKey,
  cellToPosition,
  createEmptyOverrides,
  DEFAULT_UNIT_BOXES,
  deleteUnitOverride,
  findNearestFreeCell,
  getUnitBoxMap,
  MAP_GRID_COLS,
  MAP_GRID_ROWS,
  mergeCatalog,
  moveUnitToCell,
  positionToCell,
  reorderSections,
  sanitizeOverrides,
  slugifyUnitId,
  updateProductOverride,
  updateSectionOverride,
  upsertUnitOverride,
} from './editorContent';
import type { ConceptItem, EdgeItem, NodeItem, ProductItem } from '../types/data';

const baseNodes: NodeItem[] = [
  {
    id: 'cdu',
    layer: 'L1',
    role: 'separate',
    optional: false,
    name: { ja: '常圧蒸留装置', en: 'CDU' },
    summary: { ja: '原油を分ける塔', en: 'Distillation tower' },
    updated: '2026-11-28',
  },
  {
    id: 'blender',
    layer: 'L1',
    role: 'blend',
    optional: false,
    name: { ja: 'ブレンド設備', en: 'Blender' },
    summary: { ja: '基材を調合する', en: 'Blends components' },
    updated: '2026-11-28',
  },
];

const baseEdges: EdgeItem[] = [
  { id: 'e-cdu-blender', layer: 'L1', from: 'cdu', to: 'blender' },
];

const baseProducts: ProductItem[] = [
  {
    id: 'gasoline',
    name: { ja: 'ガソリン', en: 'Gasoline' },
    color_token: 'rose',
    route: ['cdu', 'blender'],
    checks: ['octane'],
    updated: '2026-11-28',
  },
];

const baseConcepts: ConceptItem[] = [
  {
    id: 'distillation',
    layer: 'L3',
    name: { ja: '蒸留', en: 'Distillation' },
    summary: { ja: '沸点差で分ける', en: 'Separates by boiling point' },
    related_nodes: ['cdu'],
    articles: [],
    updated: '2026-11-28',
  },
];

test('slugifyUnitId generates unique URL-safe lowercase IDs', () => {
  const existing = new Set(['cdu', 'alkylation', 'alkylation-2']);
  assert.equal(slugifyUnitId('Alkylation Unit!', existing), 'alkylation-unit');
  assert.equal(slugifyUnitId('Alkylation', existing), 'alkylation-3');
  assert.equal(slugifyUnitId('新しい装置', existing), 'custom-unit');
});

test('upsertUnitOverride adds a custom unit with position, symbol, and edges, and merges cleanly', () => {
  const empty = createEmptyOverrides();
  const next = upsertUnitOverride(
    empty,
    {
      id: 'alkylation',
      layer: 'L1',
      role: 'convert',
      optional: true,
      name: { ja: 'アルキレーション装置', en: 'Alkylation Unit' },
      summary: { ja: '高オクタン基材を合成する', en: 'Synthesizes high-octane blendstock' },
      updated: '2026-11-28',
    },
    {
      isNew: true,
      position: { x: 820, y: 310 },
      symbolId: 'hydrocracker',
      upstreamIds: ['cdu'],
      downstreamIds: ['blender'],
    }
  );

  const merged = mergeCatalog(
    { nodes: baseNodes, edges: baseEdges, products: baseProducts, concepts: baseConcepts },
    next
  );

  assert.equal(merged.nodes.length, 3);
  const added = merged.nodes.find((n) => n.id === 'alkylation');
  assert.ok(added);
  assert.equal(added.symbolId, 'hydrocracker');
  assert.deepEqual(merged.unitPositions.alkylation, { x: 820, y: 310 });
  assert.equal(merged.edges.length, 3);
});

test('deleteUnitOverride removes custom unit and prunes edges/routes', () => {
  let overrides = upsertUnitOverride(
    createEmptyOverrides(),
    {
      id: 'alkylation',
      layer: 'L1',
      role: 'convert',
      optional: false,
      name: { ja: 'アルキレーション', en: 'Alkylation' },
      summary: { ja: '説明', en: 'Summary' },
      updated: '2026-11-28',
    },
    { isNew: true, upstreamIds: ['cdu'], downstreamIds: ['blender'] }
  );

  overrides = updateProductOverride(overrides, 'gasoline', {
    route: ['cdu', 'alkylation', 'blender'],
  });
  overrides = deleteUnitOverride(overrides, 'alkylation');

  const merged = mergeCatalog(
    { nodes: baseNodes, edges: baseEdges, products: baseProducts, concepts: baseConcepts },
    overrides
  );

  assert.equal(merged.nodes.some((n) => n.id === 'alkylation'), false);
  assert.deepEqual(merged.products[0].route, ['cdu', 'blender']);
  assert.equal(merged.edges.length, 1);
});

test('updateSectionOverride and reorderSections update page sections cleanly', () => {
  let overrides = updateSectionOverride(createEmptyOverrides(), 'hero', {
    title: { ja: '改訂版タイトル', en: 'Revised Title' },
    description: { ja: '改訂版の説明文', en: 'Revised description' },
    visible: true,
  });
  overrides = reorderSections(overrides, ['map', 'hero', 'toolbar']);

  const merged = mergeCatalog(
    { nodes: baseNodes, edges: baseEdges, products: baseProducts, concepts: baseConcepts },
    overrides
  );

  assert.equal(merged.sections.hero?.title?.ja, '改訂版タイトル');
  assert.deepEqual(merged.sectionOrder, ['map', 'hero', 'toolbar']);
});

test('sanitizeOverrides clamps out-of-range coordinates and strips invalid IDs', () => {
  const sanitized = sanitizeOverrides({
    unitPositions: {
      cdu: { x: 9999, y: -50 },
      '../bad': { x: 100, y: 100 },
    },
    sectionOrder: ['toolbar', 'invalid-section', 'hero'],
    addedNodes: [
      {
        id: 'Valid_Node_1',
        role: 'invalid-role',
        name: { ja: 'テスト装置' },
        summary: { ja: '概要' },
        position: { x: 500, y: 999 },
      },
    ],
  });

  assert.deepEqual(sanitized.unitPositions.cdu, { x: 1126, y: 8 });
  assert.equal(sanitized.unitPositions['../bad'], undefined);
  assert.deepEqual(sanitized.sectionOrder, ['toolbar', 'hero', 'map']);
  assert.equal(sanitized.addedNodes[0].id, 'valid_node_1');
  assert.equal(sanitized.addedNodes[0].role, 'convert');
  assert.deepEqual(sanitized.addedNodes[0].position, { x: 500, y: 492 });
});

test('box grid round-trips coordinates and maps all default units without collisions', () => {
  for (let col = 0; col < MAP_GRID_COLS; col++) {
    for (let row = 0; row < MAP_GRID_ROWS; row++) {
      const pos = cellToPosition({ col, row });
      const back = positionToCell(pos);
      assert.deepEqual(back, { col, row });
    }
  }

  const seenCells = new Set<string>();
  for (const [unitId, cell] of Object.entries(DEFAULT_UNIT_BOXES)) {
    const key = cellKey(cell);
    assert.equal(seenCells.has(key), false, `Duplicate default box for ${unitId}: ${key}`);
    seenCells.add(key);
  }

  const free = findNearestFreeCell(seenCells, { col: 5, row: 1 });
  assert.deepEqual(free, { col: 5, row: 1 });
});

test('moveUnitToCell moves into empty box and swaps cleanly with occupied box', () => {
  const empty = createEmptyOverrides();
  // Move cdu (default 2,2) to empty box (2,0)
  const moved = moveUnitToCell(empty, 'cdu', { col: 2, row: 0 }, baseNodes, {});
  const boxMap1 = getUnitBoxMap(baseNodes, moved.unitPositions);
  assert.deepEqual(boxMap1.cdu, { col: 2, row: 0 });
  assert.deepEqual(boxMap1.blender, { col: 5, row: 3 });

  // Swap cdu (now 2,0) onto blender's box (5,3) -> blender moves to (2,0)
  const swapped = moveUnitToCell(moved, 'cdu', { col: 5, row: 3 }, baseNodes, moved.unitPositions);
  const boxMap2 = getUnitBoxMap(baseNodes, swapped.unitPositions);
  assert.deepEqual(boxMap2.cdu, { col: 5, row: 3 });
  assert.deepEqual(boxMap2.blender, { col: 2, row: 0 });
});
