import { useState } from 'react';
import { GripVertical, PencilLine, Plus } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import type { Lang, ProductColorToken, RoleId } from '../types/data';
import {
  cellKey,
  getUnitBoxMap,
  MAP_NODE_H,
  MAP_NODE_W,
  MAP_VIEW_H,
  MAP_VIEW_W,
} from '../utils/mapGrid';
import type { FractionYieldResult } from '../utils/model';
import { routeMapEdges } from '../utils/mapRouting';
import { ROUTE_ACCENT_HEX } from './map/mapConstants';
import { MapEdgesLayer } from './map/MapEdgesLayer';
import { MapGridOverlay } from './map/MapGridOverlay';
import { MapRoleFilterBar } from './map/MapRoleFilterBar';
import { MapUnitNode } from './map/MapUnitNode';
import { useMapInteractions } from './map/useMapInteractions';
import { TypicalBadge } from './MetaBadges';
import { UnitIcon } from './UnitSymbolSvg';

interface RefineryMapSvgProps {
  lang: Lang;
  highlightRoute?: string[];
  routeColorToken?: ProductColorToken;
  selectedUnitId?: string;
  activeStepUnitId?: string;
  affectedNodes?: Set<string>;
  yields: FractionYieldResult;
  keroEndPoint?: number;
  showQcBranch: boolean;
  showTypicalBadge?: boolean;
  onToggleQcBranch: () => void;
  onSelectUnit: (unitId: string) => void;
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
  showQcBranch,
  showTypicalBadge = true,
  onToggleQcBranch,
  onSelectUnit,
}: RefineryMapSvgProps) {
  const {
    catalog,
    canUseDevEditor,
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

  const l1Nodes = catalog.nodes.filter((n) => n.layer === 'L1');
  const l1Edges = catalog.edges.filter((e) => e.layer === 'L1');
  const routeSet = highlightRoute ? new Set(highlightRoute) : null;
  const hoveredNode = hoveredId ? l1Nodes.find((n) => n.id === hoveredId) : undefined;
  const t = i18nByLang[lang];
  const m = t.ui.map;
  const mapMeta = getSectionMeta('map', t.layout.canvas_heading, m.default_caption);
  const activeStreamColor = routeColorToken ? ROUTE_ACCENT_HEX[routeColorToken] : '#0284c7';
  const keroRatio = Math.max(0.15, Math.min(0.85, (keroEndPoint - 205) / 70));
  const lightFractionRatio = Math.max(0.25, Math.min(0.9, (100 - yields.residueWt) / 100));

  const unitBoxMap = getUnitBoxMap(l1Nodes, catalog.unitPositions);
  const visibleNodeIds = new Set(
    l1Nodes
      .filter((n) => showQcBranch || n.id !== 'qc-release')
      .map((n) => n.id)
  );
  const routedEdges = routeMapEdges(l1Edges, unitBoxMap, visibleNodeIds);
  const unitByCellKey = new Map<string, string>();
  for (const [id, cell] of Object.entries(unitBoxMap)) {
    if (!showQcBranch && id === 'qc-release') continue;
    unitByCellKey.set(cellKey(cell), id);
  }

  const editorActive = import.meta.env.DEV && canUseDevEditor && isEditorUnlocked;
  const showGridBoxes =
    import.meta.env.DEV && canUseDevEditor && (isEditorUnlocked || pickingMapPosition);

  const interactions = useMapInteractions({
    editorActive,
    pickingMapPosition,
    unitBoxMap,
    applyPickedMapCell,
    openAddUnitModalAtCell,
    moveUnitToGridCell,
    onSelectUnit,
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {mapMeta.title}
          </h2>
          {showTypicalBadge && <TypicalBadge lang={lang} />}
          {editorActive && (
            <>
              <button
                type="button"
                onClick={openAddUnitModal}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-2 text-[11px] font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{m.add_unit}</span>
              </button>
              <button
                type="button"
                onClick={() => openSectionEditor('sections')}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <PencilLine className="h-3 w-3" aria-hidden="true" />
                <span>{m.edit_heading}</span>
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
          <span>{m.show_qc_branch}</span>
        </label>
      </div>

      {/* Editor Mode Box-Grid Drag & Drop Palette Strip */}
      {editorActive && !pickingMapPosition && (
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
              <span>{m.drag_new_unit}</span>
            </div>
            <span className="text-xs text-sky-950/80 dark:text-sky-200/85">
              {m.drag_existing_hint}
            </span>
          </div>
        </div>
      )}

      <MapRoleFilterBar
        lang={lang}
        roleFilter={roleFilter}
        onChangeRoleFilter={setRoleFilter}
      />

      {/* Large Hero Process Diagram (Structured into 7x6 Discrete Boxes) */}
      <div
        className={`overflow-x-auto rounded-lg border p-1.5 ${
          pickingMapPosition
            ? 'border-amber-400 bg-amber-50/40 ring-2 ring-amber-400/50 dark:border-amber-600 dark:bg-amber-950/20'
            : 'border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
        }`}
      >
        <svg
          ref={interactions.svgRef}
          viewBox={`0 0 ${MAP_VIEW_W} ${MAP_VIEW_H}`}
          onClick={interactions.handleSvgClick}
          onDragOver={interactions.handleSvgDragOver}
          onDragLeave={interactions.handleSvgDragLeave}
          onDrop={interactions.handleSvgDrop}
          onPointerMove={interactions.handleSvgPointerMove}
          onPointerUp={interactions.handleSvgPointerUp}
          onPointerCancel={interactions.handleSvgPointerCancel}
          role="img"
          aria-label={m.svg_aria_label}
          className={`h-auto w-full select-none ${
            pickingMapPosition
              ? 'cursor-crosshair'
              : interactions.dragState?.active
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
              refX="8.5"
              refY="5"
              markerUnits="userSpaceOnUse"
              markerWidth="9"
              markerHeight="9"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
            <marker
              id="arrow-backbone"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerUnits="userSpaceOnUse"
              markerWidth="9"
              markerHeight="9"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerUnits="userSpaceOnUse"
              markerWidth="9"
              markerHeight="9"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={activeStreamColor} />
            </marker>
          </defs>

          <rect x="0" y="0" width={MAP_VIEW_W} height={MAP_VIEW_H} fill="url(#grid-dots)" />

          {showGridBoxes && (
            <MapGridOverlay
              lang={lang}
              unitByCellKey={unitByCellKey}
              activeHoverCell={interactions.activeHoverCell}
              draggingUnitId={interactions.dragState?.unitId}
              pickingMapPosition={pickingMapPosition}
              onPickCell={applyPickedMapCell}
            />
          )}

          <MapEdgesLayer
            l1Edges={l1Edges}
            routedEdges={routedEdges}
            showQcBranch={showQcBranch}
            highlightRoute={highlightRoute}
            activeStreamColor={activeStreamColor}
          />

          {l1Nodes.map((node) => {
            if (!showQcBranch && node.id === 'qc-release') return null;
            const routeIdx = highlightRoute ? highlightRoute.indexOf(node.id) : -1;
            const dynamicRatio =
              node.id === 'cdu'
                ? keroRatio
                : node.id === 'crude-tank' || node.id === 'product-tank'
                  ? lightFractionRatio
                  : undefined;

            return (
              <MapUnitNode
                key={node.id}
                node={node}
                cell={unitBoxMap[node.id]}
                lang={lang}
                resolvedSymbolId={catalog.unitSymbols[node.id] ?? node.symbolId}
                routeIdx={routeIdx}
                inRoute={routeSet ? routeIdx !== -1 : true}
                roleMatched={roleFilter === 'all' || node.role === roleFilter}
                isActiveStep={activeStepUnitId === node.id || selectedUnitId === node.id}
                isAffected={Boolean(affectedNodes?.has(node.id))}
                isBeingDragged={Boolean(
                  interactions.dragState?.active && interactions.dragState.unitId === node.id
                )}
                isHovered={hoveredId === node.id}
                activeStreamColor={activeStreamColor}
                dynamicRatio={dynamicRatio}
                editorActive={editorActive}
                pickingMapPosition={pickingMapPosition}
                onHoverChange={setHoveredId}
                onPointerDown={interactions.handleUnitPointerDown}
                onSelect={interactions.handleSelectUnitNode}
              />
            );
          })}

          {/* Floating drag ghost while moving an existing unit box */}
          {interactions.dragState?.active && (
            <g pointerEvents="none" opacity={0.92}>
              <rect
                x={interactions.dragState.svgX - MAP_NODE_W / 2}
                y={interactions.dragState.svgY - MAP_NODE_H / 2}
                width={MAP_NODE_W}
                height={MAP_NODE_H}
                rx={8}
                fill="#e0f2fe"
                stroke="#0284c7"
                strokeWidth={2.2}
                strokeDasharray="4 2"
              />
              <text
                x={interactions.dragState.svgX}
                y={interactions.dragState.svgY + 4}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill="#0c4a6e"
              >
                {(() => {
                  const dragged = l1Nodes.find((n) => n.id === interactions.dragState?.unitId);
                  return dragged ? pickText(dragged.name, lang) : interactions.dragState.unitId;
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
