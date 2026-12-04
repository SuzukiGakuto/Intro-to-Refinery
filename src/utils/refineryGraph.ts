import type { EdgeItem, Lang, NodeItem, ProductItem } from '../types/data';
import {
  classifyEdgeCategory,
  type EdgeCategory,
  findDirectedBranchPath,
  getUnitProcessSection,
  PROCESS_SECTIONS,
  type ProcessSectionId,
  type ProcessSectionMeta,
} from './processSections';
import { translateStreamLabel } from './streamLabels';

export {
  classifyEdgeCategory,
  getUnitProcessSection,
  PROCESS_SECTIONS,
  type EdgeCategory,
  type ProcessSectionId,
  type ProcessSectionMeta,
};

export interface PathwayStage {
  stepIndex: number;
  unitId: string;
  incomingEdge?: EdgeItem;
  outgoingEdge?: EdgeItem;
  isOptionalStep: boolean;
}

export interface ConvergingBranch {
  blendSourceId: string;
  unitIds: string[];
  edges: EdgeItem[];
  targetUnitId: string;
}

export interface ProductPathwayAnalysis {
  product: ProductItem;
  trunkUnitIds: Set<string>;
  trunkEdgeIds: Set<string>;
  branchUnitIds: Set<string>;
  branchEdgeIds: Set<string>;
  supportUtilityUnitIds: Set<string>;
  supportUtilityEdgeIds: Set<string>;
  optionalUnitIds: Set<string>;
  optionalEdgeIds: Set<string>;
  allHighlightedUnitIds: Set<string>;
  allHighlightedEdgeIds: Set<string>;
  convergingNodeIds: Set<string>;
  branchingNodeIds: Set<string>;
  stages: PathwayStage[];
  convergingBranches: ConvergingBranch[];
}

export function analyzeProductPathway(
  product: ProductItem,
  nodes: NodeItem[],
  edges: EdgeItem[],
  showQcBranch = true
): ProductPathwayAnalysis {
  const l1Nodes = nodes.filter((n) => n.layer === 'L1');
  const l1Edges = edges.filter(
    (e) => e.layer === 'L1' && (showQcBranch || (e.from !== 'qc-release' && e.to !== 'qc-release'))
  );
  const nodeById = new Map(l1Nodes.map((n) => [n.id, n]));

  const trunkUnitIds = new Set(product.route);
  const trunkEdgeIds = new Set<string>();
  const optionalStepSet = new Set(product.optional_steps ?? []);
  const optionalUnitIds = new Set<string>();
  const optionalEdgeIds = new Set<string>();

  for (const id of product.route) {
    if (optionalStepSet.has(id) || nodeById.get(id)?.optional) {
      optionalUnitIds.add(id);
    }
  }

  const edgeByPair = new Map<string, EdgeItem>();
  for (const edge of l1Edges) {
    edgeByPair.set(`${edge.from}->${edge.to}`, edge);
  }

  const stages: PathwayStage[] = product.route.map((unitId, idx) => {
    const prevId = idx > 0 ? product.route[idx - 1] : undefined;
    const nextId = idx < product.route.length - 1 ? product.route[idx + 1] : undefined;
    const incomingEdge = prevId ? edgeByPair.get(`${prevId}->${unitId}`) : undefined;
    const outgoingEdge = nextId ? edgeByPair.get(`${unitId}->${nextId}`) : undefined;
    if (incomingEdge) {
      trunkEdgeIds.add(incomingEdge.id);
      if (
        incomingEdge.optional ||
        optionalStepSet.has(unitId) ||
        (prevId ? optionalStepSet.has(prevId) : false)
      ) {
        optionalEdgeIds.add(incomingEdge.id);
      }
    }
    return {
      stepIndex: idx,
      unitId,
      incomingEdge,
      outgoingEdge,
      isOptionalStep: optionalUnitIds.has(unitId),
    };
  });

  const branchUnitIds = new Set<string>();
  const branchEdgeIds = new Set<string>();
  const convergingBranches: ConvergingBranch[] = [];

  for (const sourceId of product.blend_sources ?? []) {
    const branch = findDirectedBranchPath(trunkUnitIds, sourceId, l1Edges);
    if (!branch) continue;
    convergingBranches.push({
      blendSourceId: sourceId,
      unitIds: branch.unitIds,
      edges: branch.edges,
      targetUnitId: branch.targetUnitId,
    });
    for (const uId of branch.unitIds) {
      if (!trunkUnitIds.has(uId)) {
        branchUnitIds.add(uId);
        if (nodeById.get(uId)?.optional) optionalUnitIds.add(uId);
      }
    }
    for (const e of branch.edges) {
      if (!trunkEdgeIds.has(e.id)) {
        branchEdgeIds.add(e.id);
        if (e.optional) optionalEdgeIds.add(e.id);
      }
    }
  }

  // Optional QC Release spur if product passes through product-tank and QC is shown
  if (showQcBranch && trunkUnitIds.has('product-tank')) {
    const qcEdge = edgeByPair.get('product-tank->qc-release');
    if (qcEdge) {
      branchUnitIds.add('qc-release');
      branchEdgeIds.add(qcEdge.id);
      optionalUnitIds.add('qc-release');
      optionalEdgeIds.add(qcEdge.id);
    }
  }

  // Supporting utility feeds directly connected into any active pathway node (e.g. h2-plant -> kero-hdt)
  const supportUtilityUnitIds = new Set<string>();
  const supportUtilityEdgeIds = new Set<string>();
  for (const edge of l1Edges) {
    if (classifyEdgeCategory(edge, nodeById) !== 'utility') continue;
    if (
      (trunkUnitIds.has(edge.to) || branchUnitIds.has(edge.to)) &&
      !trunkUnitIds.has(edge.from) &&
      !branchUnitIds.has(edge.from)
    ) {
      supportUtilityUnitIds.add(edge.from);
      supportUtilityEdgeIds.add(edge.id);
    }
  }

  const allHighlightedUnitIds = new Set([
    ...trunkUnitIds,
    ...branchUnitIds,
    ...supportUtilityUnitIds,
  ]);
  const allHighlightedEdgeIds = new Set([
    ...trunkEdgeIds,
    ...branchEdgeIds,
    ...supportUtilityEdgeIds,
  ]);

  // Identify branching and converging nodes along main material flow (excluding utility feeds)
  const activeMaterialEdges = l1Edges.filter(
    (e) => trunkEdgeIds.has(e.id) || branchEdgeIds.has(e.id)
  );
  const inCounts = new Map<string, number>();
  const outCounts = new Map<string, number>();
  for (const e of activeMaterialEdges) {
    inCounts.set(e.to, (inCounts.get(e.to) ?? 0) + 1);
    outCounts.set(e.from, (outCounts.get(e.from) ?? 0) + 1);
  }
  const convergingNodeIds = new Set<string>();
  const branchingNodeIds = new Set<string>();
  for (const [id, count] of inCounts.entries()) {
    if (count >= 2) convergingNodeIds.add(id);
  }
  for (const [id, count] of outCounts.entries()) {
    if (count >= 2) branchingNodeIds.add(id);
  }

  return {
    product,
    trunkUnitIds,
    trunkEdgeIds,
    branchUnitIds,
    branchEdgeIds,
    supportUtilityUnitIds,
    supportUtilityEdgeIds,
    optionalUnitIds,
    optionalEdgeIds,
    allHighlightedUnitIds,
    allHighlightedEdgeIds,
    convergingNodeIds,
    branchingNodeIds,
    stages,
    convergingBranches,
  };
}

export interface ConnectedEdgeItem {
  unit: NodeItem;
  edge: EdgeItem;
  streamLabel: string;
  isInActiveProduct: boolean;
  isUtility: boolean;
  isOptional: boolean;
}

export interface ProductRelationItem {
  product: ProductItem;
  relation: 'trunk' | 'blend-source' | 'optional-step';
}

export interface UnitConnectivityContext {
  unit: NodeItem;
  section: ProcessSectionMeta;
  upstream: ConnectedEdgeItem[];
  downstream: ConnectedEdgeItem[];
  relatedProducts: ProductRelationItem[];
  roleInSelectedProduct: {
    product: ProductItem;
    status: 'trunk' | 'branch' | 'utility-support' | 'outside';
    stepIndex?: number;
    totalSteps?: number;
    isOptional?: boolean;
    incomingStreamLabel?: string;
    outgoingStreamLabel?: string;
    convergesFromLabels?: string[];
  } | null;
}

export function getUnitConnectivityContext(
  unitId: string,
  nodes: NodeItem[],
  edges: EdgeItem[],
  products: ProductItem[],
  activePathway: ProductPathwayAnalysis | null,
  lang: Lang,
  showQcBranch = true
): UnitConnectivityContext | null {
  const l1Nodes = nodes.filter((n) => n.layer === 'L1');
  const nodeById = new Map(l1Nodes.map((n) => [n.id, n]));
  const unit = nodeById.get(unitId);
  if (!unit) return null;

  const l1Edges = edges.filter(
    (e) => e.layer === 'L1' && (showQcBranch || (e.from !== 'qc-release' && e.to !== 'qc-release'))
  );

  const upstream: ConnectedEdgeItem[] = [];
  const downstream: ConnectedEdgeItem[] = [];

  for (const edge of l1Edges) {
    const category = classifyEdgeCategory(edge, nodeById);
    const streamLabel = translateStreamLabel(edge.stream, lang);
    const active = activePathway ? activePathway.allHighlightedEdgeIds.has(edge.id) : false;

    if (edge.to === unitId) {
      const fromUnit = nodeById.get(edge.from);
      if (fromUnit) {
        upstream.push({
          unit: fromUnit,
          edge,
          streamLabel,
          isInActiveProduct: active,
          isUtility: category === 'utility',
          isOptional: Boolean(edge.optional),
        });
      }
    }
    if (edge.from === unitId) {
      const toUnit = nodeById.get(edge.to);
      if (toUnit) {
        downstream.push({
          unit: toUnit,
          edge,
          streamLabel,
          isInActiveProduct: active,
          isUtility: category === 'utility',
          isOptional: Boolean(edge.optional),
        });
      }
    }
  }

  const relatedProducts: ProductRelationItem[] = [];
  for (const prod of products) {
    if (prod.blend_sources?.includes(unitId)) {
      relatedProducts.push({ product: prod, relation: 'blend-source' });
    } else if (prod.optional_steps?.includes(unitId)) {
      relatedProducts.push({ product: prod, relation: 'optional-step' });
    } else if (prod.route.includes(unitId)) {
      relatedProducts.push({ product: prod, relation: 'trunk' });
    }
  }

  let roleInSelectedProduct: UnitConnectivityContext['roleInSelectedProduct'] = null;
  if (activePathway) {
    const stage = activePathway.stages.find((s) => s.unitId === unitId);
    const convergesFromLabels = activePathway.convergingNodeIds.has(unitId)
      ? upstream
          .filter((item) => activePathway.trunkEdgeIds.has(item.edge.id) || activePathway.branchEdgeIds.has(item.edge.id))
          .map((item) => item.streamLabel || item.unit.id)
      : undefined;

    if (stage) {
      roleInSelectedProduct = {
        product: activePathway.product,
        status: 'trunk',
        stepIndex: stage.stepIndex,
        totalSteps: activePathway.stages.length,
        isOptional: stage.isOptionalStep,
        incomingStreamLabel: stage.incomingEdge ? translateStreamLabel(stage.incomingEdge.stream, lang) : undefined,
        outgoingStreamLabel: stage.outgoingEdge ? translateStreamLabel(stage.outgoingEdge.stream, lang) : undefined,
        convergesFromLabels,
      };
    } else if (activePathway.branchUnitIds.has(unitId)) {
      const relevantIn = upstream.find((u) => activePathway.branchEdgeIds.has(u.edge.id));
      const relevantOut = downstream.find((d) => activePathway.branchEdgeIds.has(d.edge.id));
      roleInSelectedProduct = {
        product: activePathway.product,
        status: 'branch',
        isOptional: activePathway.optionalUnitIds.has(unitId),
        incomingStreamLabel: relevantIn?.streamLabel,
        outgoingStreamLabel: relevantOut?.streamLabel,
      };
    } else if (activePathway.supportUtilityUnitIds.has(unitId)) {
      const relevantOut = downstream.find((d) => activePathway.supportUtilityEdgeIds.has(d.edge.id));
      roleInSelectedProduct = {
        product: activePathway.product,
        status: 'utility-support',
        outgoingStreamLabel: relevantOut?.streamLabel,
      };
    } else {
      roleInSelectedProduct = {
        product: activePathway.product,
        status: 'outside',
      };
    }
  }

  return {
    unit,
    section: getUnitProcessSection(unit.id, unit.role),
    upstream,
    downstream,
    relatedProducts,
    roleInSelectedProduct,
  };
}
