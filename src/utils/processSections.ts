import type { EdgeItem, LocalizedText, NodeItem, RoleId } from '../types/data';

export type ProcessSectionId =
  | 'receipt'
  | 'atmospheric'
  | 'vacuum'
  | 'treating'
  | 'conversion'
  | 'h2-sulfur'
  | 'blending'
  | 'logistics'
  | 'utilities';

export interface ProcessSectionMeta {
  id: ProcessSectionId;
  order: number;
  label: LocalizedText;
  shortLabel: LocalizedText;
  accentHex: string;
}

export const PROCESS_SECTIONS: Record<ProcessSectionId, ProcessSectionMeta> = {
  receipt: {
    id: 'receipt',
    order: 1,
    label: { ja: '原油受入・脱塩', en: 'Crude Receipt & Desalting' },
    shortLabel: { ja: '1. 受入・脱塩', en: '1. Receipt' },
    accentHex: '#475569',
  },
  atmospheric: {
    id: 'atmospheric',
    order: 2,
    label: { ja: '常圧蒸留', en: 'Atmospheric Distillation' },
    shortLabel: { ja: '2. 常圧蒸留', en: '2. CDU' },
    accentHex: '#0369a1',
  },
  vacuum: {
    id: 'vacuum',
    order: 3,
    label: { ja: '減圧蒸留・重質残油', en: 'Vacuum & Residue Processing' },
    shortLabel: { ja: '3. 減圧・重質油', en: '3. Vacuum' },
    accentHex: '#b45309',
  },
  treating: {
    id: 'treating',
    order: 4,
    label: { ja: '水素化精製・仕上げ', en: 'Hydrotreating & Treating' },
    shortLabel: { ja: '4. 水素化精製', en: '4. Treating' },
    accentHex: '#0f766e',
  },
  conversion: {
    id: 'conversion',
    order: 5,
    label: { ja: '改質・分解（転換）', en: 'Conversion & Upgrading' },
    shortLabel: { ja: '5. 改質・分解', en: '5. Conversion' },
    accentHex: '#c2410c',
  },
  'h2-sulfur': {
    id: 'h2-sulfur',
    order: 6,
    label: { ja: 'ガス・水素・硫黄回収', en: 'Gas, H2 & Sulfur Systems' },
    shortLabel: { ja: '6. H2・硫黄', en: '6. H2/Sulfur' },
    accentHex: '#0e7490',
  },
  blending: {
    id: 'blending',
    order: 7,
    label: { ja: 'ブレンド・添加・基油', en: 'Blending & Finishing' },
    shortLabel: { ja: '7. 調合・添加', en: '7. Blending' },
    accentHex: '#4338ca',
  },
  logistics: {
    id: 'logistics',
    order: 8,
    label: { ja: '製品貯蔵・QC・出荷', en: 'Storage, QC & Dispatch' },
    shortLabel: { ja: '8. 貯蔵・出荷', en: '8. Dispatch' },
    accentHex: '#334155',
  },
  utilities: {
    id: 'utilities',
    order: 9,
    label: { ja: '用役（蒸気・電力・安全）', en: 'Supporting Utilities' },
    shortLabel: { ja: '9. 用役', en: '9. Utilities' },
    accentHex: '#64748b',
  },
};

const UNIT_TO_SECTION: Record<string, ProcessSectionId> = {
  'crude-tank': 'receipt',
  desalter: 'receipt',
  cdu: 'atmospheric',
  vdu: 'vacuum',
  'residue-conv': 'vacuum',
  'asphalt-unit': 'vacuum',
  'naphtha-hdt': 'treating',
  'kero-hdt': 'treating',
  'diesel-hdt': 'treating',
  dryer: 'treating',
  reformer: 'conversion',
  fcc: 'conversion',
  hydrocracker: 'conversion',
  'gas-plant': 'h2-sulfur',
  sru: 'h2-sulfur',
  'h2-plant': 'h2-sulfur',
  additive: 'blending',
  blender: 'blending',
  'lube-base': 'blending',
  'product-tank': 'logistics',
  'qc-release': 'logistics',
  loading: 'logistics',
  utilities: 'utilities',
};

const ROLE_DEFAULT_SECTION: Record<RoleId, ProcessSectionId> = {
  separate: 'atmospheric',
  treat: 'treating',
  convert: 'conversion',
  blend: 'blending',
  logistics: 'logistics',
  utility: 'utilities',
};

export function getUnitProcessSection(unitId: string, fallbackRole: RoleId = 'convert'): ProcessSectionMeta {
  const sectionId = UNIT_TO_SECTION[unitId] ?? ROLE_DEFAULT_SECTION[fallbackRole];
  return PROCESS_SECTIONS[sectionId];
}

export type EdgeCategory = 'material' | 'optional' | 'utility';

export function classifyEdgeCategory(
  edge: EdgeItem,
  nodeById: ReadonlyMap<string, NodeItem>
): EdgeCategory {
  if (edge.optional) return 'optional';
  const fromNode = nodeById.get(edge.from);
  const toNode = nodeById.get(edge.to);
  if (fromNode?.role === 'utility' || toNode?.role === 'utility') {
    return 'utility';
  }
  return 'material';
}

export function findDirectedBranchPath(
  trunkSet: ReadonlySet<string>,
  seedUnitId: string,
  edges: EdgeItem[]
): { unitIds: string[]; edges: EdgeItem[]; targetUnitId: string } | null {
  if (trunkSet.has(seedUnitId)) return null;

  const incomingQueue: Array<{ nodeId: string; pathNodes: string[]; pathEdges: EdgeItem[] }> = [];
  for (const trunkId of trunkSet) {
    incomingQueue.push({ nodeId: trunkId, pathNodes: [trunkId], pathEdges: [] });
  }
  const visitedUp = new Set<string>(trunkSet);
  let upstreamMatch: { pathNodes: string[]; pathEdges: EdgeItem[] } | null = null;

  while (incomingQueue.length > 0) {
    const current = incomingQueue.shift()!;
    for (const edge of edges) {
      if (edge.from !== current.nodeId) continue;
      if (edge.to === seedUnitId) {
        upstreamMatch = {
          pathNodes: [...current.pathNodes, seedUnitId],
          pathEdges: [...current.pathEdges, edge],
        };
        break;
      }
      if (!trunkSet.has(edge.to) && !visitedUp.has(edge.to)) {
        visitedUp.add(edge.to);
        incomingQueue.push({
          nodeId: edge.to,
          pathNodes: [...current.pathNodes, edge.to],
          pathEdges: [...current.pathEdges, edge],
        });
      }
    }
    if (upstreamMatch) break;
  }

  const downQueue: Array<{ nodeId: string; pathNodes: string[]; pathEdges: EdgeItem[] }> = [
    { nodeId: seedUnitId, pathNodes: [seedUnitId], pathEdges: [] },
  ];
  const visitedDown = new Set<string>([seedUnitId]);
  let downstreamMatch: { targetUnitId: string; pathNodes: string[]; pathEdges: EdgeItem[] } | null =
    null;

  while (downQueue.length > 0) {
    const current = downQueue.shift()!;
    for (const edge of edges) {
      if (edge.from !== current.nodeId) continue;
      if (trunkSet.has(edge.to)) {
        downstreamMatch = {
          targetUnitId: edge.to,
          pathNodes: [...current.pathNodes, edge.to],
          pathEdges: [...current.pathEdges, edge],
        };
        break;
      }
      if (!visitedDown.has(edge.to)) {
        visitedDown.add(edge.to);
        downQueue.push({
          nodeId: edge.to,
          pathNodes: [...current.pathNodes, edge.to],
          pathEdges: [...current.pathEdges, edge],
        });
      }
    }
    if (downstreamMatch) break;
  }

  if (!upstreamMatch && !downstreamMatch) return null;

  const combinedUnits: string[] = [];
  const combinedEdges: EdgeItem[] = [];
  if (upstreamMatch) {
    combinedUnits.push(...upstreamMatch.pathNodes);
    combinedEdges.push(...upstreamMatch.pathEdges);
  } else {
    combinedUnits.push(seedUnitId);
  }
  if (downstreamMatch) {
    combinedUnits.push(...downstreamMatch.pathNodes.slice(1));
    combinedEdges.push(...downstreamMatch.pathEdges);
  }

  return {
    unitIds: combinedUnits,
    edges: combinedEdges,
    targetUnitId: downstreamMatch?.targetUnitId ?? seedUnitId,
  };
}
