import type {
  ConceptItem,
  EdgeItem,
  EditorOverrides,
  GridCell,
  LocalizedText,
  NodeItem,
  PageSectionId,
  ProductItem,
  SectionOverride,
  UnitDetailSectionKey,
} from '../types/data';

export const MAP_VIEW_W = 1280;
export const MAP_VIEW_H = 564;
export const MAP_GRID_COLS = 7;
export const MAP_GRID_ROWS = 6;
export const MAP_NODE_W = 146;
export const MAP_NODE_H = 66;
export const MAP_BOX_W = 166;
export const MAP_BOX_H = 78;
export const MAP_GRID_ORIGIN_X = 14;
export const MAP_GRID_ORIGIN_Y = 12;
export const MAP_COL_STEP = 181;
export const MAP_ROW_STEP = 90;

export const MAP_COLUMN_STAGES: LocalizedText[] = [
  { ja: '受入・貯蔵', en: 'Receiving' },
  { ja: '脱塩前処理', en: 'Desalting' },
  { ja: '蒸留・用役', en: 'CDU / Utility' },
  { ja: '精製・減圧', en: 'Treat / VDU' },
  { ja: '改質・分解', en: 'Convert' },
  { ja: '添加・調合', en: 'Blending' },
  { ja: '出荷・QC', en: 'Shipping / QC' },
];

export const DEFAULT_UNIT_BOXES: Record<string, GridCell> = {
  'crude-tank': { col: 0, row: 2 },
  desalter: { col: 1, row: 2 },
  cdu: { col: 2, row: 2 },
  'h2-plant': { col: 2, row: 4 },
  utilities: { col: 2, row: 5 },
  'gas-plant': { col: 3, row: 0 },
  'naphtha-hdt': { col: 3, row: 1 },
  'kero-hdt': { col: 3, row: 2 },
  'diesel-hdt': { col: 3, row: 3 },
  vdu: { col: 3, row: 4 },
  'residue-conv': { col: 3, row: 5 },
  sru: { col: 4, row: 0 },
  reformer: { col: 4, row: 1 },
  dryer: { col: 4, row: 2 },
  fcc: { col: 4, row: 3 },
  hydrocracker: { col: 4, row: 4 },
  'asphalt-unit': { col: 4, row: 5 },
  additive: { col: 5, row: 2 },
  blender: { col: 5, row: 3 },
  'lube-base': { col: 5, row: 4 },
  loading: { col: 6, row: 1 },
  'product-tank': { col: 6, row: 2 },
  'qc-release': { col: 6, row: 4 },
};

export function clampGridCell(cell: GridCell): GridCell {
  return {
    col: Math.max(0, Math.min(MAP_GRID_COLS - 1, Math.round(cell.col))),
    row: Math.max(0, Math.min(MAP_GRID_ROWS - 1, Math.round(cell.row))),
  };
}

export function cellKey(cell: GridCell): string {
  return `${cell.col}-${cell.row}`;
}

export function getBoxRect(cell: GridCell): { x: number; y: number; width: number; height: number } {
  const safe = clampGridCell(cell);
  return {
    x: MAP_GRID_ORIGIN_X + safe.col * MAP_COL_STEP,
    y: MAP_GRID_ORIGIN_Y + safe.row * MAP_ROW_STEP,
    width: MAP_BOX_W,
    height: MAP_BOX_H,
  };
}

export function cellToPosition(cell: GridCell): { x: number; y: number } {
  const box = getBoxRect(cell);
  return {
    x: Math.round(box.x + (MAP_BOX_W - MAP_NODE_W) / 2),
    y: Math.round(box.y + (MAP_BOX_H - MAP_NODE_H) / 2),
  };
}

export function positionToCell(pos: { x: number; y: number }): GridCell {
  const insetX = (MAP_BOX_W - MAP_NODE_W) / 2;
  const insetY = (MAP_BOX_H - MAP_NODE_H) / 2;
  const rawCol = (pos.x - MAP_GRID_ORIGIN_X - insetX) / MAP_COL_STEP;
  const rawRow = (pos.y - MAP_GRID_ORIGIN_Y - insetY) / MAP_ROW_STEP;
  return clampGridCell({ col: rawCol, row: rawRow });
}

export function findNearestFreeCell(
  occupiedKeys: Set<string>,
  preferred: GridCell = { col: 5, row: 1 }
): GridCell {
  const target = clampGridCell(preferred);
  if (!occupiedKeys.has(cellKey(target))) return target;

  let best: GridCell | null = null;
  let bestDist = Infinity;
  for (let col = 0; col < MAP_GRID_COLS; col++) {
    for (let row = 0; row < MAP_GRID_ROWS; row++) {
      const candidate = { col, row };
      if (occupiedKeys.has(cellKey(candidate))) continue;
      const dist = Math.abs(col - target.col) * 1.4 + Math.abs(row - target.row);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
  }
  return best ?? target;
}

export function getUnitBoxMap(
  l1Nodes: NodeItem[],
  unitPositions: Record<string, { x: number; y: number }>
): Record<string, GridCell> {
  const boxByUnit: Record<string, GridCell> = {};
  const occupied = new Set<string>();

  const deferred: NodeItem[] = [];
  for (const node of l1Nodes) {
    const rawPos = unitPositions[node.id] ?? node.position;
    const preferred = rawPos ? positionToCell(rawPos) : DEFAULT_UNIT_BOXES[node.id];
    if (!preferred) {
      deferred.push(node);
      continue;
    }
    const key = cellKey(preferred);
    if (!occupied.has(key)) {
      boxByUnit[node.id] = preferred;
      occupied.add(key);
    } else {
      deferred.push(node);
    }
  }

  for (const node of deferred) {
    const rawPos = unitPositions[node.id] ?? node.position;
    const preferred = rawPos ? positionToCell(rawPos) : DEFAULT_UNIT_BOXES[node.id] ?? { col: 5, row: 1 };
    const free = findNearestFreeCell(occupied, preferred);
    boxByUnit[node.id] = free;
    occupied.add(cellKey(free));
  }

  return boxByUnit;
}

export const DEFAULT_SECTION_ORDER: PageSectionId[] = ['hero', 'map', 'toolbar'];

export const DEFAULT_UNIT_SECTION_ORDER: UnitDetailSectionKey[] = [
  'why_needed',
  'control_points',
  'troubles',
  'economics_constraint',
  'engineer_note',
];

export const DEFAULT_UNIT_SECTION_TITLES: Record<UnitDetailSectionKey, LocalizedText> = {
  why_needed: { ja: 'なぜ必要か', en: 'Why Needed' },
  control_points: { ja: '規格・管理ポイント', en: 'Control & Spec Points' },
  troubles: { ja: '起きうるトラブル', en: 'Potential Troubles' },
  economics_constraint: { ja: '経済性・制約', en: 'Economics & Constraints' },
  engineer_note: { ja: 'エンジニア向け注記', en: 'Engineer Note' },
};

export interface MergedCatalog {
  nodes: NodeItem[];
  edges: EdgeItem[];
  products: ProductItem[];
  concepts: ConceptItem[];
  sections: Partial<Record<PageSectionId, SectionOverride>>;
  sectionOrder: PageSectionId[];
  unitSectionOrder: UnitDetailSectionKey[];
  unitSectionTitles: Record<UnitDetailSectionKey, LocalizedText>;
  unitPositions: Record<string, { x: number; y: number }>;
  unitSymbols: Record<string, string>;
}

export function createEmptyOverrides(): EditorOverrides {
  return {
    sections: {},
    unitPositions: {},
    unitSymbols: {},
    updatedNodes: {},
    addedNodes: [],
    deletedNodeIds: [],
    addedEdges: [],
    deletedEdgeIds: [],
    updatedProducts: {},
    updatedConcepts: {},
  };
}
