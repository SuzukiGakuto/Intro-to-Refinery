import { BookOpen, PencilLine } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import { PRODUCT_SWATCH } from './viewShared';

export function ProductRouteRibbon({
  lang,
  activeProductId,
  isMapOrHome,
  onNavigate,
  onOpenInspector,
}: {
  lang: Lang;
  activeProductId?: string;
  isMapOrHome: boolean;
  onNavigate: (path: string) => void;
  onOpenInspector: () => void;
}) {
  const { catalog, canUseDevEditor, isEditorUnlocked, toggleEditorMode } = useContent();
  const t = i18nByLang[lang];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900">
      <div
        role="navigation"
        aria-label={t.layout.product_selector_heading}
        className="flex flex-wrap items-center gap-1"
      >
        <a
          href="/map/"
          aria-current={isMapOrHome && !activeProductId ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/map/');
          }}
          className={`inline-flex min-h-[32px] items-center rounded-lg border px-2.5 text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
            isMapOrHome && !activeProductId
              ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-600 dark:bg-sky-700'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
          }`}
        >
          {t.ui.views.all_units}
        </a>

        {catalog.products.map((product) => {
          const active = activeProductId === product.id;
          const href = `/route/${product.id}/`;
          return (
            <a
              key={product.id}
              href={href}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(href);
              }}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
                aria-hidden="true"
              />
              <span>{pickText(product.name, lang)}</span>
              <span className="font-mono text-[10.5px] text-slate-500 tabular-nums dark:text-slate-400">
                {product.route.length}
              </span>
            </a>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {import.meta.env.DEV && canUseDevEditor && (
          <button
            type="button"
            onClick={toggleEditorMode}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isEditorUnlocked
                ? 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isEditorUnlocked
                ? lang === 'ja'
                  ? '編集終了'
                  : 'Close Editor'
                : lang === 'ja'
                  ? '開発編集'
                  : 'Dev Editor'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenInspector}
          className="hidden md:inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-[11.5px] font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <BookOpen className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span>{t.layout.panel_heading}</span>
        </button>
      </div>
    </div>
  );
}
