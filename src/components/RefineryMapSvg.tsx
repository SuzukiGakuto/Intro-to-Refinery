import { useRef, useState } from 'react';
import { GripVertical, PencilLine, Plus } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import type { GridCell, Lang, ProductColorToken, RoleId } from '../types/data';
import {
  cellKey,
  cellToPosition,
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
} from '../utils/editorContent';
import type { FractionYieldResult } from '../utils/model';
import { TypicalBadge } from './MetaBadges';
import { UnitIcon, UnitSymbolGroup } from './UnitSymbolSvg';

interface RefineryMapSvgProps {
  lang: Lang;
  highlightRoute?: string[];
  routeColorToken?: ProductColorToken;
  selectedUnitId?: string;
  activeStepUnitId?: string;
  affectedNodes?: Set<string>;
  yields: FractionYieldResult;
  keroEndPoint?: number;
  reduceMotion: boolean;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onSelectUnit: (unitId: string) => void;
}

const SCHEMATIC_SHORT_LABELS: Record<string, { ja: string; en: string }> = {
  'kero-hdt': { ja: '灯油・Jet水素化精製', en: 'Kero / Jet HDT' },
  'residue-conv': { ja: '残油処理(コーカー等)', en: 'Residue Upgrading' },
  'lube-base': { ja: '潤滑油基油製造', en: 'Lube Base Oil' },
  dryer: { ja: '乾燥設備(コアレッサー)', en: 'Dryer / Coalescer' },
  additive: { ja: '添加剤注入', en: 'Additive Injection' },
  'gas-plant': { ja: 'ガス回収・アミン処理', en: 'Gas / Amine Plant' },
  loading: { ja: '出荷設備(船・ローリー)', en: 'Marine & Truck Loading' },
  utilities: { ja: '用役(蒸気・電力・フレア)', en: 'Utilities & Flare' },
};

const ROLE_COLORS: Record<RoleId, { stroke: string; fill: string; legendUnit: string }> = {
  separate: { stroke: '#0369a1', fill: '#f0f9ff', legendUnit: 'cdu' },
  treat: { stroke: '#0f766e', fill: '#f0fdfa', legendUnit: 'kero-hdt' },
  convert: { stroke: '#b45309', fill: '#fffbeb', legendUnit: 'fcc' },
  blend: { stroke: '#4338ca', fill: '#eef2ff', legendUnit: 'blender' },
  logistics: { stroke: '#475569', fill: '#f8fafc', legendUnit: 'crude-tank' },
  utility: { stroke: '#64748b', fill: '#f1f5f9', legendUnit: 'utilities' },
};

const ROUTE_ACCENT_HEX: Record<ProductColorToken, string> = {
  teal: '#0d9488',
  amber: '#d97706',
  rose: '#e11d48',
  emerald: '#059669',
  slate: '#475569',
  indigo: '#4f46e5',
  sky: '#0284c7',
};

const ALL_ROLES: RoleId[] = [
  'separate',
  'treat',
  'convert',
  'blend',
  'logistics',
  'utility',
];

const BACKBONE_FLOW_EDGES = new Set([
  'e-tank-desalt',
  'e-desalt-cdu',
  'e-cdu-kero',
  'e-cdu-diesel',
  'e-cdu-naphtha',
  'e-cdu-vdu',
]);

function getStreamThickness(from: string, to: string, yields: FractionYieldResult): number {
  if (from === 'cdu' && to === 'kero-hdt') {
    return Math.max(2.2, Math.min(6, yields.keroJetWt / 3.8));
  }
  if (from === 'cdu' && to === 'diesel-hdt') {
    return Math.max(2.2, Math.min(6, yields.dieselWt / 4.5));
  }
  if (from === 'cdu' && to === 'naphtha-hdt') {
    return Math.max(2.2, Math.min(6, yields.naphthaWt / 6.5));
  }
  if (from === 'cdu' && to === 'vdu') {
    return Math.max(2.2, Math.min(6.5, yields.residueWt / 8.5));
  }
  return 2.6;
}

function buildCurvePath(
  p1: { x: number; y: number },
  p2: { x: number; y: number }
): string {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;

  // Vertical connection in same column
  if (Math.abs(dx) <= 24) {
    const x1 = p1.x + MAP_NODE_W / 2;
    const x2 = p2.x + MAP_NODE_W / 2;
    const y1 = dy < 0 ? p1.y : p1.y + MAP_NODE_H;
    const y2 = dy < 0 ? p2.y + MAP_NODE_H : p2.y;
    const midY = (y1 + y2) / 2;
    return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
  }

  // Horizontal or diagonal flow left-to-right / right-to-left
  const x1 = dx > 0 ? p1.x + MAP_NODE_W : p1.x;
  const y1 = p1.y + MAP_NODE_H / 2;
  const x2 = dx > 0 ? p2.x : p2.x + MAP_NODE_W;
  const y2 = p2.y + MAP_NODE_H / 2;
  const offset = Math.max(26, Math.abs(x2 - x1) * 0.45);
  const cx1 = dx > 0 ? x1 + offset : x1 - offset;
  const cx2 = dx > 0 ? x2 - offset : x2 + offset;
  return `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
}

interface PointerDragState {
  unitId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  svgX: number;
  svgY: number;
  active: boolean;
  sourceCell: GridCell;
  hoverCell: GridCell | null;
}

export function RefineryMapSvg({
  lang,
  highlightRoute,
  routeColorToken,
  selectedUnitId,
  activeStepUnitId,
  affectedNodes,
  yields,
  keroEndPoint = 240,
  reduceMotion,
  showQcBranch,
  onToggleQcBranch,
  onSelectUnit,
}: RefineryMapSvgProps) {
  const {
    catalog,
    getSectionMeta,
    isEditorUnlocked,
    openAddUnitModal,
    openAddUnitModalAtCell,
    openSectionEditor,
    pickingMapPosition,
    applyPickedMapCell,
    moveUnitToGridCell,
  } = useContent();

  const [roleFilter, setRoleFilter] = useState<RoleId | 'all'>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<PointerDragState | null>(null);
  const [newUnitDropHover, setNewUnitDropHover] = useState<GridCell | null>(null);
  const suppressNextClickRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const l1Nodes = catalog.nodes.filter((n) => n.layer === 'L1');
  const l1Edges = catalog.edges.filter((e) => e.layer === 'L1');
  const routeSet = highlightRoute ? new Set(highlightRoute) : null;
  const hoveredNode = hoveredId ? l1Nodes.find((n) => n.id === hoveredId) : undefined;
  const t = i18nByLang[lang];
  const mapMeta = getSectionMeta(
    'map',
    t.layout.canvas_heading,
    lang === 'ja'
      ? '装置シンボルをクリックすると詳細パネルが開きます（点線枠は「構成により有無」の装置）。'
      : 'Click any unit symbol to open its detailed guide drawer (dashed frames indicate site-optional units).'
  );
  const activeStreamColor = routeColorToken ? ROUTE_ACCENT_HEX[routeColorToken] : '#0284c7';
  const keroRatio = Math.max(0.15, Math.min(0.85, (keroEndPoint - 205) / 70));
  const lightFractionRatio = Math.max(0.25, Math.min(0.9, (100 - yields.residueWt) / 100));

  // Canonical 7x6 Box Grid placement for every L1 unit
  const unitBoxMap = getUnitBoxMap(l1Nodes, catalog.unitPositions);
  const unitByCellKey = new Map<string, string>();
  for (const [id, cell] of Object.entries(unitBoxMap)) {
    if (!showQcBranch && id === 'qc-release') continue;
    unitByCellKey.set(cellKey(cell), id);
  }

  const getNodePosition = (nodeId: string) => {
    const cell = unitBoxMap[nodeId];
    return cell ? cellToPosition(cell) : { x: 748, y: 198 };
  };

  const clientToSvgPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * MAP_VIEW_W,
      y: ((clientY - rect.top) / rect.height) * MAP_VIEW_H,
    };
  };

  const svgPointToCell = (svgX: number, svgY: number): GridCell => {
    const col = Math.max(
      0,
      Math.min(MAP_GRID_COLS - 1, Math.floor((svgX - MAP_GRID_ORIGIN_X + 7) / MAP_COL_STEP))
    );
    const row = Math.max(
      0,
      Math.min(MAP_GRID_ROWS - 1, Math.floor((svgY - MAP_GRID_ORIGIN_Y + 6) / MAP_ROW_STEP))
    );
    return { col, row };
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!pickingMapPosition) return;
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    if (!pt) return;
    const cell = svgPointToCell(pt.x, pt.y);
    applyPickedMapCell(cell);
  };

  // HTML5 Drag & Drop handlers for dragging a new unit from the editor palette onto any grid box
  const handleSvgDragOver = (e: React.DragEvent<SVGSVGElement>) => {
    if (!isEditorUnlocked) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    if (!pt) return;
    setNewUnitDropHover(svgPointToCell(pt.x, pt.y));
  };

  const handleSvgDragLeave = () => {
    setNewUnitDropHover(null);
  };

  const handleSvgDrop = (e: React.DragEvent<SVGSVGElement>) => {
    if (!isEditorUnlocked) return;
    e.preventDefault();
    const payload = e.dataTransfer.getData('application/x-refinery-editor');
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    setNewUnitDropHover(null);
    if (!pt) return;
    const cell = svgPointToCell(pt.x, pt.y);

    if (payload === 'new-unit') {
      openAddUnitModalAtCell(cell);
    } else if (payload.startsWith('move-unit:')) {
      const unitId = payload.slice('move-unit:'.length);
      if (unitId) {
        void moveUnitToGridCell(unitId, cell);
      }
    }
  };

  // Pointer-based drag & drop for existing SVG unit boxes
  const handleUnitPointerDown = (unitId: string, e: React.PointerEvent<Element>) => {
    if (!isEditorUnlocked || pickingMapPosition || e.button !== 0) return;
    const sourceCell = unitBoxMap[unitId];
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    if (!sourceCell || !pt) return;

    setDragState({
      unitId,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      svgX: pt.x,
      svgY: pt.y,
      active: false,
      sourceCell,
      hoverCell: sourceCell,
    });
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState) return;
    const dx = e.clientX - dragState.startClientX;
    const dy = e.clientY - dragState.startClientY;
    const movedEnough = dragState.active || Math.hypot(dx, dy) > 6;
    if (!movedEnough) return;

    if (!dragState.active) {
      svgRef.current?.setPointerCapture?.(dragState.pointerId);
    }

    const pt = clientToSvgPoint(e.clientX, e.clientY);
    if (!pt) return;

    setDragState((prev) =>
      prev
        ? {
            ...prev,
            active: true,
            svgX: pt.x,
            svgY: pt.y,
            hoverCell: svgPointToCell(pt.x, pt.y),
          }
        : null
    );
  };

  const handleSvgPointerUp = () => {
    if (!dragState) return;
    if (dragState.active) {
      try {
        svgRef.current?.releasePointerCapture?.(dragState.pointerId);
      } catch {
        // Ignore if not captured
      }
      if (dragState.hoverCell) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
        const changed =
          dragState.hoverCell.col !== dragState.sourceCell.col ||
          dragState.hoverCell.row !== dragState.sourceCell.row;
        if (changed) {
          void moveUnitToGridCell(dragState.unitId, dragState.hoverCell);
        }
      }
    }
    setDragState(null);
  };

  const isEdgeHighlighted = (from: string, to: string) => {
    if (!highlightRoute) return false;
    for (let i = 0; i < highlightRoute.length - 1; i++) {
      if (highlightRoute[i] === from && highlightRoute[i + 1] === to) {
        return true;
      }
    }
    return false;
  };

  const showGridBoxes = isEditorUnlocked || pickingMapPosition;
  const activeHoverCell = dragState?.active ? dragState.hoverCell : newUnitDropHover;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {mapMeta.title}
          </h2>
          <TypicalBadge lang={lang} />
          {isEditorUnlocked && (
            <>
              <button
                type="button"
                onClick={openAddUnitModal}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-2 text-[11px] font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{lang === 'ja' ? '装置追加' : 'Add Unit'}</span>
              </button>
              <button
                type="button"
                onClick={() => openSectionEditor('sections')}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <PencilLine className="h-3 w-3" aria-hidden="true" />
                <span>{lang === 'ja' ? '見出し編集' : 'Edit Heading'}</span>
              </button>
            </>
          )}
        </div>

        <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={showQcBranch}
            onChange={onToggleQcBranch}
            className="h-4 w-4 accent-sky-700"
          />
          <span>{lang === 'ja' ? '品質確認（qc-release）分岐を表示' : 'Show QC Release branch'}</span>
        </label>
      </div>

      {/* Editor Mode Box-Grid Drag & Drop Palette Strip */}
      {isEditorUnlocked && !pickingMapPosition && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/75 px-3 py-2 dark:border-sky-900 dark:bg-sky-950/35">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              draggable
              role="button"
              tabIndex={0}
              data-testid="drag-new-unit-chip"
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-refinery-editor', 'new-unit');
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openAddUnitModal();
                }
              }}
              onClick={openAddUnitModal}
              className="inline-flex min-h-[32px] cursor-grab items-center gap-1.5 rounded-md border border-sky-700 bg-sky-700 px-3 text-xs font-semibold text-white shadow-xs active:cursor-grabbing hover:bg-sky-800 dark:border-sky-500 dark:bg-sky-600"
            >
              <GripVertical className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {lang === 'ja'
                  ? '新規装置を下の枠へドラッグして追加'
                  : 'Drag New Unit onto Any Box'}
              </span>
            </div>
            <span className="text-xs text-sky-950/80 dark:text-sky-200/85">
              {lang === 'ja'
                ? '既存装置もボックス間でドラッグ＆ドロップして配置を変更・入替できます。'
                : 'Drag any existing unit card to move or swap it between the 7×6 grid boxes.'}
            </span>
          </div>
        </div>
      )}

      {/* Role filter bar */}
      <div
        role="group"
        aria-label={lang === 'ja' ? '役割フィルタ' : 'Role filter'}
        className="mb-2.5 flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          aria-pressed={roleFilter === 'all'}
          onClick={() => setRoleFilter('all')}
          className={`min-h-[34px] rounded-md border px-3 text-xs font-medium transition-colors ${
            roleFilter === 'all'
              ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-600 dark:bg-sky-700'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {lang === 'ja' ? 'すべて' : 'All'}
        </button>
        {ALL_ROLES.map((role) => {
          const active = roleFilter === role;
          const style = ROLE_COLORS[role];
          return (
            <button
              key={role}
              type="button"
              aria-pressed={active}
              onClick={() => setRoleFilter(active ? 'all' : role)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-50 text-sky-950 font-semibold dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <UnitIcon unitId={style.legendUnit} role={role} className="h-4 w-6 shrink-0" />
              <span>{t.roles[role]}</span>
            </button>
          );
        })}
      </div>

      {/* Large Hero Process Diagram (Structured into 7x6 Discrete Boxes) */}
      <div
        className={`overflow-x-auto rounded-lg border p-1.5 ${
          pickingMapPosition
            ? 'border-amber-400 bg-amber-50/40 ring-2 ring-amber-400/50 dark:border-amber-600 dark:bg-amber-950/20'
            : 'border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
        }`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_VIEW_W} ${MAP_VIEW_H}`}
          onClick={handleSvgClick}
          onDragOver={handleSvgDragOver}
          onDragLeave={handleSvgDragLeave}
          onDrop={handleSvgDrop}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={() => setDragState(null)}
          role="img"
          aria-label={
            lang === 'ja'
              ? '製油所の典型構成プロセス図（装置シンボル付き・クリックで詳細を表示）'
              : 'Typical refinery process diagram with unit symbols (click any unit to inspect)'
          }
          className={`h-auto w-full min-w-[840px] select-none ${
            pickingMapPosition
              ? 'cursor-crosshair'
              : dragState?.active
                ? 'cursor-grabbing'
                : ''
          }`}
        >
          <defs>
            <pattern id="grid-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1" fill="#cbd5e1" opacity="0.45" />
            </pattern>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="4.8"
              markerHeight="4.8"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={activeStreamColor} />
            </marker>
          </defs>

          {/* Subtle engineering blueprint dot grid */}
          <rect x="0" y="0" width={MAP_VIEW_W} height={MAP_VIEW_H} fill="url(#grid-dots)" />

          {/* Behind-the-scenes 7x6 Box Slots (Visible during Editor Mode or Box Picking) */}
          {showGridBoxes && (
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
                    isHovered && occupant && dragState?.unitId !== occupant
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
                          applyPickedMapCell(cell);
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
                          {isHovered
                            ? lang === 'ja'
                              ? 'ここに配置'
                              : 'Drop here'
                            : `+ ${col + 1}-${row + 1}`}
                        </text>
                      )}
                    </g>
                  );
                })
              )}
            </g>
          )}

          {/* Stream Conduits & Animated Flows */}
          {l1Edges.map((edge) => {
            if (!showQcBranch && (edge.from === 'qc-release' || edge.to === 'qc-release')) {
              return null;
            }
            const fromNode = l1Nodes.find((n) => n.id === edge.from);
            const toNode = l1Nodes.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;
            const p1 = getNodePosition(edge.from);
            const p2 = getNodePosition(edge.to);

            const pathD = buildCurvePath(p1, p2);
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

          {/* Process Unit Nodes Positioned Strictly Inside Boxes */}
          {l1Nodes.map((node) => {
            if (!showQcBranch && node.id === 'qc-release') return null;
            const cell = unitBoxMap[node.id];
            const pos = cell ? cellToPosition(cell) : { x: 748, y: 198 };

            const routeIdx = highlightRoute ? highlightRoute.indexOf(node.id) : -1;
            const inRoute = routeSet ? routeIdx !== -1 : true;
            const roleMatched = roleFilter === 'all' || node.role === roleFilter;
            const isActiveStep = activeStepUnitId === node.id || selectedUnitId === node.id;
            const isAffected = Boolean(affectedNodes?.has(node.id));
            const isBeingDragged = Boolean(dragState?.active && dragState.unitId === node.id);
            const opacity = isBeingDragged ? 0.35 : inRoute && roleMatched ? 1 : 0.22;
            const roleStyle = ROLE_COLORS[node.role];
            const label = pickText(node.name, lang);
            const shortOverride = SCHEMATIC_SHORT_LABELS[node.id]?.[lang];
            const maxChars = lang === 'ja' ? 13 : 19;
            const rawShort = shortOverride ?? label;
            const shortLabel = rawShort.length > maxChars ? `${rawShort.slice(0, maxChars)}…` : rawShort;
            const resolvedSymbolId = catalog.unitSymbols[node.id] ?? node.symbolId;

            const dynamicRatio =
              node.id === 'cdu'
                ? keroRatio
                : node.id === 'crude-tank' || node.id === 'product-tank'
                  ? lightFractionRatio
                  : undefined;

            return (
              <a
                key={node.id}
                data-node-id={node.id}
                data-box-col={cell?.col}
                data-box-row={cell?.row}
                href={`/unit/${node.id}/`}
                draggable={false}
                onDragStart={(e) => {
                  if (isEditorUnlocked) e.preventDefault();
                }}
                aria-label={`${label} (${node.role})`}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(node.id)}
                onBlur={() => setHoveredId(null)}
                onPointerDown={(e) => handleUnitPointerDown(node.id, e)}
                onClick={(e) => {
                  e.preventDefault();
                  if (suppressNextClickRef.current) return;
                  if (pickingMapPosition) return;
                  onSelectUnit(node.id);
                }}
                className={`${
                  isEditorUnlocked && !pickingMapPosition ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                } focus:outline-none`}
              >
                <g opacity={opacity}>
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
                      opacity={0.45}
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
                    fill={isActiveStep ? '#e0f2fe' : hoveredId === node.id ? '#f8fafc' : '#ffffff'}
                    stroke={isActiveStep ? activeStreamColor : roleStyle.stroke}
                    strokeWidth={isActiveStep ? 2.4 : 1.5}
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
                  {isEditorUnlocked && !pickingMapPosition && (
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

                  {/* Unit Title */}
                  <text
                    x={pos.x + MAP_NODE_W / 2}
                    y={pos.y + 49}
                    textAnchor="middle"
                    fontSize={10.2}
                    fontWeight={700}
                    fill="#0f172a"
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
                  >
                    {node.optional
                      ? lang === 'ja'
                        ? `${node.role} · 任意構成`
                        : `${node.role} · optional`
                      : node.role}
                  </text>
                </g>
              </a>
            );
          })}

          {/* Floating drag ghost while moving an existing unit box */}
          {dragState?.active && (
            <g pointerEvents="none" opacity={0.92}>
              <rect
                x={dragState.svgX - MAP_NODE_W / 2}
                y={dragState.svgY - MAP_NODE_H / 2}
                width={MAP_NODE_W}
                height={MAP_NODE_H}
                rx={8}
                fill="#e0f2fe"
                stroke="#0284c7"
                strokeWidth={2.2}
                strokeDasharray="4 2"
              />
              <text
                x={dragState.svgX}
                y={dragState.svgY + 4}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill="#0c4a6e"
              >
                {(() => {
                  const dragged = l1Nodes.find((n) => n.id === dragState.unitId);
                  return dragged ? pickText(dragged.name, lang) : dragState.unitId;
                })()}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Hover / Focus 1-line summary bar */}
      <div
        aria-live="polite"
        className="mt-3 flex min-h-[38px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
      >
        {hoveredNode ? (
          <div className="flex items-center gap-2.5">
            <UnitIcon
              unitId={hoveredNode.id}
              symbolId={catalog.unitSymbols[hoveredNode.id] ?? hoveredNode.symbolId}
              role={hoveredNode.role}
              className="h-6 w-9 shrink-0"
            />
            <span>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                {pickText(hoveredNode.name, lang)}
              </strong>
              {' — '}
              {pickText(hoveredNode.summary, lang)}
            </span>
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            {mapMeta.description}
          </span>
        )}
      </div>
    </div>
  );
}
