import { i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import { getBoxRect, MAP_COL_STEP, MAP_GRID_ORIGIN_X, MAP_NODE_W } from '../../utils/mapGrid';
import { PROCESS_SECTIONS, type ProcessSectionId } from '../../utils/refineryGraph';

interface MapSectionZonesProps {
  lang: Lang;
  selectedSectionId?: ProcessSectionId | null;
}

interface ZoneCluster {
  sectionId: ProcessSectionId;
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  labelPos: 'top' | 'bottom';
}

const ZONE_CLUSTERS: ZoneCluster[] = [
  { sectionId: 'receipt', minCol: 0, maxCol: 1, minRow: 2, maxRow: 2, labelPos: 'top' },
  { sectionId: 'atmospheric', minCol: 2, maxCol: 2, minRow: 2, maxRow: 2, labelPos: 'top' },
  { sectionId: 'utilities', minCol: 2, maxCol: 2, minRow: 4, maxRow: 5, labelPos: 'bottom' },
  { sectionId: 'h2-sulfur', minCol: 3, maxCol: 4, minRow: 0, maxRow: 0, labelPos: 'top' },
  { sectionId: 'treating', minCol: 3, maxCol: 3, minRow: 1, maxRow: 3, labelPos: 'top' },
  { sectionId: 'vacuum', minCol: 3, maxCol: 3, minRow: 4, maxRow: 5, labelPos: 'bottom' },
  { sectionId: 'logistics', minCol: 6, maxCol: 6, minRow: 1, maxRow: 4, labelPos: 'top' },
];

export function MapSectionZones({ lang, selectedSectionId }: MapSectionZonesProps) {
  const mx = i18nByLang[lang].ui.map_explorer;

  const columnHeaders: Array<{ colStart: number; colSpan: number; label: string }> = [
    { colStart: 0, colSpan: 2, label: mx.stage_col_1 },
    { colStart: 2, colSpan: 1, label: mx.stage_col_2 },
    { colStart: 3, colSpan: 1, label: mx.stage_col_3 },
    { colStart: 4, colSpan: 1, label: mx.stage_col_4 },
    { colStart: 5, colSpan: 1, label: mx.stage_col_5 },
    { colStart: 6, colSpan: 1, label: mx.stage_col_6 },
  ];

  return (
    <g aria-hidden="true" data-testid="map-section-zones">
      {/* Top horizontal process stage banner */}
      {columnHeaders.map((hdr) => {
        const x = MAP_GRID_ORIGIN_X + hdr.colStart * MAP_COL_STEP + 6;
        const w =
          hdr.colSpan === 1
            ? MAP_NODE_W + 12
            : (hdr.colSpan - 1) * MAP_COL_STEP + MAP_NODE_W + 12;
        return (
          <g key={hdr.label}>
            <rect
              x={x}
              y={-28}
              width={w}
              height={22}
              rx={5}
              fill="#f1f5f9"
              stroke="#cbd5e1"
              strokeWidth={1}
            />
            <text
              x={x + w / 2}
              y={-13.5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="#334155"
            >
              {hdr.label}
            </text>
          </g>
        );
      })}

      {/* Subtle cohesive process section zones around unit clusters */}
      {ZONE_CLUSTERS.map((zone) => {
        const topLeft = getBoxRect({ col: zone.minCol, row: zone.minRow });
        const bottomRight = getBoxRect({ col: zone.maxCol, row: zone.maxRow });
        const padX = 2;
        const padY = 4;
        const x = topLeft.x - padX;
        const y = topLeft.y - padY;
        const width = bottomRight.x + bottomRight.width - topLeft.x + padX * 2;
        const height = bottomRight.y + bottomRight.height - topLeft.y + padY * 2;
        const meta = PROCESS_SECTIONS[zone.sectionId];
        const active = selectedSectionId === zone.sectionId;

        return (
          <g key={zone.sectionId}>
            <rect
              x={x}
              y={y}
              width={width}
              height={height}
              rx={12}
              fill={active ? '#e0f2fe' : '#ffffff'}
              fillOpacity={active ? 0.38 : 0.3}
              stroke={active ? '#0284c7' : '#cbd5e1'}
              strokeWidth={active ? 1.6 : 1}
              strokeDasharray={active ? undefined : '4 4'}
            />
            <text
              x={x + 8}
              y={zone.labelPos === 'top' ? y - 3 : y + height + 10}
              fontSize={8.2}
              fontWeight={active ? 700 : 600}
              fill={active ? '#0369a1' : '#64748b'}
            >
              {pickText(meta.label, lang)}
            </text>
          </g>
        );
      })}
    </g>
  );
}
