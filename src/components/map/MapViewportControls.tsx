import type React from 'react';
import { useRef, useState } from 'react';
import { Info, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import type { ProcessSectionMeta } from '../../utils/refineryGraph';

interface MapViewportControlsProps {
  lang: Lang;
  zoom: number;
  pan: { x: number; y: number };
  showLegend: boolean;
  activeSection?: ProcessSectionMeta | null;
  onZoomChange: (nextZoom: number) => void;
  onPanChange: (nextPan: { x: number; y: number }) => void;
  onResetView: () => void;
  onToggleLegend: () => void;
  isPickingOrDragging?: boolean;
  legendContent?: React.ReactNode;
  children: React.ReactNode;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.25;

export function MapViewportControls({
  lang,
  zoom,
  pan,
  showLegend,
  activeSection,
  onZoomChange,
  onPanChange,
  onResetView,
  onToggleLegend,
  isPickingOrDragging = false,
  legendContent,
  children,
}: MapViewportControlsProps) {
  const mx = i18nByLang[lang].ui.map_explorer;
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const panOriginRef = useRef<{ clientX: number; clientY: number; startX: number; startY: number } | null>(null);

  const clampPan = (x: number, y: number, currentZoom: number) => {
    const el = containerRef.current;
    const maxOffsetX = el ? (el.clientWidth * (currentZoom - 1)) / 2 + 40 : 320;
    const maxOffsetY = el ? (el.clientHeight * (currentZoom - 1)) / 2 + 40 : 220;
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, x)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || isPickingOrDragging || e.button !== 0) return;
    // Do not hijack clicks on links/units/buttons inside the SVG
    if ((e.target as HTMLElement | null)?.closest('a, button')) return;
    panOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: pan.x,
      startY: pan.y,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panOriginRef.current) return;
    const dx = e.clientX - panOriginRef.current.clientX;
    const dy = e.clientY - panOriginRef.current.clientY;
    onPanChange(clampPan(panOriginRef.current.startX + dx, panOriginRef.current.startY + dy, zoom));
  };

  const endPan = () => {
    panOriginRef.current = null;
    setIsPanning(false);
  };

  const handleZoomIn = () => {
    onZoomChange(Math.min(MAX_ZOOM, Number((zoom + ZOOM_STEP).toFixed(2))));
  };

  const handleZoomOut = () => {
    const next = Math.max(MIN_ZOOM, Number((zoom - ZOOM_STEP).toFixed(2)));
    onZoomChange(next);
    if (next <= 1) {
      onPanChange({ x: 0, y: 0 });
    } else {
      onPanChange(clampPan(pan.x, pan.y, next));
    }
  };

  const isDefaultView = zoom === 1 && pan.x === 0 && pan.y === 0;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {activeSection && (
            <div
              data-testid="active-section-indicator"
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-300 bg-sky-50 px-2.5 py-1 font-semibold text-sky-950 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-100"
            >
              <span className="text-sky-700 dark:text-sky-400">{mx.selected_section_prefix}</span>
              <span>{pickText(activeSection.label, lang)}</span>
            </div>
          )}
          {zoom > 1 && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {mx.pan_hint}
            </span>
          )}
        </div>

        <div
          role="group"
          data-testid="map-viewport-controls"
          aria-label={mx.zoom_controls_aria}
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label={mx.zoom_out}
            title={mx.zoom_out}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span
            aria-live="polite"
            className="min-w-[46px] text-center font-mono text-[11px] font-semibold text-slate-700 tabular-nums dark:text-slate-300"
          >
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label={mx.zoom_in}
            title={mx.zoom_in}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onResetView}
            disabled={isDefaultView}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {zoom > 1 ? (
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{zoom > 1 ? mx.zoom_fit : mx.zoom_reset}</span>
          </button>

          <button
            type="button"
            aria-expanded={showLegend}
            onClick={onToggleLegend}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${
              showLegend
                ? 'border-sky-700 bg-sky-50 text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{mx.toggle_legend}</span>
          </button>
        </div>
      </div>

      {legendContent}

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onPointerLeave={endPan}
        className={`relative overflow-hidden rounded-lg border ${
          zoom > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
        } ${
          isPickingOrDragging
            ? 'border-amber-400 bg-amber-50/40 ring-2 ring-amber-400/50 dark:border-amber-600 dark:bg-amber-950/20'
            : 'border-slate-200 bg-slate-50/75 dark:border-slate-800 dark:bg-slate-950/60'
        }`}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isPanning ? 'none' : 'transform 160ms ease-out',
          }}
          className="p-1.5"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
