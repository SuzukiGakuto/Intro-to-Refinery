import type React from 'react';
import { useRef, useState } from 'react';
import type { GridCell } from '../../types/data';
import {
  MAP_COL_STEP,
  MAP_GRID_COLS,
  MAP_GRID_ORIGIN_X,
  MAP_GRID_ORIGIN_Y,
  MAP_GRID_ROWS,
  MAP_ROW_STEP,
  MAP_VIEW_H,
  MAP_VIEW_W,
} from '../../utils/mapGrid';
import type { PointerDragState } from './mapConstants';

interface UseMapInteractionsParams {
  editorActive: boolean;
  pickingMapPosition: boolean;
  unitBoxMap: Record<string, GridCell>;
  applyPickedMapCell: (cell: GridCell) => void;
  openAddUnitModalAtCell: (cell: GridCell) => void;
  moveUnitToGridCell: (unitId: string, cell: GridCell) => Promise<unknown> | void;
  onSelectUnit: (unitId: string) => void;
}

export function useMapInteractions({
  editorActive,
  pickingMapPosition,
  unitBoxMap,
  applyPickedMapCell,
  openAddUnitModalAtCell,
  moveUnitToGridCell,
  onSelectUnit,
}: UseMapInteractionsParams) {
  const [dragState, setDragState] = useState<PointerDragState | null>(null);
  const [newUnitDropHover, setNewUnitDropHover] = useState<GridCell | null>(null);
  const suppressNextClickRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const clientToSvgPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * MAP_VIEW_W,
      y: ((clientY - rect.top) / rect.height) * (MAP_VIEW_H + 36) - 34,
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
    applyPickedMapCell(svgPointToCell(pt.x, pt.y));
  };

  const handleSvgDragOver = (e: React.DragEvent<SVGSVGElement>) => {
    if (!editorActive) return;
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
    if (!editorActive) return;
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

  const handleUnitPointerDown = (unitId: string, e: React.PointerEvent<Element>) => {
    if (!editorActive || pickingMapPosition || e.button !== 0) return;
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

  const handleSvgPointerCancel = () => {
    setDragState(null);
  };

  const handleSelectUnitNode = (id: string) => {
    if (suppressNextClickRef.current || pickingMapPosition) return;
    onSelectUnit(id);
  };

  return {
    svgRef,
    dragState,
    activeHoverCell: dragState?.active ? dragState.hoverCell : newUnitDropHover,
    handleSvgClick,
    handleSvgDragOver,
    handleSvgDragLeave,
    handleSvgDrop,
    handleUnitPointerDown,
    handleSvgPointerMove,
    handleSvgPointerUp,
    handleSvgPointerCancel,
    handleSelectUnitNode,
  };
}
