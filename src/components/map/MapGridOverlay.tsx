import { i18nByLang, pickText } from '../../data';
import type { GridCell, Lang } from '../../types/data';
import {
  cellKey,
  getBoxRect,
  MAP_BOX_W,
  MAP_COL_STEP,
  MAP_COLUMN_STAGES,
  MAP_GRID_COLS,
  MAP_GRID_ORIGIN_X,
  MAP_GRID_ROWS,
} from '../../utils/mapGrid';

interface MapGridOverlayProps {
  lang: Lang;
  unitByCellKey: Map<string, string>;
  activeHoverCell: GridCell | null;
  draggingUnitId?: string;
  pickingMapPosition: boolean;
  onPickCell: (cell: GridCell) => void;
}

export function MapGridOverlay({
  lang,
  unitByCellKey,
  activeHoverCell,
  draggingUnitId,
  pickingMapPosition,
  onPickCell,
}: MapGridOverlayProps) {
  const m = i18nByLang[lang].ui.map;

  return (
    <g data-testid="map-box-grid">
      {MAP_COLUMN_STAGES.map((stage, col) => (
        <text
          key={`stage-${col}`}
          x={MAP_GRID_ORIGIN_X + col * MAP_COL_STEP + MAP_BOX_W / 2}
          y={9}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fill="#0369a1"
          opacity={0.75}
        >
          {`${col + 1}. ${pickText(stage, lang)}`}
        </text>
      ))}
      {Array.from({ length: MAP_GRID_COLS }).map((_, col) =>
        Array.from({ length: MAP_GRID_ROWS }).map((__, row) => {
          const cell = { col, row };
          const key = cellKey(cell);
          const rect = getBoxRect(cell);
          const occupant = unitByCellKey.get(key);
          const isHovered =
            activeHoverCell?.col === col && activeHoverCell?.row === row;
          const isSwapTarget = Boolean(
            isHovered && occupant && draggingUnitId !== occupant
          );

          return (
            <g
              key={key}
              data-grid-cell={key}
              data-grid-col={col}
              data-grid-row={row}
              className={pickingMapPosition && !occupant ? 'cursor-pointer' : undefined}
              onClick={(e) => {
                if (pickingMapPosition) {
                  e.stopPropagation();
                  onPickCell(cell);
                }
              }}
            >
              <rect
                x={rect.x}
                y={rect.y}
                width={rect.width}
                height={rect.height}
                rx={10}
                fill={
                  isHovered
                    ? isSwapTarget
                      ? '#fef3c7'
                      : '#e0f2fe'
                    : occupant
                      ? 'transparent'
                      : '#ffffff'
                }
                fillOpacity={isHovered ? 0.85 : occupant ? 0 : 0.45}
                stroke={
                  isHovered
                    ? isSwapTarget
                      ? '#d97706'
                      : '#0284c7'
                    : '#94a3b8'
                }
                strokeOpacity={isHovered ? 0.95 : occupant ? 0.25 : 0.45}
                strokeWidth={isHovered ? 2.2 : 1}
                strokeDasharray={isHovered ? undefined : '4 3'}
              />
              {!occupant && (
                <text
                  x={rect.x + rect.width / 2}
                  y={rect.y + rect.height / 2 + 3}
                  textAnchor="middle"
                  fontSize={9}
                  fontWeight={600}
                  fill={isHovered ? '#0369a1' : '#94a3b8'}
                  opacity={isHovered ? 0.95 : 0.65}
                >
                  {isHovered ? m.drop_here : `+ ${col + 1}-${row + 1}`}
                </text>
              )}
            </g>
          );
        })
      )}
    </g>
  );
}
