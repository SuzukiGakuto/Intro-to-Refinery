import { AlertCircle, ArrowLeft, ArrowRight, PencilLine } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { formatText, i18nByLang, pickText } from '../../data';
import type { Lang, ScenarioItem } from '../../types/data';
import type { FractionYieldResult } from '../../utils/model';
import { analyzeProductPathway } from '../../utils/refineryGraph';
import { StatusBadge } from '../MetaBadges';
import { RefineryMapSvg } from '../RefineryMapSvg';
import { UnitIcon } from '../UnitSymbolSvg';
import { MobileProductStepView } from './MobileProductStepView';
import { ProductRouteRibbon } from './ProductRouteRibbon';
import { MissingDataCard, PRODUCT_SWATCH } from './viewShared';

interface ProductRouteViewProps {
  productId: string;
  lang: Lang;
  isWideScreen: boolean;
  routeStepIndex: number;
  onChangeRouteStep: (idx: number) => void;
  affectedNodes: Set<string>;
  activeScenario?: ScenarioItem;
  yields: FractionYieldResult;
  keroEndPoint: number;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onOpenInspector: () => void;
  onNavigate: (path: string) => void;
}

export function ProductRouteView({
  productId,
  lang,
  isWideScreen,
  routeStepIndex,
  onChangeRouteStep,
  affectedNodes,
  activeScenario,
  yields,
  keroEndPoint,
  showQcBranch,
  onToggleQcBranch,
  onOpenInspector,
  onNavigate,
}: ProductRouteViewProps) {
  const {
    catalog,
    canUseDevEditor,
    getNodeById,
    getProductById,
    isEditorUnlocked,
    openSectionEditor,
  } = useContent();
  const editorActive = import.meta.env.DEV && canUseDevEditor && isEditorUnlocked;
  const t = i18nByLang[lang];
  const v = t.ui.views;

  const product = getProductById(productId);
  if (!product) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

  const safeIdx = Math.max(0, Math.min(product.route.length - 1, routeStepIndex));
  const activeStepUnitId = product.route[safeIdx];
  const activeStepUnit = getNodeById(activeStepUnitId);
  const scenarioAffectsProduct = activeScenario?.affected_products.includes(product.id);
  const pathwayAnalysis = analyzeProductPathway(
    product,
    catalog.nodes,
    catalog.edges,
    showQcBranch
  );

  return (
    <div className="space-y-4">
      {/* Compact Route Title & Active Step Navigator */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`h-3.5 w-3.5 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
              aria-hidden="true"
            />
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100">
              {pickText(product.name, lang)}
              {v.route_title_suffix}
            </h1>
            <StatusBadge status={product.status} verifiedOn={product.verified_on} lang={lang} />
            {scenarioAffectsProduct && activeScenario && (
              <span className="inline-flex items-center gap-1 border border-rose-300 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pickText(activeScenario.title, lang)}</span>
              </span>
            )}
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t.site.updated_label}: {product.updated}
            </span>
            {editorActive && (
              <button
                type="button"
                onClick={() => openSectionEditor('routes', product.id)}
                className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
              >
                <PencilLine className="h-3 w-3" aria-hidden="true" />
                <span>{v.edit_route}</span>
              </button>
            )}
          </div>
          {product.note && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {pickText(product.note, lang)}
            </p>
          )}
        </div>

        {/* Active Step Bar with Unit Symbol */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          {activeStepUnit && (
            <UnitIcon
              unitId={activeStepUnit.id}
              symbolId={catalog.unitSymbols[activeStepUnit.id] ?? activeStepUnit.symbolId}
              role={activeStepUnit.role}
              className="h-7 w-10 shrink-0"
            />
          )}
          <div className="min-w-0 pr-2">
            <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {formatText(v.route_step_tpl, {
                step: safeIdx + 1,
                total: product.route.length,
              })}
            </div>
            <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
              {pickText(activeStepUnit?.name, lang) || activeStepUnitId}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => onChangeRouteStep(Math.max(0, safeIdx - 1))}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{v.prev_short}</span>
            </button>
            <button
              type="button"
              disabled={safeIdx === product.route.length - 1}
              onClick={() => onChangeRouteStep(Math.min(product.route.length - 1, safeIdx + 1))}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <span>{v.next_short}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenInspector}
              className="hidden md:inline-flex min-h-[34px] items-center rounded-md bg-sky-700 px-3 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600"
            >
              {v.details}
            </button>
          </div>
        </div>
      </div>

      {isWideScreen ? (
        <>
          <RefineryMapSvg
            lang={lang}
            highlightRoute={product.route}
            pathwayAnalysis={pathwayAnalysis}
            routeColorToken={product.color_token}
            activeStepUnitId={activeStepUnitId}
            affectedNodes={affectedNodes}
            yields={yields}
            keroEndPoint={keroEndPoint}
            showQcBranch={showQcBranch}
            onToggleQcBranch={onToggleQcBranch}
            onSelectUnit={(unitId) => {
              const idx = product.route.indexOf(unitId);
              if (idx !== -1) {
                onChangeRouteStep(idx);
                onOpenInspector();
              } else {
                onNavigate(`/unit/${unitId}/`);
              }
            }}
          />

          <ProductRouteRibbon
            lang={lang}
            activeProductId={product.id}
            isMapOrHome={false}
            onNavigate={onNavigate}
            onOpenInspector={onOpenInspector}
          />

          {/* Ordered Step Strip */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {v.ordered_steps_heading}
            </h2>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {product.route.map((unitId, idx) => {
                const unit = getNodeById(unitId);
                const isCurrent = idx === safeIdx;
                return (
                  <li key={`${unitId}-${idx}`} className="min-w-0">
                    <div
                      className={`flex min-h-[48px] min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                        isCurrent
                          ? 'border-sky-700 bg-sky-50 dark:border-sky-500 dark:bg-sky-950/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => onChangeRouteStep(idx)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                      >
                        <span className="font-mono font-bold text-sky-700 tabular-nums dark:text-sky-400">
                          {idx + 1}.
                        </span>
                        {unit && (
                          <UnitIcon
                            unitId={unit.id}
                            symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                            role={unit.role}
                            className="h-5 w-7 shrink-0"
                          />
                        )}
                        <span
                          className={`truncate ${
                            isCurrent
                              ? 'font-semibold text-sky-950 dark:text-sky-100'
                              : 'font-medium text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {pickText(unit?.name, lang) || unitId}
                        </span>
                      </button>
                      <a
                        href={`/unit/${unitId}/`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/unit/${unitId}/`);
                        }}
                        aria-label={formatText(v.open_unit_page_aria_tpl, {
                          name: pickText(unit?.name, lang),
                        })}
                        className="shrink-0 text-[11px] font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        L1
                      </a>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      ) : (
        <MobileProductStepView
          lang={lang}
          activeProductId={product.id}
          activeStepIndex={safeIdx}
          onSelectStepIndex={onChangeRouteStep}
          onSelectProduct={(pid) => onNavigate(`/route/${pid}/`)}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}
