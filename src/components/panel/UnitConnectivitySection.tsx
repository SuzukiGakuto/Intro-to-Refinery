import { ArrowLeft, ArrowRight, GitMerge } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { formatText, i18nByLang, pickText } from '../../data';
import type { NodeItem } from '../../types/data';
import {
  analyzeProductPathway,
  getUnitConnectivityContext,
} from '../../utils/refineryGraph';
import { PRODUCT_SWATCH } from '../views/viewShared';
import type { ExplanationContext } from './panelTypes';

interface UnitConnectivitySectionProps {
  unit: NodeItem;
  ctx: ExplanationContext;
  contextProductId?: string | null;
}

export function UnitConnectivitySection({
  unit,
  ctx,
  contextProductId,
}: UnitConnectivitySectionProps) {
  const { catalog, getProductById } = useContent();
  const {
    lang,
    activeMapProductId,
    showQcBranch = true,
    onSelectUnitOnMap,
    onSelectProductOnMap,
    onNavigate,
  } = ctx;

  const t = i18nByLang[lang];
  const mx = t.ui.map_explorer;

  const resolvedProductId = contextProductId ?? activeMapProductId ?? null;
  const activeProduct = resolvedProductId ? getProductById(resolvedProductId) : undefined;
  const activePathway = activeProduct
    ? analyzeProductPathway(activeProduct, catalog.nodes, catalog.edges, showQcBranch)
    : null;

  const connectivity = getUnitConnectivityContext(
    unit.id,
    catalog.nodes,
    catalog.edges,
    catalog.products,
    activePathway,
    lang,
    showQcBranch
  );

  if (!connectivity) return null;

  const handleJumpToUnit = (targetId: string) => {
    if (onSelectUnitOnMap) {
      onSelectUnitOnMap(targetId);
    } else {
      onNavigate(`/unit/${targetId}/`);
    }
  };

  const handleJumpToProduct = (productId: string) => {
    if (onSelectProductOnMap) {
      onSelectProductOnMap(productId);
    } else {
      onNavigate(`/route/${productId}/`);
    }
  };

  const roleInfo = connectivity.roleInSelectedProduct;

  return (
    <div className="space-y-3" data-testid="unit-connectivity-section">
      {/* Process Section Identity */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950">
        <span className="font-semibold text-slate-500 dark:text-slate-400">
          {mx.section_label_prefix}{' '}
        </span>
        <span className="font-bold text-slate-900 dark:text-slate-100">
          {pickText(connectivity.section.label, lang)}
        </span>
      </div>

      {/* Role in Selected Product Context */}
      {roleInfo && (
        <div
          data-testid="unit-product-role-card"
          className={`rounded-lg border p-3 text-xs ${
            roleInfo.status === 'outside'
              ? 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
              : 'border-sky-200 bg-sky-50/75 text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5 font-bold">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-sm ${PRODUCT_SWATCH[roleInfo.product.color_token]}`}
              aria-hidden="true"
            />
            <span>
              {mx.role_in_product_heading} ({pickText(roleInfo.product.name, lang)})
            </span>
          </div>

          <p className="mt-1.5 leading-relaxed">
            {roleInfo.status === 'trunk' &&
              formatText(mx.role_trunk_tpl, {
                step: (roleInfo.stepIndex ?? 0) + 1,
                total: roleInfo.totalSteps ?? 1,
              })}
            {roleInfo.status === 'branch' && mx.role_branch_tpl}
            {roleInfo.status === 'utility-support' && mx.role_utility_tpl}
            {roleInfo.status === 'outside' &&
              formatText(mx.role_outside_tpl, {
                product: pickText(roleInfo.product.name, lang),
              })}
          </p>

          {(roleInfo.incomingStreamLabel || roleInfo.outgoingStreamLabel) && (
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-700 dark:text-slate-300">
              {roleInfo.incomingStreamLabel && (
                <span>
                  {t.ui.panel.input_prefix} <strong>{roleInfo.incomingStreamLabel}</strong>
                </span>
              )}
              {roleInfo.outgoingStreamLabel && (
                <span>
                  {t.ui.panel.output_prefix} <strong>{roleInfo.outgoingStreamLabel}</strong>
                </span>
              )}
            </div>
          )}

          {roleInfo.convergesFromLabels && roleInfo.convergesFromLabels.length >= 2 && (
            <div className="mt-1.5 flex items-start gap-1.5 rounded border border-indigo-200 bg-white/80 px-2 py-1.5 text-[11px] text-indigo-950 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200">
              <GitMerge className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {formatText(mx.converges_note_tpl, {
                  streams: roleInfo.convergesFromLabels.join(lang === 'ja' ? ' ＋ ' : ' + '),
                })}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Upstream Units ("View Upstream Units") */}
      <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
        <h4 className="font-semibold text-slate-500 dark:text-slate-400">
          {mx.upstream_heading}
        </h4>
        {connectivity.upstream.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">{mx.no_upstream}</p>
        ) : (
          <ul className="space-y-1.5">
            {connectivity.upstream.map((item) => (
              <li key={item.edge.id}>
                <button
                  type="button"
                  data-nav-upstream={item.unit.id}
                  onClick={() => handleJumpToUnit(item.unit.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    item.isInActiveProduct
                      ? 'border-sky-300 bg-sky-50/70 text-sky-950 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    <span className="truncate">{pickText(item.unit.name, lang)}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-600 dark:text-slate-400">
                    {item.streamLabel}
                    {item.isUtility ? ` · ${mx.utility_badge}` : ''}
                    {item.isOptional ? ` · ${mx.optional_badge}` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Downstream Units ("View Downstream Units") */}
      <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
        <h4 className="font-semibold text-slate-500 dark:text-slate-400">
          {mx.downstream_heading}
        </h4>
        {connectivity.downstream.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">{mx.no_downstream}</p>
        ) : (
          <ul className="space-y-1.5">
            {connectivity.downstream.map((item) => (
              <li key={item.edge.id}>
                <button
                  type="button"
                  data-nav-downstream={item.unit.id}
                  onClick={() => handleJumpToUnit(item.unit.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    item.isInActiveProduct
                      ? 'border-sky-300 bg-sky-50/70 text-sky-950 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                    <span className="truncate">{pickText(item.unit.name, lang)}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-600 dark:text-slate-400">
                    {item.streamLabel}
                    {item.isUtility ? ` · ${mx.utility_badge}` : ''}
                    {item.isOptional ? ` · ${mx.optional_badge}` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Related Products Using This Unit */}
      {connectivity.relatedProducts.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {mx.related_products_heading}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {connectivity.relatedProducts.map(({ product, relation }) => {
              const isSelected = resolvedProductId === product.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => handleJumpToProduct(product.id)}
                  className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition-colors ${
                    isSelected
                      ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
                    aria-hidden="true"
                  />
                  <span>{pickText(product.name, lang)}</span>
                  {relation === 'blend-source' && (
                    <span className="text-[10px] text-indigo-700 dark:text-indigo-300">
                      ({mx.branch_badge})
                    </span>
                  )}
                  {relation === 'optional-step' && (
                    <span className="text-[10px] text-amber-700 dark:text-amber-300">
                      ({mx.optional_badge})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
