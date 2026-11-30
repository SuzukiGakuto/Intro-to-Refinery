/**
 * Dev-only editor state/override helpers (intentionally kept unsplit inside src/dev/).
 * Production builds exclude src/dev/ via import.meta.env.DEV and Vite stripDevEditorModules().
 */
import type {
  ConceptItem,
  EdgeItem,
  EditorOverrides,
  GridCell,
  LayerId,
  LocalizedText,
  NodeItem,
  PageSectionId,
  ProductItem,
  RoleId,
  SectionOverride,
  UnitDetailSectionKey,
} from '../types/data';
import {
  cellToPosition,
  clampGridCell,
  createEmptyOverrides,
  DEFAULT_SECTION_ORDER,
  DEFAULT_UNIT_SECTION_ORDER,
  DEFAULT_UNIT_SECTION_TITLES,
  getUnitBoxMap,
  type MergedCatalog,
} from '../utils/mapGrid';

export {
  cellKey,
  cellToPosition,
  clampGridCell,
  createEmptyOverrides,
  DEFAULT_SECTION_ORDER,
  DEFAULT_UNIT_BOXES,
  DEFAULT_UNIT_SECTION_ORDER,
  DEFAULT_UNIT_SECTION_TITLES,
  findNearestFreeCell,
  getBoxRect,
  getUnitBoxMap,
  MAP_BOX_H,
  MAP_BOX_W,
  MAP_COL_STEP,
  MAP_COLUMN_STAGES,
  MAP_GRID_COLS,
  MAP_GRID_ORIGIN_X,
  MAP_GRID_ORIGIN_Y,
  MAP_GRID_ROWS,
  MAP_NODE_H,
  MAP_NODE_W,
  MAP_ROW_STEP,
  MAP_VIEW_H,
  MAP_VIEW_W,
  type MergedCatalog,
  positionToCell,
} from '../utils/mapGrid';

export function moveUnitToCell(
  overrides: EditorOverrides,
  unitId: string,
  targetCell: GridCell,
  l1Nodes: NodeItem[],
  currentPositions: Record<string, { x: number; y: number }>
): EditorOverrides {
  const safeTarget = clampGridCell(targetCell);
  const currentBoxes = getUnitBoxMap(l1Nodes, currentPositions);
  const sourceCell = currentBoxes[unitId];
  if (!sourceCell) return overrides;
  if (sourceCell.col === safeTarget.col && sourceCell.row === safeTarget.row) {
    return overrides;
  }

  const occupantId = Object.entries(currentBoxes).find(
    ([otherId, cell]) =>
      otherId !== unitId && cell.col === safeTarget.col && cell.row === safeTarget.row
  )?.[0];

  const nextPositions: Record<string, { x: number; y: number }> = {
    ...overrides.unitPositions,
    [unitId]: cellToPosition(safeTarget),
  };

  if (occupantId) {
    nextPositions[occupantId] = cellToPosition(sourceCell);
  }

  const syncAddedNodes = overrides.addedNodes.map((node) => {
    if (node.id === unitId) {
      return { ...node, position: nextPositions[unitId] };
    }
    if (occupantId && node.id === occupantId) {
      return { ...node, position: nextPositions[occupantId] };
    }
    return node;
  });

  return {
    ...overrides,
    unitPositions: nextPositions,
    addedNodes: syncAddedNodes,
    updatedAt: new Date().toISOString(),
  };
}

export interface EquipmentSymbolOption {
  id: string;
  label: LocalizedText;
  defaultRole: RoleId;
}

export const AVAILABLE_EQUIPMENT_SYMBOLS: EquipmentSymbolOption[] = [
  { id: 'cdu', label: { ja: '常圧蒸留塔（トレイ塔）', en: 'Distillation Tower (CDU)' }, defaultRole: 'separate' },
  { id: 'vdu', label: { ja: '減圧蒸留塔（ワイド塔）', en: 'Vacuum Column (VDU)' }, defaultRole: 'separate' },
  { id: 'desalter', label: { ja: '横型ドラム（脱塩器）', en: 'Electrostatic Drum' }, defaultRole: 'separate' },
  { id: 'crude-tank', label: { ja: '貯蔵タンク（浮屋根）', en: 'Floating-Roof Tank' }, defaultRole: 'logistics' },
  { id: 'naphtha-hdt', label: { ja: '固定床反応器（H₂精製）', en: 'Hydrotreater Reactor' }, defaultRole: 'treat' },
  { id: 'reformer', label: { ja: '多段反応塔（改質）', en: 'Multi-Reactor Train' }, defaultRole: 'convert' },
  { id: 'fcc', label: { ja: '反応器＋再生塔（FCC）', en: 'Reactor + Regenerator' }, defaultRole: 'convert' },
  { id: 'hydrocracker', label: { ja: '高圧二段反応塔（分解）', en: 'Twin High-Pressure Drums' }, defaultRole: 'convert' },
  { id: 'residue-conv', label: { ja: '重質油変換・コークスドラム', en: 'Coker / Residue Drums' }, defaultRole: 'convert' },
  { id: 'asphalt-unit', label: { ja: 'アスファルト槽', en: 'Bitumen Drum' }, defaultRole: 'convert' },
  { id: 'lube-base', label: { ja: '抽出・基油ユニット', en: 'Solvent / Lube Unit' }, defaultRole: 'convert' },
  { id: 'dryer', label: { ja: '乾燥器・コアレッサー', en: 'Dryer / Coalescer' }, defaultRole: 'treat' },
  { id: 'additive', label: { ja: '添加剤注入計量ライン', en: 'Dosing / Additive Line' }, defaultRole: 'blend' },
  { id: 'gas-plant', label: { ja: 'ガス吸収・アミン塔', en: 'Gas / Amine Absorber' }, defaultRole: 'treat' },
  { id: 'sru', label: { ja: '硫黄回収ユニット（S）', en: 'Sulfur Recovery Unit' }, defaultRole: 'treat' },
  { id: 'h2-plant', label: { ja: '水素製造（改質炉）', en: 'Hydrogen Reformer' }, defaultRole: 'utility' },
  { id: 'blender', label: { ja: 'ラインブレンドミキサー', en: 'Inline Blender Mixer' }, defaultRole: 'blend' },
  { id: 'qc-release', label: { ja: '品質試験・ラボ検査', en: 'QC Lab Flask' }, defaultRole: 'logistics' },
  { id: 'loading', label: { ja: '出荷桟橋・ローリー設備', en: 'Marine & Truck Loading' }, defaultRole: 'logistics' },
  { id: 'utilities', label: { ja: '冷却塔・フレア用役', en: 'Cooling Tower & Flare' }, defaultRole: 'utility' },
];

const VALID_ROLES = new Set<RoleId>([
  'separate',
  'treat',
  'convert',
  'blend',
  'logistics',
  'utility',
]);

const VALID_LAYERS = new Set<LayerId>(['L0', 'L1', 'L2', 'L3']);
const VALID_SECTIONS = new Set<PageSectionId>(['hero', 'map', 'toolbar']);
const VALID_UNIT_SECTIONS = new Set<UnitDetailSectionKey>(DEFAULT_UNIT_SECTION_ORDER);

function cleanText(value: unknown, maxLen = 1200): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function cleanLocalized(value: unknown, maxLen = 1200): LocalizedText | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const rec = value as Record<string, unknown>;
  const ja = cleanText(rec.ja, maxLen);
  const en = cleanText(rec.en, maxLen);
  if (!ja && !en) return undefined;
  return {
    ja: ja ?? en ?? '',
    ...(en ? { en } : {}),
  };
}

function cleanId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(cleaned)) return undefined;
  return cleaned;
}

function cleanStringArray(value: unknown, maxItems = 30, maxLen = 120): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .map((item) => cleanText(item, maxLen))
    .filter((item): item is string => Boolean(item))
    .slice(0, maxItems);
  return items;
}

function clampCoord(val: unknown, min: number, max: number): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.round(Math.max(min, Math.min(max, val)));
}

function sanitizeNodePatch(raw: unknown): Partial<NodeItem> | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const patch: Partial<NodeItem> = {};

  if (typeof rec.role === 'string' && VALID_ROLES.has(rec.role as RoleId)) {
    patch.role = rec.role as RoleId;
  }
  if (typeof rec.layer === 'string' && VALID_LAYERS.has(rec.layer as LayerId)) {
    patch.layer = rec.layer as LayerId;
  }
  if (typeof rec.optional === 'boolean') {
    patch.optional = rec.optional;
  }

  const name = cleanLocalized(rec.name, 140);
  if (name) patch.name = name;
  const summary = cleanLocalized(rec.summary, 400);
  if (summary) patch.summary = summary;

  const whyNeeded = cleanLocalized(rec.why_needed, 1200);
  if (whyNeeded) patch.why_needed = whyNeeded;
  const controlPoints = cleanLocalized(rec.control_points, 1200);
  if (controlPoints) patch.control_points = controlPoints;
  const engineerNote = cleanLocalized(rec.engineer_note, 1200);
  if (engineerNote) patch.engineer_note = engineerNote;
  const troubles = cleanLocalized(rec.troubles, 1200);
  if (troubles) patch.troubles = troubles;
  const econ = cleanLocalized(rec.economics_constraint, 1200);
  if (econ) patch.economics_constraint = econ;

  const inputs = cleanStringArray(rec.inputs);
  if (inputs) patch.inputs = inputs;
  const outputs = cleanStringArray(rec.outputs);
  if (outputs) patch.outputs = outputs;

  const symbolId = cleanId(rec.symbolId);
  if (symbolId) patch.symbolId = symbolId;

  const updated = cleanText(rec.updated, 32);
  if (updated) patch.updated = updated;

  return patch;
}

export function sanitizeOverrides(raw: unknown): EditorOverrides {
  const result = createEmptyOverrides();
  if (!raw || typeof raw !== 'object') return result;
  const rec = raw as Record<string, unknown>;

  if (rec.sections && typeof rec.sections === 'object') {
    for (const [key, val] of Object.entries(rec.sections as Record<string, unknown>)) {
      if (!VALID_SECTIONS.has(key as PageSectionId) || !val || typeof val !== 'object') continue;
      const v = val as Record<string, unknown>;
      const sec: SectionOverride = {};
      const title = cleanLocalized(v.title, 180);
      if (title) sec.title = title;
      const description = cleanLocalized(v.description, 800);
      if (description) sec.description = description;
      if (typeof v.visible === 'boolean') sec.visible = v.visible;
      if (Object.keys(sec).length > 0) {
        result.sections[key as PageSectionId] = sec;
      }
    }
  }

  if (Array.isArray(rec.sectionOrder)) {
    const deduped: PageSectionId[] = [];
    for (const item of rec.sectionOrder) {
      if (VALID_SECTIONS.has(item as PageSectionId) && !deduped.includes(item as PageSectionId)) {
        deduped.push(item as PageSectionId);
      }
    }
    for (const fallback of DEFAULT_SECTION_ORDER) {
      if (!deduped.includes(fallback)) deduped.push(fallback);
    }
    result.sectionOrder = deduped;
  }

  if (Array.isArray(rec.unitSectionOrder)) {
    const deduped: UnitDetailSectionKey[] = [];
    for (const item of rec.unitSectionOrder) {
      if (
        VALID_UNIT_SECTIONS.has(item as UnitDetailSectionKey) &&
        !deduped.includes(item as UnitDetailSectionKey)
      ) {
        deduped.push(item as UnitDetailSectionKey);
      }
    }
    for (const fallback of DEFAULT_UNIT_SECTION_ORDER) {
      if (!deduped.includes(fallback)) deduped.push(fallback);
    }
    result.unitSectionOrder = deduped;
  }

  if (rec.unitSectionTitles && typeof rec.unitSectionTitles === 'object') {
    const titles: Partial<Record<UnitDetailSectionKey, LocalizedText>> = {};
    for (const [k, v] of Object.entries(rec.unitSectionTitles as Record<string, unknown>)) {
      if (!VALID_UNIT_SECTIONS.has(k as UnitDetailSectionKey)) continue;
      const loc = cleanLocalized(v, 100);
      if (loc) titles[k as UnitDetailSectionKey] = loc;
    }
    if (Object.keys(titles).length > 0) {
      result.unitSectionTitles = titles;
    }
  }

  if (rec.unitPositions && typeof rec.unitPositions === 'object') {
    for (const [id, pos] of Object.entries(rec.unitPositions as Record<string, unknown>)) {
      const safeId = cleanId(id);
      if (!safeId || !pos || typeof pos !== 'object') continue;
      const p = pos as Record<string, unknown>;
      const x = clampCoord(p.x, 8, 1126);
      const y = clampCoord(p.y, 8, 492);
      if (x !== null && y !== null) {
        result.unitPositions[safeId] = { x, y };
      }
    }
  }

  if (rec.unitSymbols && typeof rec.unitSymbols === 'object') {
    for (const [id, sym] of Object.entries(rec.unitSymbols as Record<string, unknown>)) {
      const safeId = cleanId(id);
      const safeSym = cleanId(sym);
      if (safeId && safeSym) {
        result.unitSymbols[safeId] = safeSym;
      }
    }
  }

  if (rec.updatedNodes && typeof rec.updatedNodes === 'object') {
    for (const [id, patchRaw] of Object.entries(rec.updatedNodes as Record<string, unknown>)) {
      const safeId = cleanId(id);
      const patch = sanitizeNodePatch(patchRaw);
      if (safeId && patch && Object.keys(patch).length > 0) {
        result.updatedNodes[safeId] = patch;
      }
    }
  }

  if (Array.isArray(rec.addedNodes)) {
    const seen = new Set<string>();
    for (const item of rec.addedNodes.slice(0, 50)) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Record<string, unknown>;
      const id = cleanId(r.id);
      if (!id || seen.has(id)) continue;
      const patch = sanitizeNodePatch(r);
      if (!patch || !patch.name || !patch.summary) continue;
      seen.add(id);
      const posObj = r.position && typeof r.position === 'object' ? (r.position as Record<string, unknown>) : null;
      const px = posObj ? clampCoord(posObj.x, 8, 1126) : null;
      const py = posObj ? clampCoord(posObj.y, 8, 492) : null;

      result.addedNodes.push({
        id,
        layer: patch.layer ?? 'L1',
        role: patch.role ?? 'convert',
        optional: patch.optional ?? false,
        name: patch.name,
        summary: patch.summary,
        ...(patch.why_needed ? { why_needed: patch.why_needed } : {}),
        ...(patch.control_points ? { control_points: patch.control_points } : {}),
        ...(patch.engineer_note ? { engineer_note: patch.engineer_note } : {}),
        ...(patch.troubles ? { troubles: patch.troubles } : {}),
        ...(patch.economics_constraint ? { economics_constraint: patch.economics_constraint } : {}),
        ...(patch.inputs ? { inputs: patch.inputs } : {}),
        ...(patch.outputs ? { outputs: patch.outputs } : {}),
        ...(patch.symbolId ? { symbolId: patch.symbolId } : {}),
        ...(px !== null && py !== null ? { position: { x: px, y: py } } : {}),
        updated: patch.updated ?? new Date().toISOString().slice(0, 10),
      });
    }
  }

  if (Array.isArray(rec.deletedNodeIds)) {
    result.deletedNodeIds = Array.from(
      new Set(rec.deletedNodeIds.map(cleanId).filter((id): id is string => Boolean(id)))
    ).slice(0, 50);
  }

  if (Array.isArray(rec.addedEdges)) {
    const seenEdges = new Set<string>();
    for (const item of rec.addedEdges.slice(0, 120)) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Record<string, unknown>;
      const id = cleanId(e.id);
      const from = cleanId(e.from);
      const to = cleanId(e.to);
      if (!id || !from || !to || from === to || seenEdges.has(id)) continue;
      seenEdges.add(id);
      result.addedEdges.push({
        id,
        layer: typeof e.layer === 'string' && VALID_LAYERS.has(e.layer as LayerId) ? (e.layer as LayerId) : 'L1',
        from,
        to,
        ...(cleanText(e.stream, 80) ? { stream: cleanText(e.stream, 80) } : {}),
        ...(typeof e.optional === 'boolean' ? { optional: e.optional } : {}),
      });
    }
  }

  if (Array.isArray(rec.deletedEdgeIds)) {
    result.deletedEdgeIds = Array.from(
      new Set(rec.deletedEdgeIds.map(cleanId).filter((id): id is string => Boolean(id)))
    ).slice(0, 120);
  }

  if (rec.updatedProducts && typeof rec.updatedProducts === 'object') {
    for (const [id, patchRaw] of Object.entries(rec.updatedProducts as Record<string, unknown>)) {
      const safeId = cleanId(id);
      if (!safeId || !patchRaw || typeof patchRaw !== 'object') continue;
      const r = patchRaw as Record<string, unknown>;
      const patch: Partial<ProductItem> = {};
      const name = cleanLocalized(r.name, 140);
      if (name) patch.name = name;
      const note = cleanLocalized(r.note, 600);
      if (note) patch.note = note;
      if (Array.isArray(r.route)) {
        const routeIds = r.route.map(cleanId).filter((nid): nid is string => Boolean(nid)).slice(0, 30);
        if (routeIds.length > 0) patch.route = routeIds;
      }
      const updated = cleanText(r.updated, 32);
      if (updated) patch.updated = updated;
      if (Object.keys(patch).length > 0) {
        result.updatedProducts[safeId] = patch;
      }
    }
  }

  if (rec.updatedConcepts && typeof rec.updatedConcepts === 'object') {
    for (const [id, patchRaw] of Object.entries(rec.updatedConcepts as Record<string, unknown>)) {
      const safeId = cleanId(id);
      if (!safeId || !patchRaw || typeof patchRaw !== 'object') continue;
      const r = patchRaw as Record<string, unknown>;
      const patch: Partial<ConceptItem> = {};
      const name = cleanLocalized(r.name, 140);
      if (name) patch.name = name;
      const summary = cleanLocalized(r.summary, 600);
      if (summary) patch.summary = summary;
      const mechanism = cleanLocalized(r.mechanism, 1500);
      if (mechanism) patch.mechanism = mechanism;
      const keyPoint = cleanLocalized(r.key_point, 600);
      if (keyPoint) patch.key_point = keyPoint;
      const updated = cleanText(r.updated, 32);
      if (updated) patch.updated = updated;
      if (Object.keys(patch).length > 0) {
        result.updatedConcepts[safeId] = patch;
      }
    }
  }

  if (typeof rec.updatedAt === 'string') {
    result.updatedAt = rec.updatedAt.slice(0, 40);
  }

  return result;
}

export function slugifyUnitId(raw: string, existingIds: Set<string>): string {
  const ascii = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = ascii.length >= 2 ? ascii.slice(0, 32) : `custom-unit`;
  if (!existingIds.has(base)) return base;
  let idx = 2;
  while (existingIds.has(`${base}-${idx}`)) {
    idx += 1;
  }
  return `${base}-${idx}`;
}

export function mergeCatalog(
  base: {
    nodes: NodeItem[];
    edges: EdgeItem[];
    products: ProductItem[];
    concepts: ConceptItem[];
  },
  overrides: EditorOverrides
): MergedCatalog {
  const deletedNodes = new Set(overrides.deletedNodeIds);
  const deletedEdges = new Set(overrides.deletedEdgeIds);

  const mergedBaseNodes = base.nodes
    .filter((node) => !deletedNodes.has(node.id))
    .map((node) => {
      const patch = overrides.updatedNodes[node.id];
      const sym = overrides.unitSymbols[node.id] ?? patch?.symbolId ?? node.symbolId;
      const pos = overrides.unitPositions[node.id] ?? patch?.position ?? node.position;
      return {
        ...node,
        ...patch,
        name: patch?.name ?? node.name,
        summary: patch?.summary ?? node.summary,
        ...(sym ? { symbolId: sym } : {}),
        ...(pos ? { position: pos } : {}),
      };
    });

  const baseIds = new Set(mergedBaseNodes.map((n) => n.id));
  const customNodes = overrides.addedNodes
    .filter((node) => !deletedNodes.has(node.id) && !baseIds.has(node.id))
    .map((node) => {
      const patch = overrides.updatedNodes[node.id];
      const sym = overrides.unitSymbols[node.id] ?? patch?.symbolId ?? node.symbolId;
      const pos = overrides.unitPositions[node.id] ?? patch?.position ?? node.position;
      return {
        ...node,
        ...patch,
        name: patch?.name ?? node.name,
        summary: patch?.summary ?? node.summary,
        ...(sym ? { symbolId: sym } : {}),
        ...(pos ? { position: pos } : {}),
      };
    });

  const allNodes = [...mergedBaseNodes, ...customNodes];
  const activeNodeIds = new Set(allNodes.map((n) => n.id));

  const mergedBaseEdges = base.edges.filter(
    (e) =>
      !deletedEdges.has(e.id) &&
      activeNodeIds.has(e.from) &&
      activeNodeIds.has(e.to)
  );
  const baseEdgeIds = new Set(mergedBaseEdges.map((e) => e.id));
  const customEdges = overrides.addedEdges.filter(
    (e) =>
      !deletedEdges.has(e.id) &&
      !baseEdgeIds.has(e.id) &&
      activeNodeIds.has(e.from) &&
      activeNodeIds.has(e.to)
  );

  const mergedProducts = base.products.map((product) => {
    const patch = overrides.updatedProducts[product.id];
    if (!patch) return product;
    const rawRoute = patch.route ?? product.route;
    return {
      ...product,
      ...patch,
      name: patch.name ?? product.name,
      route: rawRoute.filter((id) => activeNodeIds.has(id)),
    };
  });

  const mergedConcepts = base.concepts.map((concept) => {
    const patch = overrides.updatedConcepts[concept.id];
    if (!patch) return concept;
    return {
      ...concept,
      ...patch,
      name: patch.name ?? concept.name,
      summary: patch.summary ?? concept.summary,
    };
  });

  const unitPositions: Record<string, { x: number; y: number }> = { ...overrides.unitPositions };
  for (const node of customNodes) {
    if (node.position && !unitPositions[node.id]) {
      unitPositions[node.id] = node.position;
    }
  }

  const unitSymbols: Record<string, string> = { ...overrides.unitSymbols };
  for (const node of allNodes) {
    if (node.symbolId && !unitSymbols[node.id]) {
      unitSymbols[node.id] = node.symbolId;
    }
  }

  return {
    nodes: allNodes,
    edges: [...mergedBaseEdges, ...customEdges],
    products: mergedProducts,
    concepts: mergedConcepts,
    sections: overrides.sections,
    sectionOrder: overrides.sectionOrder ?? DEFAULT_SECTION_ORDER,
    unitSectionOrder: overrides.unitSectionOrder ?? DEFAULT_UNIT_SECTION_ORDER,
    unitSectionTitles: {
      ...DEFAULT_UNIT_SECTION_TITLES,
      ...(overrides.unitSectionTitles ?? {}),
    },
    unitPositions,
    unitSymbols,
  };
}

export interface UnitUpsertOptions {
  isNew: boolean;
  position?: { x: number; y: number };
  symbolId?: string;
  upstreamIds?: string[];
  downstreamIds?: string[];
}

export function upsertUnitOverride(
  overrides: EditorOverrides,
  unit: NodeItem,
  options: UnitUpsertOptions
): EditorOverrides {
  const today = new Date().toISOString().slice(0, 10);
  const next: EditorOverrides = {
    ...overrides,
    unitPositions: { ...overrides.unitPositions },
    unitSymbols: { ...overrides.unitSymbols },
    updatedNodes: { ...overrides.updatedNodes },
    addedNodes: [...overrides.addedNodes],
    deletedNodeIds: overrides.deletedNodeIds.filter((id) => id !== unit.id),
    addedEdges: [...overrides.addedEdges],
    deletedEdgeIds: [...overrides.deletedEdgeIds],
    updatedAt: new Date().toISOString(),
  };

  if (options.position) {
    next.unitPositions[unit.id] = {
      x: Math.round(Math.max(8, Math.min(1126, options.position.x))),
      y: Math.round(Math.max(8, Math.min(492, options.position.y))),
    };
  }
  if (options.symbolId) {
    next.unitSymbols[unit.id] = options.symbolId;
  }

  const stampedUnit: NodeItem = {
    ...unit,
    ...(options.symbolId ? { symbolId: options.symbolId } : {}),
    ...(options.position ? { position: next.unitPositions[unit.id] } : {}),
    updated: today,
  };

  if (options.isNew) {
    const existingIdx = next.addedNodes.findIndex((n) => n.id === unit.id);
    if (existingIdx >= 0) {
      next.addedNodes[existingIdx] = stampedUnit;
    } else {
      next.addedNodes.push(stampedUnit);
    }
  } else {
    const customIdx = next.addedNodes.findIndex((n) => n.id === unit.id);
    if (customIdx >= 0) {
      next.addedNodes[customIdx] = stampedUnit;
    } else {
      next.updatedNodes[unit.id] = stampedUnit;
    }
  }

  if (options.upstreamIds || options.downstreamIds) {
    next.addedEdges = next.addedEdges.filter(
      (edge) => edge.from !== unit.id && edge.to !== unit.id
    );
    for (const upId of options.upstreamIds ?? []) {
      if (upId && upId !== unit.id) {
        next.addedEdges.push({
          id: `edge-${upId}-to-${unit.id}`.slice(0, 60),
          layer: unit.layer,
          from: upId,
          to: unit.id,
          optional: unit.optional,
        });
      }
    }
    for (const downId of options.downstreamIds ?? []) {
      if (downId && downId !== unit.id) {
        next.addedEdges.push({
          id: `edge-${unit.id}-to-${downId}`.slice(0, 60),
          layer: unit.layer,
          from: unit.id,
          to: downId,
          optional: unit.optional,
        });
      }
    }
  }

  return next;
}

export function deleteUnitOverride(overrides: EditorOverrides, unitId: string): EditorOverrides {
  const isCustom = overrides.addedNodes.some((n) => n.id === unitId);
  const nextAdded = overrides.addedNodes.filter((n) => n.id !== unitId);
  const nextUpdated = { ...overrides.updatedNodes };
  delete nextUpdated[unitId];
  const nextPositions = { ...overrides.unitPositions };
  delete nextPositions[unitId];
  const nextSymbols = { ...overrides.unitSymbols };
  delete nextSymbols[unitId];

  const nextDeleted = isCustom
    ? overrides.deletedNodeIds
    : Array.from(new Set([...overrides.deletedNodeIds, unitId]));

  return {
    ...overrides,
    addedNodes: nextAdded,
    updatedNodes: nextUpdated,
    unitPositions: nextPositions,
    unitSymbols: nextSymbols,
    deletedNodeIds: nextDeleted,
    addedEdges: overrides.addedEdges.filter((e) => e.from !== unitId && e.to !== unitId),
    updatedAt: new Date().toISOString(),
  };
}

export function updateSectionOverride(
  overrides: EditorOverrides,
  sectionId: PageSectionId,
  patch: SectionOverride
): EditorOverrides {
  return {
    ...overrides,
    sections: {
      ...overrides.sections,
      [sectionId]: {
        ...overrides.sections[sectionId],
        ...patch,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function reorderSections(
  overrides: EditorOverrides,
  nextOrder: PageSectionId[]
): EditorOverrides {
  return {
    ...overrides,
    sectionOrder: nextOrder,
    updatedAt: new Date().toISOString(),
  };
}

export function updateProductOverride(
  overrides: EditorOverrides,
  productId: string,
  patch: Partial<ProductItem>
): EditorOverrides {
  return {
    ...overrides,
    updatedProducts: {
      ...overrides.updatedProducts,
      [productId]: {
        ...overrides.updatedProducts[productId],
        ...patch,
        updated: new Date().toISOString().slice(0, 10),
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function updateConceptOverride(
  overrides: EditorOverrides,
  conceptId: string,
  patch: Partial<ConceptItem>
): EditorOverrides {
  return {
    ...overrides,
    updatedConcepts: {
      ...overrides.updatedConcepts,
      [conceptId]: {
        ...overrides.updatedConcepts[conceptId],
        ...patch,
        updated: new Date().toISOString().slice(0, 10),
      },
    },
    updatedAt: new Date().toISOString(),
  };
}
