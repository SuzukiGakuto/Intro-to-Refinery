import type React from 'react';
import { i18nByLang, pickText } from '../../data';
import type { GridCell, Lang, NodeItem } from '../../types/data';
import { cellToPosition, MAP_NODE_H, MAP_NODE_W } from '../../utils/mapGrid';
import { UnitSymbolGroup } from '../UnitSymbolSvg';
import {
  MAX_SCHEMATIC_LABEL_CHARS,
  ROLE_COLORS,
  SCHEMATIC_SHORT_LABELS,
} from './mapConstants';

interface MapUnitNodeProps {
  node: NodeItem;
  cell?: GridCell;
  lang: Lang;
  resolvedSymbolId?: string;
  routeIdx: number;
  inRoute: boolean;
  pathwayRole?: 'trunk' | 'branch' | 'utility-support' | 'outside' | 'overview';
  isNeighbor?: boolean;
  isConverging?: boolean;
  roleMatched: boolean;
  isActiveStep: boolean;
  isAffected: boolean;
  isBeingDragged: boolean;
  isHovered: boolean;
  activeStreamColor: string;
  dynamicRatio?: number;
  editorActive: boolean;
  pickingMapPosition: boolean;
  onHoverChange: (id: string | null) => void;
  onPointerDown: (unitId: string, e: React.PointerEvent<Element>) => void;
  onSelect: (unitId: string) => void;
}

export function MapUnitNode({
  node,
  cell,
  lang,
  resolvedSymbolId,
  routeIdx,
  inRoute,
  pathwayRole = 'overview',
  isNeighbor = false,
  isConverging = false,
  roleMatched,
  isActiveStep,
  isAffected,
  isBeingDragged,
  isHovered,
  activeStreamColor,
  dynamicRatio,
  editorActive,
  pickingMapPosition,
  onHoverChange,
  onPointerDown,
  onSelect,
}: MapUnitNodeProps) {
  const m = i18nByLang[lang].ui.map;
  const pos = cell ? cellToPosition(cell) : { x: 748, y: 198 };
  const isHighlighted = (inRoute || isNeighbor) && roleMatched;
  const frameOpacity = isBeingDragged
    ? 0.35
    : isActiveStep || isHighlighted
      ? 1
      : isNeighbor
        ? 0.92
        : 0.45;
  const labelOpacity = isBeingDragged ? 0.45 : isHighlighted ? 1 : 0.92;
  const roleStyle = ROLE_COLORS[node.role];
  const label = pickText(node.name, lang);
  const shortOverride = SCHEMATIC_SHORT_LABELS[node.id]?.[lang];
  const maxChars = MAX_SCHEMATIC_LABEL_CHARS[lang];
  const rawShort = shortOverride ?? label;
  const shortLabel = rawShort.length > maxChars ? `${rawShort.slice(0, maxChars)}…` : rawShort;

  return (
    <a
      data-node-id={node.id}
      data-box-col={cell?.col}
      data-box-row={cell?.row}
      data-pathway-role={pathwayRole}
      href={`/unit/${node.id}/`}
      draggable={false}
      onDragStart={(e) => {
        if (editorActive) e.preventDefault();
      }}
      aria-label={`${label} (${node.role})`}
      onMouseEnter={() => onHoverChange(node.id)}
      onMouseLeave={() => onHoverChange(null)}
      onFocus={() => onHoverChange(node.id)}
      onBlur={() => onHoverChange(null)}
      onPointerDown={(e) => onPointerDown(node.id, e)}
      onClick={(e) => {
        e.preventDefault();
        onSelect(node.id);
      }}
      className={`${
        editorActive && !pickingMapPosition ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      } focus-visible:outline-2 focus-visible:outline-sky-700`}
    >
      <g>
        <g opacity={frameOpacity}>
        {isActiveStep && (
          <rect
            x={pos.x - 4}
            y={pos.y - 4}
            width={MAP_NODE_W + 8}
            height={MAP_NODE_H + 8}
            rx={11}
            fill="none"
            stroke={activeStreamColor}
            strokeWidth={2.5}
            opacity={0.55}
          />
        )}

        {isAffected && (
          <rect
            x={pos.x - 5}
            y={pos.y - 5}
            width={MAP_NODE_W + 10}
            height={MAP_NODE_H + 10}
            rx={12}
            fill="none"
            stroke="#dc2626"
            strokeWidth={2.2}
            strokeDasharray="5 3"
          />
        )}

        {/* Unit Card Frame */}
        <rect
          x={pos.x}
          y={pos.y}
          width={MAP_NODE_W}
          height={MAP_NODE_H}
          rx={8}
          fill={isActiveStep ? '#e0f2fe' : isHovered ? '#f8fafc' : '#ffffff'}
          stroke={
            isActiveStep
              ? activeStreamColor
              : isNeighbor
                ? '#0284c7'
                : pathwayRole === 'utility-support'
                  ? '#0e7490'
                  : roleStyle.stroke
          }
          strokeWidth={isActiveStep ? 2.4 : isNeighbor ? 2 : 1.5}
          strokeDasharray={node.optional ? '5 3.5' : undefined}
        />

        {/* Subtle tinted top symbol bay */}
        <rect
          x={pos.x + 1.5}
          y={pos.y + 1.5}
          width={MAP_NODE_W - 3}
          height={35}
          rx={6.5}
          fill={roleStyle.fill}
          opacity={0.65}
        />

        {/* Custom Industrial Equipment Icon / Silhouette */}
        <UnitSymbolGroup
          unitId={node.id}
          symbolId={resolvedSymbolId}
          role={node.role}
          cx={pos.x + MAP_NODE_W / 2}
          y={pos.y + 3}
          dynamicRatio={dynamicRatio}
        />

        {/* Drag grip dots in Editor Mode */}
        {editorActive && !pickingMapPosition && (
          <g opacity={0.55}>
            <circle cx={pos.x + MAP_NODE_W - 11} cy={pos.y + 10} r={1.3} fill="#475569" />
            <circle cx={pos.x + MAP_NODE_W - 7} cy={pos.y + 10} r={1.3} fill="#475569" />
            <circle cx={pos.x + MAP_NODE_W - 11} cy={pos.y + 15} r={1.3} fill="#475569" />
            <circle cx={pos.x + MAP_NODE_W - 7} cy={pos.y + 15} r={1.3} fill="#475569" />
          </g>
        )}

        {/* Step Order Badge */}
        {routeIdx !== -1 && (
          <g>
            <circle cx={pos.x + 13} cy={pos.y + 13} r={9} fill={activeStreamColor} />
            <text
              x={pos.x + 13}
              y={pos.y + 16.5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="#ffffff"
            >
              {routeIdx + 1}
            </text>
          </g>
        )}

        {/* Branch / Utility Support Badge */}
        {routeIdx === -1 && (pathwayRole === 'branch' || pathwayRole === 'utility-support') && (
          <g>
            <rect
              x={pos.x + 4}
              y={pos.y + 4}
              width={pathwayRole === 'utility-support' ? 22 : 18}
              height={15}
              rx={4}
              fill={pathwayRole === 'utility-support' ? '#0e7490' : activeStreamColor}
            />
            <text
              x={pos.x + (pathwayRole === 'utility-support' ? 15 : 13)}
              y={pos.y + 14.5}
              textAnchor="middle"
              fontSize={8.5}
              fontWeight={700}
              fill="#ffffff"
            >
              {pathwayRole === 'utility-support' ? 'H2' : '+'}
            </text>
          </g>
        )}

        {/* Converging node indicator (e.g. Blender receiving multiple streams) */}
        {isConverging && !isAffected && (
          <g>
            <rect
              x={pos.x + MAP_NODE_W - 22}
              y={pos.y + 4}
              width={18}
              height={15}
              rx={4}
              fill="#0f172a"
              opacity={0.85}
            />
            <text
              x={pos.x + MAP_NODE_W - 13}
              y={pos.y + 14.5}
              textAnchor="middle"
              fontSize={9}
              fontWeight={700}
              fill="#ffffff"
            >
              ⇄
            </text>
          </g>
        )}

        {/* Warning indicator */}
        {isAffected && (
          <g>
            <circle cx={pos.x + MAP_NODE_W - 12} cy={pos.y + 12} r={8} fill="#dc2626" />
            <text
              x={pos.x + MAP_NODE_W - 12}
              y={pos.y + 15.5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="#ffffff"
            >
              !
            </text>
          </g>
        )}

        </g>

        {/* Unit Title (kept legible even when dimmed for >=4.5:1 WCAG contrast) */}
        <text
          x={pos.x + MAP_NODE_W / 2}
          y={pos.y + 49}
          textAnchor="middle"
          fontSize={10.2}
          fontWeight={700}
          fill={isHighlighted ? '#0f172a' : '#334155'}
          opacity={labelOpacity}
        >
          {shortLabel}
        </text>

        {/* Role / Optional tag */}
        <text
          x={pos.x + MAP_NODE_W / 2}
          y={pos.y + 60.5}
          textAnchor="middle"
          fontSize={8.2}
          fontWeight={500}
          fill="#475569"
          opacity={labelOpacity}
        >
          {node.optional ? `${node.role} · ${m.optional_suffix}` : node.role}
        </text>
      </g>
    </a>
  );
}
