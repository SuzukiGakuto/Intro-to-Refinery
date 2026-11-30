import type { EdgeItem, GridCell, NodeItem } from '../types/data';
import {
  cellKey,
  cellToPosition,
  MAP_COL_STEP,
  MAP_GRID_COLS,
  MAP_GRID_ORIGIN_X,
  MAP_GRID_ORIGIN_Y,
  MAP_GRID_ROWS,
  MAP_NODE_H,
  MAP_NODE_W,
  MAP_ROW_STEP,
} from './editorContent';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RoutedEdge {
  edgeId: string;
  points: Point[];
  pathD: string;
}

function getColGutterX(gutterIndex: number): number {
  if (gutterIndex <= 0) return 10;
  if (gutterIndex >= MAP_GRID_COLS) {
    return MAP_GRID_ORIGIN_X + (MAP_GRID_COLS - 1) * MAP_COL_STEP + 10 + MAP_NODE_W + 12;
  }
  const prevRight = MAP_GRID_ORIGIN_X + (gutterIndex - 1) * MAP_COL_STEP + 10 + MAP_NODE_W;
  const nextLeft = MAP_GRID_ORIGIN_X + gutterIndex * MAP_COL_STEP + 10;
  return (prevRight + nextLeft) / 2;
}

function getRowLaneY(laneIndex: number): number {
  if (laneIndex <= 0) return 10;
  if (laneIndex >= MAP_GRID_ROWS) {
    return MAP_GRID_ORIGIN_Y + (MAP_GRID_ROWS - 1) * MAP_ROW_STEP + 6 + MAP_NODE_H + 12;
  }
  const prevBottom = MAP_GRID_ORIGIN_Y + (laneIndex - 1) * MAP_ROW_STEP + 6 + MAP_NODE_H;
  const nextTop = MAP_GRID_ORIGIN_Y + laneIndex * MAP_ROW_STEP + 6;
  return (prevBottom + nextTop) / 2;
}

function buildRoundedOrthoPath(points: Point[], radius = 7): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  const parts: string[] = [`M ${round2(points[0].x)} ${round2(points[0].y)}`];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;

    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);

    // Collinear or zero-length segment
    if (len1 < 0.5 || len2 < 0.5 || (Math.abs(dx1) < 0.1 && Math.abs(dx2) < 0.1) || (Math.abs(dy1) < 0.1 && Math.abs(dy2) < 0.1)) {
      parts.push(`L ${round2(curr.x)} ${round2(curr.y)}`);
      continue;
    }

    const r = Math.min(radius, len1 / 2, len2 / 2);
    const pBeforeX = curr.x - (dx1 / len1) * r;
    const pBeforeY = curr.y - (dy1 / len1) * r;
    const pAfterX = curr.x + (dx2 / len2) * r;
    const pAfterY = curr.y + (dy2 / len2) * r;

    parts.push(`L ${round2(pBeforeX)} ${round2(pBeforeY)}`);
    parts.push(`Q ${round2(curr.x)} ${round2(curr.y)}, ${round2(pAfterX)} ${round2(pAfterY)}`);
  }

  const last = points[points.length - 1];
  parts.push(`L ${round2(last.x)} ${round2(last.y)}`);
  return parts.join(' ');
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function simplifyCollinear(pts: Point[]): Point[] {
  if (pts.length <= 2) return pts;
  const out: Point[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1];
    const b = pts[i];
    const c = pts[i + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) < 0.2) continue;
    const sameX = Math.abs(a.x - b.x) < 0.2 && Math.abs(b.x - c.x) < 0.2;
    const sameY = Math.abs(a.y - b.y) < 0.2 && Math.abs(b.y - c.y) < 0.2;
    if (!sameX && !sameY) {
      out.push(b);
    }
  }
  const last = pts[pts.length - 1];
  if (Math.hypot(last.x - out[out.length - 1].x, last.y - out[out.length - 1].y) >= 0.2) {
    out.push(last);
  }
  return out;
}

/**
 * Computes obstacle-free orthogonal SVG routes for every L1 edge using dedicated
 * inter-column vertical gutters and inter-row horizontal lanes so wires never cross under unit cards.
 */
export function routeMapEdges(
  edges: EdgeItem[],
  unitBoxMap: Record<string, GridCell>,
  visibleNodeIds?: Set<string>
): Map<string, RoutedEdge> {
  const result = new Map<string, RoutedEdge>();
  const occupiedCells = new Set<string>();
  for (const [id, cell] of Object.entries(unitBoxMap)) {
    if (visibleNodeIds && !visibleNodeIds.has(id)) continue;
    occupiedCells.add(cellKey(cell));
  }

  const activeEdges = edges.filter(
    (e) =>
      unitBoxMap[e.from] &&
      unitBoxMap[e.to] &&
      (!visibleNodeIds || (visibleNodeIds.has(e.from) && visibleNodeIds.has(e.to)))
  );

  // Track port spreads and gutter/lane usage so parallel streams stay cleanly separated
  const outRightCounts = new Map<string, number>();
  const outRightTotals = new Map<string, number>();
  const inLeftCounts = new Map<string, number>();
  const inLeftTotals = new Map<string, number>();

  for (const e of activeEdges) {
    const c1 = unitBoxMap[e.from];
    const c2 = unitBoxMap[e.to];
    if (c1.col !== c2.col) {
      outRightTotals.set(e.from, (outRightTotals.get(e.from) ?? 0) + 1);
      inLeftTotals.set(e.to, (inLeftTotals.get(e.to) ?? 0) + 1);
    }
  }

  const gutterUsage = new Map<number, number>();
  const laneUsage = new Map<number, number>();

  const claimGutterOffset = (gutterIdx: number): number => {
    const count = gutterUsage.get(gutterIdx) ?? 0;
    gutterUsage.set(gutterIdx, count + 1);
    const step = 4;
    const slot = count % 5;
    const signed = slot === 0 ? 0 : slot % 2 === 1 ? Math.ceil(slot / 2) : -Math.ceil(slot / 2);
    return signed * step;
  };

  const claimLaneOffset = (laneIdx: number): number => {
    const count = laneUsage.get(laneIdx) ?? 0;
    laneUsage.set(laneIdx, count + 1);
    const step = 3.5;
    const slot = count % 5;
    const signed = slot === 0 ? 0 : slot % 2 === 1 ? Math.ceil(slot / 2) : -Math.ceil(slot / 2);
    return signed * step;
  };

  const portY = (
    nodeId: string,
    posY: number,
    counts: Map<string, number>,
    totals: Map<string, number>
  ): number => {
    const total = totals.get(nodeId) ?? 1;
    const idx = counts.get(nodeId) ?? 0;
    counts.set(nodeId, idx + 1);
    if (total <= 1) return posY + MAP_NODE_H / 2;
    const span = Math.min(34, (total - 1) * 9);
    const start = posY + MAP_NODE_H / 2 - span / 2;
    return start + (span * idx) / (total - 1);
  };

  for (const edge of activeEdges) {
    const c1 = unitBoxMap[edge.from];
    const c2 = unitBoxMap[edge.to];
    const p1 = cellToPosition(c1);
    const p2 = cellToPosition(c2);

    let rawPoints: Point[];

    // Case 1: Same column
    if (c1.col === c2.col) {
      const dir = c2.row > c1.row ? 1 : -1;
      const blockedBetween = (() => {
        for (let r = c1.row + dir; r !== c2.row; r += dir) {
          if (occupiedCells.has(cellKey({ col: c1.col, row: r }))) return true;
        }
        return false;
      })();

      if (!blockedBetween && Math.abs(c2.row - c1.row) === 1) {
        const x = p1.x + MAP_NODE_W / 2;
        const y1 = dir > 0 ? p1.y + MAP_NODE_H : p1.y;
        const y2 = dir > 0 ? p2.y : p2.y + MAP_NODE_H;
        rawPoints = [
          { x, y: y1 },
          { x, y: y2 },
        ];
      } else {
        // Route around intermediate units using the right-side (or left-side) column gutter
        const useRightGutter = c1.col < MAP_GRID_COLS - 1;
        const gutterIdx = useRightGutter ? c1.col + 1 : c1.col;
        const gx = getColGutterX(gutterIdx) + claimGutterOffset(gutterIdx);
        const exitX = useRightGutter ? p1.x + MAP_NODE_W : p1.x;
        const enterX = useRightGutter ? p2.x + MAP_NODE_W : p2.x;
        const y1 = p1.y + MAP_NODE_H / 2;
        const y2 = p2.y + MAP_NODE_H / 2;
        rawPoints = [
          { x: exitX, y: y1 },
          { x: gx, y: y1 },
          { x: gx, y: y2 },
          { x: enterX, y: y2 },
        ];
      }
    } else if (c2.col === c1.col + 1) {
      // Case 2: Adjacent column left-to-right (single vertical gutter)
      const y1 = portY(edge.from, p1.y, outRightCounts, outRightTotals);
      const y2 = portY(edge.to, p2.y, inLeftCounts, inLeftTotals);
      const x1 = p1.x + MAP_NODE_W;
      const x2 = p2.x;

      if (Math.abs(y1 - y2) < 1.5) {
        rawPoints = [
          { x: x1, y: y1 },
          { x: x2, y: y1 },
        ];
      } else {
        const gutterIdx = c1.col + 1;
        const gx = getColGutterX(gutterIdx) + claimGutterOffset(gutterIdx);
        rawPoints = [
          { x: x1, y: y1 },
          { x: gx, y: y1 },
          { x: gx, y: y2 },
          { x: x2, y: y2 },
        ];
      }
    } else {
      // Case 3: Multi-column jump or backward edge -> gutter + horizontal inter-row lane + gutter
      const forward = c2.col > c1.col;
      const x1 = forward ? p1.x + MAP_NODE_W : p1.x;
      const x2 = forward ? p2.x : p2.x + MAP_NODE_W;
      const y1 = portY(edge.from, p1.y, outRightCounts, outRightTotals);
      const y2 = portY(edge.to, p2.y, inLeftCounts, inLeftTotals);

      const gStartIdx = forward ? c1.col + 1 : c1.col;
      const gEndIdx = forward ? c2.col : c2.col + 1;
      const gx1 = getColGutterX(gStartIdx) + claimGutterOffset(gStartIdx);
      const gx2 = getColGutterX(gEndIdx) + claimGutterOffset(gEndIdx);

      // Pick a horizontal lane strictly between rows without crossing any cards
      let laneIdx: number;
      if (c2.row > c1.row) {
        laneIdx = c1.row + 1;
      } else if (c2.row < c1.row) {
        laneIdx = c1.row;
      } else {
        // Same row across multiple columns -> route via lane just above or below this row
        laneIdx = c1.row === 0 ? 1 : c1.row + 1 <= MAP_GRID_ROWS ? c1.row + 1 : c1.row;
      }
      const laneY = getRowLaneY(laneIdx) + claimLaneOffset(laneIdx);

      rawPoints = [
        { x: x1, y: y1 },
        { x: gx1, y: y1 },
        { x: gx1, y: laneY },
        { x: gx2, y: laneY },
        { x: gx2, y: y2 },
        { x: x2, y: y2 },
      ];
    }

    const points = simplifyCollinear(rawPoints);
    result.set(edge.id, {
      edgeId: edge.id,
      points,
      pathD: buildRoundedOrthoPath(points, 6),
    });
  }

  return result;
}

/**
 * Checks whether an axis-aligned segment intersects the strict interior of a node card rectangle
 * (endpoints touching the boundary of source/target nodes are allowed).
 */
export function segmentIntersectsCardInterior(a: Point, b: Point, card: Rect): boolean {
  const eps = 0.5;
  const left = card.x + eps;
  const right = card.x + card.width - eps;
  const top = card.y + eps;
  const bottom = card.y + card.height - eps;

  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);

  // Horizontal segment
  if (Math.abs(a.y - b.y) < 0.01) {
    return a.y > top && a.y < bottom && maxX > left && minX < right;
  }
  // Vertical segment
  if (Math.abs(a.x - b.x) < 0.01) {
    return a.x > left && a.x < right && maxY > top && minY < bottom;
  }
  // General bounding-box fallback
  return maxX > left && minX < right && maxY > top && minY < bottom;
}

export function getUnitCardRects(
  l1Nodes: NodeItem[],
  unitBoxMap: Record<string, GridCell>,
  visibleNodeIds?: Set<string>
): Array<{ id: string; rect: Rect }> {
  return l1Nodes
    .filter((n) => !visibleNodeIds || visibleNodeIds.has(n.id))
    .map((n) => {
      const cell = unitBoxMap[n.id];
      const pos = cell ? cellToPosition(cell) : { x: 748, y: 198 };
      return {
        id: n.id,
        rect: { x: pos.x, y: pos.y, width: MAP_NODE_W, height: MAP_NODE_H },
      };
    });
}
