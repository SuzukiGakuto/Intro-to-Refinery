import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Pin, PinOff, X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import {
  clampPanelWidth,
  DEFAULT_PANEL_WIDTH,
  getDockedPanelCssValue,
  getMaxPanelWidth,
  MIN_PANEL_WIDTH,
} from '../utils/appState';
import { useDialogFocusTrap } from '../utils/dialogFocus';
import type { RouteMatch } from '../utils/router';
import { DHookCallout, NodeDetailSections } from './panel/NodeDetailSections';
import type { ExplanationContext } from './panel/panelTypes';
import { RouteGuideContent } from './panel/RouteGuideContent';

export type { ExplanationContext } from './panel/panelTypes';

export function ExplanationPanelContent({
  route,
  ctx,
}: {
  route: RouteMatch;
  ctx: ExplanationContext;
}) {
  const { catalog, getNodeById } = useContent();
  const { lang, selectedMapUnitId, onNavigate } = ctx;
  const t = i18nByLang[lang];
  const p = t.ui.panel;

  if (route.kind === 'route') {
    return <RouteGuideContent productId={route.productId} ctx={ctx} />;
  }

  if (route.kind === 'unit' || route.kind === 'unit-inside') {
    const unit = getNodeById(route.unitId);
    if (!unit) return <p className="text-sm text-slate-600 dark:text-slate-400">{t.states.missing_data}</p>;
    return <NodeDetailSections unit={unit} ctx={ctx} hideInsideLink={route.kind === 'unit-inside'} />;
  }

  if ((route.kind === 'map' || route.kind === 'home') && selectedMapUnitId) {
    const unit = getNodeById(selectedMapUnitId);
    if (unit) {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              {p.selected_unit_l1}
            </span>
            <a
              href={`/unit/${unit.id}/`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/unit/${unit.id}/`);
              }}
              className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              {p.open_unit_page}
            </a>
          </div>
          <NodeDetailSections unit={unit} ctx={ctx} />
        </div>
      );
    }
  }

  const isHomeEmpty = route.kind === 'home';
  const h = t.ui.home;

  return (
    <div className="space-y-5 text-sm">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t.layout.panel_heading}
        </h3>
        <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">
          {isHomeEmpty ? h.entry_lead : p.empty_intro}
        </p>
        {isHomeEmpty && (
          <a
            href="/map/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/map/');
            }}
            className="mt-2 inline-flex min-h-[36px] items-center text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            {h.cta_open_map} →
          </a>
        )}
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {p.principles_l3_heading}
        </h4>
        <ul className="space-y-1.5">
          {catalog.concepts.map((concept) => (
            <li key={concept.id}>
              <a
                href={`/concept/${concept.id}/`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/concept/${concept.id}/`);
                }}
                className="inline-flex min-h-[36px] items-center text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
              >
                {pickText(concept.name, lang)}
              </a>
            </li>
          ))}
        </ul>
      </div>

      <DHookCallout hook="D1" lang={lang} onNavigate={onNavigate} />
    </div>
  );
}

export function ExplanationPanel({
  open,
  onClose,
  route,
  ctx,
  docked = false,
  onToggleDocked,
  widthPx = DEFAULT_PANEL_WIDTH,
  onChangeWidth,
}: {
  open: boolean;
  onClose: () => void;
  route: RouteMatch;
  ctx: ExplanationContext;
  docked?: boolean;
  onToggleDocked?: () => void;
  widthPx?: number;
  onChangeWidth?: (nextWidth: number) => void;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { lang } = ctx;
  const t = i18nByLang[lang];

  useDialogFocusTrap(open && !docked, dialogRef, closeBtnRef, onClose);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
    }
  }, [ctx.selectedMapUnitId, route.path]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  if (!open) return null;

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : undefined;
  const maxWidth = getMaxPanelWidth(viewportWidth);
  const clampedWidth = clampPanelWidth(widthPx, viewportWidth);

  const handleResizePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!onChangeWidth || e.button !== 0) return;
    e.preventDefault();
    dragCleanupRef.current?.();

    const startX = e.clientX;
    const startWidth = clampedWidth;
    setIsDragging(true);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const vw = typeof window !== 'undefined' ? window.innerWidth : undefined;
      onChangeWidth(clampPanelWidth(startWidth + (startX - moveEvent.clientX), vw));
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      dragCleanupRef.current = null;
      setIsDragging(false);
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  const handleResizeKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!onChangeWidth) return;
    const vw = typeof window !== 'undefined' ? window.innerWidth : undefined;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChangeWidth(clampPanelWidth(clampedWidth + 24, vw));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChangeWidth(clampPanelWidth(clampedWidth - 24, vw));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChangeWidth(MIN_PANEL_WIDTH);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChangeWidth(getMaxPanelWidth(vw));
    }
  };

  const panelBody = (
    <>
      {docked && onChangeWidth && (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={t.ui.panel.resize_panel_aria}
          aria-valuemin={MIN_PANEL_WIDTH}
          aria-valuemax={maxWidth}
          aria-valuenow={clampedWidth}
          aria-valuetext={`${clampedWidth}px`}
          onPointerDown={handleResizePointerDown}
          onKeyDown={handleResizeKeyDown}
          onDoubleClick={() => onChangeWidth(clampPanelWidth(DEFAULT_PANEL_WIDTH, viewportWidth))}
          className={`group absolute inset-y-0 -left-1.5 z-10 flex w-3 cursor-col-resize touch-none items-center justify-center focus:outline-none ${
            isDragging ? 'bg-sky-500/15' : 'hover:bg-sky-500/10 focus-visible:bg-sky-500/15'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-12 w-1 rounded-full transition-colors ${
              isDragging
                ? 'bg-sky-600 dark:bg-sky-400'
                : 'bg-slate-300 group-hover:bg-sky-600 group-focus-visible:bg-sky-600 dark:bg-slate-700 dark:group-hover:bg-sky-400'
            }`}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <h2 className="min-w-0 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
          {t.layout.panel_heading}
        </h2>
        <div className="flex shrink-0 items-center gap-1.5">
          {onToggleDocked && (
            <button
              type="button"
              onClick={onToggleDocked}
              aria-pressed={docked}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                docked
                  ? 'border-sky-700 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100 dark:hover:bg-sky-900/60'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {docked ? (
                <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{docked ? t.ui.panel.undock_panel : t.ui.panel.dock_panel}</span>
            </button>
          )}
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={t.ui.panel.close_panel_aria}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={scrollAreaRef} className="flex-1 overflow-y-auto p-5">
        <ExplanationPanelContent route={route} ctx={ctx} />
      </div>
    </>
  );

  if (docked) {
    return (
      <aside
        data-panel-mode="docked"
        aria-label={t.layout.panel_heading}
        style={{ '--panel-width': getDockedPanelCssValue(clampedWidth) } as CSSProperties}
        className="fixed inset-y-0 right-0 z-30 hidden w-[var(--panel-width)] flex-col border-l border-slate-200 bg-white shadow-lg md:flex dark:border-slate-800 dark:bg-slate-900"
      >
        {panelBody}
      </aside>
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 hidden justify-end bg-slate-950/35 md:flex"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={dialogRef}
        data-panel-mode="overlay"
        role="dialog"
        aria-modal="true"
        aria-label={t.layout.panel_heading}
        className="flex h-full w-full max-w-[420px] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {panelBody}
      </aside>
    </div>
  );
}
