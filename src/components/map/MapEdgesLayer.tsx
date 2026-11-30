import type { EdgeItem } from '../../types/data';
import type { RoutedEdge } from '../../utils/mapRouting';
import type { FractionYieldResult } from '../../utils/model';
import { BACKBONE_FLOW_EDGES, getStreamThickness } from './mapConstants';

interface MapEdgesLayerProps {
  l1Edges: EdgeItem[];
  routedEdges: Map<string, RoutedEdge>;
  showQcBranch: boolean;
  highlightRoute?: string[];
  activeStreamColor: string;
  yields: FractionYieldResult;
  reduceMotion: boolean;
}

export function MapEdgesLayer({
  l1Edges,
  routedEdges,
  showQcBranch,
  highlightRoute,
  activeStreamColor,
  yields,
  reduceMotion,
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
        const baseWidth = getStreamThickness(edge.from, edge.to, yields);
        const strokeWidth = highlighted ? baseWidth + 0.6 : isOverviewBackbone ? baseWidth : 1.7;

        return (
          <g key={edge.id} opacity={dimmed ? 0.2 : 1}>
            {highlighted && (
              <path
                d={pathD}
                fill="none"
                stroke="#bae6fd"
                strokeWidth={strokeWidth + 4}
                strokeLinecap="round"
              />
            )}
            <path
              d={pathD}
              fill="none"
              stroke={highlighted ? activeStreamColor : isOverviewBackbone ? '#64748b' : '#94a3b8'}
              strokeWidth={strokeWidth}
              strokeDasharray={edge.optional ? '6 4' : undefined}
              markerEnd={highlighted ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
            />
            {(highlighted || isOverviewBackbone) && !reduceMotion && !edge.optional && (
              <path
                d={pathD}
                fill="none"
                stroke={highlighted ? '#ffffff' : '#bae6fd'}
                strokeOpacity={highlighted ? 0.9 : 0.75}
                strokeWidth={Math.max(1.2, strokeWidth * 0.42)}
                strokeDasharray="6 8"
                className="animate-stream-flow"
              />
            )}
            {highlighted && !reduceMotion && (
              <circle
                r={Math.min(4.5, Math.max(3, strokeWidth * 0.72))}
                fill={activeStreamColor}
                stroke="#ffffff"
                strokeWidth="1.2"
                data-testid={`particle-${edge.id}`}
              >
                <animateMotion dur="1.7s" repeatCount="indefinite" path={pathD} />
              </circle>
            )}
          </g>
        );
      })}
    </>
  );
}
