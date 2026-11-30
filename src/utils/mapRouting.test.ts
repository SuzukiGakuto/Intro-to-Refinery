import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import type { EdgeItem, NodeItem } from '../types/data';
import { getUnitBoxMap } from './editorContent';
import { getUnitCardRects, type Point, routeMapEdges, segmentIntersectsCardInterior } from './mapRouting';

const dataDir = path.resolve(process.cwd(), 'data');
const nodesDoc = parse(fs.readFileSync(path.join(dataDir, 'nodes.yaml'), 'utf8')) as {
  nodes: NodeItem[];
};
const edgesDoc = parse(fs.readFileSync(path.join(dataDir, 'edges.yaml'), 'utf8')) as {
  edges: EdgeItem[];
};

const l1Nodes = nodesDoc.nodes.filter((n) => n.layer === 'L1');
const l1Edges = edgesDoc.edges.filter((e) => e.layer === 'L1');

test('orthogonal map router avoids all unit card interiors for every L1 edge', () => {
  const unitBoxMap = getUnitBoxMap(l1Nodes, {});
  const visibleIds = new Set(l1Nodes.map((n) => n.id));
  const routed = routeMapEdges(l1Edges, unitBoxMap, visibleIds);
  const cards = getUnitCardRects(l1Nodes, unitBoxMap, visibleIds);

  assert.equal(routed.size, l1Edges.length);

  for (const edge of l1Edges) {
    const entry = routed.get(edge.id);
    if (!entry) {
      throw new Error(`Missing route for ${edge.id}`);
    }
    assert.ok(entry.pathD.startsWith('M '), `Invalid SVG path for ${edge.id}`);

    const pts: Point[] = entry.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const pA: Point = pts[i];
      const pB: Point = pts[i + 1];
      for (const card of cards) {
        const hits = segmentIntersectsCardInterior(pA, pB, card.rect);
        assert.equal(
          hits,
          false,
          `Edge ${edge.id} (${edge.from} -> ${edge.to}) segment (${pA.x},${pA.y})->(${pB.x},${pB.y}) intersects card ${card.id}`
        );
      }
    }
  }
});

test('orthogonal map router cleanly handles product-tank -> qc-release skip-row when qc is visible', () => {
  const unitBoxMap = getUnitBoxMap(l1Nodes, {});
  const visibleIds = new Set(l1Nodes.map((n) => n.id));
  const routed = routeMapEdges(l1Edges, unitBoxMap, visibleIds);
  const qcEdge = routed.get('e-tank-qc');
  assert.ok(qcEdge);
  assert.ok(qcEdge.points.length >= 2);
});
