import type { EdgeItem } from '../../types/data';
import type { RoutedEdge } from '../../utils/mapRouting';
import { BACKBONE_FLOW_EDGES } from './mapConstants';

const UNIFORM_EDGE_STROKE_WIDTH = 2;

interface MapEdgesLayerProps {
  l1Edges: EdgeItem[];
  routedEdges: Map<string, RoutedEdge>;
  showQcBranch: boolean;
  highlightRoute?: string[];
  activeStreamColor: string;
}

export function MapEdgesLayer({
  l1Edges,
  routedEdges,
  showQcBranch,
  highlightRoute,
  activeStreamColor,
}: MapEdgesLayerProps) {
  const routeSet = highlightRoute ? new Set(highlightRoute) : null;

  const isEdgeHighlighted = (from: string, to: string) => {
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
        const highlighted = isEdgeHighlighted(edge.from, edge.to);
        const isOverviewBackbone = !routeSet && BACKBONE_FLOW_EDGES.has(edge.id);
        const dimmed = Boolean(routeSet && !highlighted);

        return (
          <g key={edge.id} opacity={dimmed ? 0.2 : 1}>
            {highlighted && (
              <path
                d={pathD}
                fill="none"
                stroke="#bae6fd"
                strokeWidth={UNIFORM_EDGE_STROKE_WIDTH + 4}
                strokeLinecap="round"
              />
            )}
            <path
              d={pathD}
              fill="none"
              stroke={highlighted ? activeStreamColor : isOverviewBackbone ? '#64748b' : '#94a3b8'}
              strokeWidth={UNIFORM_EDGE_STROKE_WIDTH}
              strokeDasharray={edge.optional ? '6 4' : undefined}
              markerEnd={
                highlighted
                  ? 'url(#arrow-active)'
                  : isOverviewBackbone
                    ? 'url(#arrow-backbone)'
                    : 'url(#arrow-muted)'
              }
            />
          </g>
        );
      })}
    </>
  );
}
