import { ArrowDown, GitBranch, Monitor } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import { analyzeProductPathway } from '../../utils/refineryGraph';
import { translateStreamLabel } from '../../utils/streamLabels';
import { StatusBadge } from '../MetaBadges';
import { UnitIcon } from '../UnitSymbolSvg';
import { MobileUnitInspectorCard } from './MobileUnitInspectorCard';
import { PRODUCT_SWATCH } from './viewShared';

export function MobileProductStepView({
  lang,
  activeProductId,
  activeStepIndex,
  selectedUnitId,
  showQcBranch = true,
  onSelectStepIndex,
  onSelectProduct,
  onSelectUnitId,
  onClearSelectedUnit,
  onNavigate,
}: {
  lang: Lang;
  activeProductId: string;
  activeStepIndex?: number;
  selectedUnitId?: string | null;
  showQcBranch?: boolean;
  onSelectStepIndex?: (idx: number) => void;
  onSelectProduct: (productId: string) => void;
  onSelectUnitId?: (unitId: string) => void;
  onClearSelectedUnit?: () => void;
  onNavigate: (path: string) => void;
}) {
  const { catalog, getNodeById, getProductById } = useContent();
  const t = i18nByLang[lang];
  const v = t.ui.views;
  const mx = t.ui.map_explorer;

  const product = getProductById(activeProductId) ?? getProductById('jet') ?? catalog.products[0];
  if (!product) return null;

  const pathway = analyzeProductPathway(product, catalog.nodes, catalog.edges, showQcBranch);

  const handleInspectUnit = (uId: string, stepIdx?: number) => {
    if (typeof stepIdx === 'number' && onSelectStepIndex) {
      onSelectStepIndex(stepIdx);
    }
    if (onSelectUnitId) {
      onSelectUnitId(uId);
    } else {
      onNavigate(`/unit/${uId}/`);
    }
  };

  if (selectedUnitId && getNodeById(selectedUnitId) && onSelectUnitId && onClearSelectedUnit) {
    return (
      <section aria-label={v.mobile_region_aria} data-testid="mobile-step-view" className="space-y-3">
        <MobileUnitInspectorCard
          lang={lang}
          unitId={selectedUnitId}
          activePathway={pathway}
          showQcBranch={showQcBranch}
          onSelectUnit={(nextId) => onSelectUnitId(nextId)}
          onSelectProduct={onSelectProduct}
          onBackToJourney={onClearSelectedUnit}
          onNavigate={onNavigate}
        />
      </section>
    );
  }

  return (
    <section
      aria-label={v.mobile_region_aria}
      data-testid="mobile-step-view"
      className="space-y-3"
    >
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100"
      >
        <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
        <p className="leading-relaxed">
          {v.mobile_wide_hint}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div
          role="tablist"
          aria-label={t.layout.product_selector_heading}
          className="flex flex-wrap gap-1.5"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            const idx = catalog.products.findIndex((p) => p.id === product.id);
            const delta = e.key === 'ArrowRight' ? 1 : -1;
            const nextIdx = (idx + delta + catalog.products.length) % catalog.products.length;
            const nextProd = catalog.products[nextIdx];
            if (!nextProd) return;
            onSelectProduct(nextProd.id);
            const tabBtn = e.currentTarget.querySelector<HTMLButtonElement>(
              `[data-product-tab="${nextProd.id}"]`
            );
            tabBtn?.focus();
          }}
        >
          {catalog.products.map((item) => {
            const active = item.id === product.id;
            return (
              <button
                key={item.id}
                data-product-tab={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectProduct(item.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors ${
                  active
                    ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                    : 'border-slate-200 bg-white font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-sm ${PRODUCT_SWATCH[item.color_token]}`}
                  aria-hidden="true"
                />
                <span>{pickText(item.name, lang)}</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  {item.route.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {pickText(product.name, lang)}
                {v.process_steps_suffix}
              </h2>
              <StatusBadge status={product.status} verifiedOn={product.verified_on} lang={lang} />
            </div>
            {product.note && (
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {pickText(product.note, lang)}
              </p>
            )}
            {onSelectUnitId && (
              <p className="mt-1 text-[11px] text-sky-800 dark:text-sky-300">
                {mx.mobile_select_unit_hint}
              </p>
            )}
          </div>
          <a
            href={`/route/${product.id}/`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/route/${product.id}/`);
            }}
            className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            {v.open_route_page}
          </a>
        </div>

        <ol className="mt-3 space-y-1">
          {pathway.stages.map((stage, idx) => {
            const unitId = stage.unitId;
            const unit = getNodeById(unitId);
            const isCurrent = activeStepIndex === idx;
            const outStream = stage.outgoingEdge?.stream
              ? translateStreamLabel(stage.outgoingEdge.stream, lang)
              : null;
            const converges = pathway.convergingNodeIds.has(unitId);

            return (
              <li key={`${unitId}-${idx}`}>
                <div
                  className={`rounded-lg border p-3 transition-colors ${
                    isCurrent
                      ? 'border-sky-700 bg-sky-50/70 dark:border-sky-500 dark:bg-sky-950/40'
                      : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-700 font-mono text-xs font-bold text-white tabular-nums">
                        {idx + 1}
                      </span>
                      {unit && (
                        <UnitIcon
                          unitId={unit.id}
                          symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                          role={unit.role}
                          className="mt-0.5 h-6 w-8 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {pickText(unit?.name, lang) || unitId}
                          </span>
                          {stage.isOptionalStep && (
                            <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                              ({mx.optional_badge})
                            </span>
                          )}
                          {converges && (
                            <span className="text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300">
                              · {mx.converge_badge}
                            </span>
                          )}
                        </div>
                        {unit && (
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {pickText(unit.summary, lang)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {onSelectUnitId ? (
                        <button
                          type="button"
                          onClick={() => handleInspectUnit(unitId, idx)}
                          className="inline-flex min-h-[34px] items-center rounded-md border border-sky-700/40 bg-white px-2.5 text-[11px] font-semibold text-sky-800 hover:bg-sky-50 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-300"
                        >
                          {mx.mobile_inspect_unit}
                        </button>
                      ) : (
                        <>
                          {onSelectStepIndex && (
                            <button
                              type="button"
                              onClick={() => onSelectStepIndex(idx)}
                              className="inline-flex min-h-[32px] items-center rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {v.select_step}
                            </button>
                          )}
                          <a
                            href={`/unit/${unitId}/`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/unit/${unitId}/`);
                            }}
                            className="inline-flex min-h-[32px] items-center rounded-md border border-sky-700/30 bg-white px-2.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-400"
                          >
                            {v.unit_l1_short}
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {idx < pathway.stages.length - 1 && outStream && (
                  <div className="flex items-center gap-1.5 py-1 pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                    <ArrowDown className="h-3 w-3 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    <span>{outStream}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {pathway.convergingBranches.length > 0 && (
          <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs dark:border-indigo-900 dark:bg-indigo-950/30">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-indigo-950 dark:text-indigo-200">
              <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{mx.journey_branches_heading}</span>
            </div>
            {pathway.convergingBranches.map((branch) => (
              <div key={branch.blendSourceId} className="flex flex-wrap items-center gap-1.5">
                {branch.unitIds.map((uId, bIdx) => (
                  <span key={`${uId}-${bIdx}`} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleInspectUnit(uId)}
                      className="rounded border border-indigo-200 bg-white px-2 py-1 text-[11px] font-medium text-indigo-950 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200"
                    >
                      {pickText(getNodeById(uId)?.name, lang) || uId}
                    </button>
                    {bIdx < branch.unitIds.length - 1 && <span aria-hidden="true">→</span>}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
