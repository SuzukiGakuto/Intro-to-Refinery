import type { EdgeItem } from '../../types/data';
import type { RoutedEdge } from '../../utils/mapRouting';
import type { ProductPathwayAnalysis } from '../../utils/refineryGraph';
import { BACKBONE_FLOW_EDGES } from './mapConstants';

const UNIFORM_EDGE_STROKE_WIDTH = 2;

interface MapEdgesLayerProps {
  l1Edges: EdgeItem[];
  routedEdges: Map<string, RoutedEdge>;
  showQcBranch: boolean;
  highlightRoute?: string[];
  pathwayAnalysis?: ProductPathwayAnalysis | null;
  selectedUnitId?: string;
  activeStreamColor: string;
}

export function MapEdgesLayer({
  l1Edges,
  routedEdges,
  showQcBranch,
  highlightRoute,
  pathwayAnalysis,
  selectedUnitId,
  activeStreamColor,
}: MapEdgesLayerProps) {
  const routeSet = pathwayAnalysis
    ? pathwayAnalysis.allHighlightedUnitIds
    : highlightRoute
      ? new Set(highlightRoute)
      : null;

  const isLegacyHighlighted = (from: string, to: string) => {
    if (!highlightRoute) return false;
    for (let i = 0; i < highlightRoute.length - 1; i++) {
      if (highlightRoute[i] === from && highlightRoute[i + 1] === to) {
        return true;
      }
    }
    return false;
  };

  return (
    <>
      {l1Edges.map((edge) => {
        if (!showQcBranch && (edge.from === 'qc-release' || edge.to === 'qc-release')) {
          return null;
        }
        const routed = routedEdges.get(edge.id);
        if (!routed) return null;
        const pathD = routed.pathD;

        const isTrunk = pathwayAnalysis
          ? pathwayAnalysis.trunkEdgeIds.has(edge.id)
          : isLegacyHighlighted(edge.from, edge.to);
        const isBranch = Boolean(pathwayAnalysis?.branchEdgeIds.has(edge.id));
        const isUtilitySupport = Boolean(pathwayAnalysis?.supportUtilityEdgeIds.has(edge.id));
        const isSelectedNeighbor = Boolean(
          !routeSet && selectedUnitId && (edge.from === selectedUnitId || edge.to === selectedUnitId)
        );

        const highlighted = isTrunk || isBranch || isUtilitySupport || isSelectedNeighbor;
        const isOverviewBackbone = !routeSet && !selectedUnitId && BACKBONE_FLOW_EDGES.has(edge.id);
        const dimmed = Boolean(
          (routeSet && !highlighted) ||
            (!routeSet && selectedUnitId && !isSelectedNeighbor)
        );

        const strokeColor = isUtilitySupport
          ? '#0e7490'
          : isTrunk || isBranch
            ? activeStreamColor
            : isSelectedNeighbor
              ? '#0284c7'
              : isOverviewBackbone
                ? '#64748b'
                : '#94a3b8';

        const strokeDasharray = isUtilitySupport
          ? '2.5 3'
          : edge.optional || pathwayAnalysis?.optionalEdgeIds.has(edge.id)
            ? '6 4'
            : isBranch
              ? '8 3'
              : undefined;

        const markerEnd = isUtilitySupport
          ? 'url(#arrow-utility)'
          : isTrunk || isBranch
            ? 'url(#arrow-active)'
            : isSelectedNeighbor
              ? 'url(#arrow-selected)'
              : isOverviewBackbone
                ? 'url(#arrow-backbone)'
                : 'url(#arrow-muted)';

        return (
          <g key={edge.id} opacity={dimmed ? 0.2 : 1}>
            {(isTrunk || isBranch || isSelectedNeighbor) && (
              <path
                d={pathD}
                fill="none"
                stroke="#bae6fd"
                strokeWidth={UNIFORM_EDGE_STROKE_WIDTH + 4}
                strokeLinecap="round"
                opacity={isBranch ? 0.75 : 1}
              />
            )}
            <path
              d={pathD}
              fill="none"
              stroke={strokeColor}
              strokeWidth={UNIFORM_EDGE_STROKE_WIDTH}
              strokeDasharray={strokeDasharray}
              markerEnd={markerEnd}
            />
          </g>
        );
      })}
    </>
  );
}
