import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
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

  return (
    <div className="space-y-5 text-sm">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t.layout.panel_heading}
        </h3>
        <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">
          {p.empty_intro}
        </p>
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
}: {
  open: boolean;
  onClose: () => void;
  route: RouteMatch;
  ctx: ExplanationContext;
}) {
  const { lang } = ctx;
  const t = i18nByLang[lang];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 hidden justify-end bg-slate-950/35 md:flex"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.layout.panel_heading}
        className="flex h-full w-full max-w-[420px] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t.layout.panel_heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.ui.panel.close_panel_aria}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <ExplanationPanelContent route={route} ctx={ctx} />
        </div>
      </aside>
    </div>
  );
}
