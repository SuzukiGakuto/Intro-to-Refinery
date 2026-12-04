import { ArrowRight, RotateCcw } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { formatText, i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import { PRODUCT_SWATCH } from '../views/viewShared';

interface MapProductExplorerBarProps {
  lang: Lang;
  activeProductId: string | null;
  selectedUnitId: string | null;
  hadInvalidQuery?: boolean;
  onSelectProduct: (productId: string | null) => void;
  onResetAll: () => void;
  onNavigate: (path: string) => void;
}

export function MapProductExplorerBar({
  lang,
  activeProductId,
  selectedUnitId,
  hadInvalidQuery = false,
  onSelectProduct,
  onResetAll,
  onNavigate,
}: MapProductExplorerBarProps) {
  const { catalog, getProductById } = useContent();
  const t = i18nByLang[lang];
  const mx = t.ui.map_explorer;

  const activeProduct = activeProductId ? getProductById(activeProductId) : undefined;
  const announcement = activeProduct
    ? formatText(mx.announced_product_tpl, {
        product: pickText(activeProduct.name, lang),
        steps: activeProduct.route.length,
      })
    : mx.announced_all_units;

  return (
    <div
      data-testid="map-product-explorer-bar"
      className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {hadInvalidQuery && (
        <p
          role="status"
          className="mb-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
        >
          {mx.invalid_query_notice}
        </p>
      )}

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
          {mx.explore_product_heading}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {activeProduct && (
            <a
              href={`/route/${activeProduct.id}/`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/route/${activeProduct.id}/`);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
            >
              <span>{mx.open_step_route_view}</span>
            </a>
          )}
          {(activeProductId || selectedUnitId) && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{mx.explore_reset}</span>
            </button>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label={mx.explore_product_heading}
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          data-map-product-btn="all"
          aria-pressed={!activeProductId}
          onClick={() => onSelectProduct(null)}
          className={`inline-flex min-h-[34px] items-center rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
            !activeProductId
              ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-600 dark:bg-sky-700'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {mx.explore_all_units}
        </button>

        {catalog.products.map((product) => {
          const active = activeProductId === product.id;
          return (
            <button
              key={product.id}
              type="button"
              data-map-product-btn={product.id}
              aria-pressed={active}
              onClick={() => onSelectProduct(active ? null : product.id)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-white font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
                aria-hidden="true"
              />
              <span>{pickText(product.name, lang)}</span>
              <span className="font-mono text-[10.5px] text-slate-500 tabular-nums dark:text-slate-400">
                {product.route.length}
              </span>
              {active && <ArrowRight className="h-3 w-3 text-sky-700 dark:text-sky-400" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
