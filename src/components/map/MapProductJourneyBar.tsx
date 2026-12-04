import { ArrowRight, GitBranch } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import type { ProductPathwayAnalysis } from '../../utils/refineryGraph';
import { translateStreamLabel } from '../../utils/streamLabels';
import { StatusBadge } from '../MetaBadges';
import { UnitIcon } from '../UnitSymbolSvg';
import { PRODUCT_SWATCH } from '../views/viewShared';

interface MapProductJourneyBarProps {
  lang: Lang;
  pathway: ProductPathwayAnalysis;
  selectedUnitId: string | null;
  onSelectUnit: (unitId: string) => void;
  onNavigate: (path: string) => void;
}

export function MapProductJourneyBar({
  lang,
  pathway,
  selectedUnitId,
  onSelectUnit,
  onNavigate,
}: MapProductJourneyBarProps) {
  const { catalog, getNodeById } = useContent();
  const t = i18nByLang[lang];
  const mx = t.ui.map_explorer;
  const { product, stages, convergingBranches, optionalUnitIds, convergingNodeIds } = pathway;

  return (
    <section
      aria-label={mx.journey_heading}
      data-testid="map-product-journey"
      className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`h-3 w-3 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
              aria-hidden="true"
            />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {pickText(product.name, lang)}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              · {lang === 'ja' ? product.name.en : product.name.ja}
            </span>
            <StatusBadge status={product.status} verifiedOn={product.verified_on} lang={lang} />
          </div>
          {product.note && (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {pickText(product.note, lang)}
            </p>
          )}
        </div>

        <a
          href={`/route/${product.id}/`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/route/${product.id}/`);
          }}
          className="inline-flex min-h-[34px] shrink-0 items-center rounded-lg border border-sky-700/30 bg-sky-50 px-3 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200 dark:hover:bg-sky-900/60"
        >
          {mx.open_step_route_view}
        </a>
      </div>

      {/* Sequential Main Manufacturing Chain */}
      <div className="mt-3">
        <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {mx.journey_heading}
        </h3>
        <div className="flex flex-wrap items-center gap-y-2.5 gap-x-1">
          {stages.map((stage, idx) => {
            const unit = getNodeById(stage.unitId);
            if (!unit) return null;
            const active = selectedUnitId === unit.id;
            const convergesHere = convergingNodeIds.has(unit.id);
            const streamName = stage.outgoingEdge?.stream
              ? translateStreamLabel(stage.outgoingEdge.stream, lang)
              : null;

            return (
              <div key={`${unit.id}-${idx}`} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  data-journey-unit={unit.id}
                  aria-pressed={active}
                  onClick={() => onSelectUnit(unit.id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left text-xs transition-colors ${
                    active
                      ? 'border-sky-700 bg-sky-50 font-bold text-sky-950 ring-1 ring-sky-700/30 dark:border-sky-500 dark:bg-sky-950/70 dark:text-sky-100'
                      : 'border-slate-200 bg-slate-50/70 font-medium text-slate-800 hover:border-sky-400 hover:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="font-mono text-[11px] font-bold text-sky-700 tabular-nums dark:text-sky-400">
                    {idx + 1}
                  </span>
                  <UnitIcon
                    unitId={unit.id}
                    symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                    role={unit.role}
                    className="h-4 w-6 shrink-0"
                  />
                  <span>{pickText(unit.name, lang)}</span>
                  {stage.isOptionalStep && (
                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      ({mx.optional_badge})
                    </span>
                  )}
                  {convergesHere && (
                    <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                      · {mx.converge_badge}
                    </span>
                  )}
                </button>

                {idx < stages.length - 1 && (
                  <span className="inline-flex items-center gap-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                    {streamName && (
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {streamName}
                      </span>
                    )}
                    <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Converging / Branch Pathways (e.g. Gasoline FCC blend source) */}
      {convergingBranches.length > 0 && (
        <div
          data-testid="map-converging-branches"
          className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50/60 p-3 text-xs dark:border-indigo-900 dark:bg-indigo-950/30"
        >
          <div className="mb-1.5 flex items-center gap-1.5 font-bold text-indigo-950 dark:text-indigo-200">
            <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{mx.journey_branches_heading}</span>
          </div>
          <div className="space-y-1.5">
            {convergingBranches.map((branch) => (
              <div key={branch.blendSourceId} className="flex flex-wrap items-center gap-1.5">
                {branch.unitIds.map((uId, bIdx) => {
                  const bUnit = getNodeById(uId);
                  if (!bUnit) return null;
                  const outEdge = branch.edges[bIdx];
                  const streamName = outEdge?.stream
                    ? translateStreamLabel(outEdge.stream, lang)
                    : null;
                  return (
                    <span key={`${uId}-${bIdx}`} className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSelectUnit(uId)}
                        className={`rounded border px-2 py-0.5 text-xs font-medium transition-colors ${
                          selectedUnitId === uId
                            ? 'border-indigo-700 bg-indigo-100 font-bold text-indigo-950 dark:border-indigo-400 dark:bg-indigo-900 dark:text-indigo-100'
                            : 'border-indigo-200 bg-white text-indigo-900 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200'
                        }`}
                      >
                        {pickText(bUnit.name, lang)}
                      </button>
                      {bIdx < branch.unitIds.length - 1 && (
                        <span className="text-[11px] text-indigo-800 dark:text-indigo-300">
                          → {streamName ? `${streamName} →` : ''}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional steps summary note */}
      {optionalUnitIds.size > 0 && (
        <div className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-amber-800 dark:text-amber-300">
            {mx.journey_optional_heading}:{' '}
          </span>
          {Array.from(optionalUnitIds)
            .map((id) => pickText(getNodeById(id)?.name, lang) || id)
            .join(lang === 'ja' ? '、' : ', ')}
        </div>
      )}
    </section>
  );
}
