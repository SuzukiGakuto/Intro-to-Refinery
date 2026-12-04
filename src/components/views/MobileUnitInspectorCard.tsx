import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, GitMerge } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { formatText, getArticleById, i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import {
  getUnitConnectivityContext,
  type ProductPathwayAnalysis,
} from '../../utils/refineryGraph';
import { isSafeExternalUrl } from '../../utils/router';
import { formatStreamList } from '../../utils/streamLabels';
import { StatusBadge } from '../MetaBadges';
import { UnitIcon } from '../UnitSymbolSvg';
import { PRODUCT_SWATCH } from './viewShared';

interface MobileUnitInspectorCardProps {
  lang: Lang;
  unitId: string;
  activePathway: ProductPathwayAnalysis | null;
  showQcBranch: boolean;
  onSelectUnit: (unitId: string) => void;
  onSelectProduct: (productId: string) => void;
  onBackToJourney: () => void;
  onNavigate: (path: string) => void;
}

export function MobileUnitInspectorCard({
  lang,
  unitId,
  activePathway,
  showQcBranch,
  onSelectUnit,
  onSelectProduct,
  onBackToJourney,
  onNavigate,
}: MobileUnitInspectorCardProps) {
  const { catalog } = useContent();
  const cardRef = useRef<HTMLDivElement>(null);
  const t = i18nByLang[lang];
  const mx = t.ui.map_explorer;
  const p = t.ui.panel;

  useEffect(() => {
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [unitId]);

  const ctx = getUnitConnectivityContext(
    unitId,
    catalog.nodes,
    catalog.edges,
    catalog.products,
    activePathway,
    lang,
    showQcBranch
  );

  if (!ctx) return null;
  const { unit, section, upstream, downstream, relatedProducts, roleInSelectedProduct } = ctx;

  const unitArticles = (unit.articles ?? [])
    .map((id) => getArticleById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <div
      ref={cardRef}
      data-testid="mobile-unit-inspector"
      className="scroll-mt-4 space-y-3 rounded-xl border border-sky-300 bg-white p-4 shadow-xs dark:border-sky-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
        <button
          type="button"
          onClick={onBackToJourney}
          className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {mx.mobile_back_to_route}
        </button>

        <a
          href={`/unit/${unit.id}/`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/unit/${unit.id}/`);
          }}
          className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
        >
          {mx.mobile_view_full_unit_page}
        </a>
      </div>

      {/* Unit Header */}
      <div className="flex items-start gap-3">
        <UnitIcon
          unitId={unit.id}
          symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
          role={unit.role}
          className="mt-1 h-8 w-11 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-sky-800 dark:text-sky-300">
              {pickText(section.label, lang)}
            </span>
            <StatusBadge status={unit.status} verifiedOn={unit.verified_on} lang={lang} />
          </div>
          <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
            {pickText(unit.name, lang)}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.summary, lang)}
          </p>
        </div>
      </div>

      {/* Role in Selected Product */}
      {roleInSelectedProduct && (
        <div className="rounded-lg border border-sky-200 bg-sky-50/75 p-3 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
          <div className="flex items-center gap-1.5 font-bold">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-sm ${PRODUCT_SWATCH[roleInSelectedProduct.product.color_token]}`}
              aria-hidden="true"
            />
            <span>
              {mx.role_in_product_heading} ({pickText(roleInSelectedProduct.product.name, lang)})
            </span>
          </div>
          <p className="mt-1 leading-relaxed">
            {roleInSelectedProduct.status === 'trunk' &&
              formatText(mx.role_trunk_tpl, {
                step: (roleInSelectedProduct.stepIndex ?? 0) + 1,
                total: roleInSelectedProduct.totalSteps ?? 1,
              })}
            {roleInSelectedProduct.status === 'branch' && mx.role_branch_tpl}
            {roleInSelectedProduct.status === 'utility-support' && mx.role_utility_tpl}
            {roleInSelectedProduct.status === 'outside' &&
              formatText(mx.role_outside_tpl, {
                product: pickText(roleInSelectedProduct.product.name, lang),
              })}
          </p>
          {roleInSelectedProduct.convergesFromLabels &&
            roleInSelectedProduct.convergesFromLabels.length >= 2 && (
              <div className="mt-1.5 flex items-start gap-1.5 text-[11px]">
                <GitMerge className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {formatText(mx.converges_note_tpl, {
                    streams: roleInSelectedProduct.convergesFromLabels.join(
                      lang === 'ja' ? ' ＋ ' : ' + '
                    ),
                  })}
                </span>
              </div>
            )}
        </div>
      )}

      {/* Purpose & Streams */}
      {unit.why_needed && (
        <div className="space-y-1 text-xs">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {pickText(catalog.unitSectionTitles.why_needed, lang)}
          </h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.why_needed, lang)}
          </p>
        </div>
      )}

      {(unit.inputs?.length || unit.outputs?.length) ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
          {unit.inputs && unit.inputs.length > 0 && (
            <p className="text-slate-700 dark:text-slate-300">
              <strong>{p.input_prefix}</strong> {formatStreamList(unit.inputs, lang)}
            </p>
          )}
          {unit.outputs && unit.outputs.length > 0 && (
            <p className="mt-0.5 text-slate-700 dark:text-slate-300">
              <strong>{p.output_prefix}</strong> {formatStreamList(unit.outputs, lang)}
            </p>
          )}
        </div>
      ) : null}

      {/* Upstream / Downstream Direct Navigation */}
      <div className="grid gap-3 border-t border-slate-200 pt-3 text-xs sm:grid-cols-2 dark:border-slate-800">
        <div className="space-y-1.5">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {mx.upstream_heading}
          </h4>
          {upstream.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">{mx.no_upstream}</p>
          ) : (
            <div className="space-y-1.5">
              {upstream.map((item) => (
                <button
                  key={item.edge.id}
                  type="button"
                  onClick={() => onSelectUnit(item.unit.id)}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                    item.isInActiveProduct
                      ? 'border-sky-300 bg-sky-50/70 text-sky-950 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100'
                      : 'border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    <span className="truncate">{pickText(item.unit.name, lang)}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                    {item.streamLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {mx.downstream_heading}
          </h4>
          {downstream.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">{mx.no_downstream}</p>
          ) : (
            <div className="space-y-1.5">
              {downstream.map((item) => (
                <button
                  key={item.edge.id}
                  type="button"
                  onClick={() => onSelectUnit(item.unit.id)}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                    item.isInActiveProduct
                      ? 'border-sky-300 bg-sky-50/70 text-sky-950 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100'
                      : 'border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                    <span className="truncate">{pickText(item.unit.name, lang)}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                    {item.streamLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {mx.related_products_heading}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {relatedProducts.map(({ product }) => {
              const isSelected = activePathway?.product.id === product.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    onSelectProduct(product.id);
                    onBackToJourney();
                  }}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium ${
                    isSelected
                      ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                      : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
                    aria-hidden="true"
                  />
                  <span>{pickText(product.name, lang)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Articles */}
      {unitArticles.some((a) => a.status === 'published' && a.url && isSafeExternalUrl(a.url)) && (
        <div className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {p.deep_dive_articles}
          </h4>
          {unitArticles
            .filter((a) => a.status === 'published' && a.url && isSafeExternalUrl(a.url))
            .map((article) => (
              <a
                key={article.id}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sky-700 hover:underline dark:text-sky-400"
              >
                <span>{article.title}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            ))}
        </div>
      )}
    </div>
  );
}
