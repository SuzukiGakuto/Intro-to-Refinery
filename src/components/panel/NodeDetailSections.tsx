import { ExternalLink, PencilLine } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { getArticleById, i18nByLang, pickText } from '../../data';
import type { Lang, NodeItem, UnitDetailSectionKey } from '../../types/data';
import { trackEvent } from '../../utils/model';
import { isSafeExternalUrl } from '../../utils/router';
import { StatusBadge } from '../MetaBadges';
import { NodeQuizBlock } from '../NodeQuizBlock';
import { UnitIcon } from '../UnitSymbolSvg';
import type { ExplanationContext } from './panelTypes';
import { formatStreamList } from '../../utils/streamLabels';
import { UnitConnectivitySection } from './UnitConnectivitySection';

export function DHookCallout({
  hook,
  lang,
  onNavigate,
}: {
  hook?: 'D1' | 'D2' | 'D3' | 'D4';
  lang: Lang;
  onNavigate: (path: string) => void;
}) {
  const p = i18nByLang[lang].ui.panel;
  const target =
    hook === 'D1'
      ? { href: '/route/jet/', label: p.d_hook_d1 }
      : hook === 'D2'
        ? { href: '/crude/', label: p.d_hook_d2 }
        : hook === 'D3'
          ? { href: '/scenarios/', label: p.d_hook_d3 }
          : { href: '/concept/distillation/', label: p.d_hook_d4 };

  return (
    <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
      <a
        href={target.href}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(target.href);
        }}
        className="inline-flex min-h-[36px] items-center text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
      >
        {target.label}
      </a>
    </div>
  );
}

export function NodeDetailSections({
  unit,
  ctx,
  hideInsideLink = false,
  contextProductId,
}: {
  unit: NodeItem;
  ctx: ExplanationContext;
  hideInsideLink?: boolean;
  contextProductId?: string | null;
}) {
  const {
    catalog,
    canUseDevEditor,
    getConceptById,
    isEditorUnlocked,
    openEditUnitModal,
    openSectionEditor,
  } = useContent();
  const { lang, engineerMode, onNavigate } = ctx;
  const t = i18nByLang[lang];
  const p = t.ui.panel;

  const unitConcepts = (unit.concepts ?? [])
    .map((id) => getConceptById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const unitArticles = (unit.articles ?? [])
    .map((id) => getArticleById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const renderSection = (key: UnitDetailSectionKey) => {
    const title = pickText(catalog.unitSectionTitles[key], lang);
    if (key === 'why_needed' && unit.why_needed) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.why_needed, lang)}
          </p>
        </div>
      );
    }
    if (key === 'control_points' && unit.control_points) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.control_points, lang)}
          </p>
          {engineerMode && unit.engineer_note && (
            <p className="mt-1 rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              <strong>{p.engineer_focus_prefix}</strong>
              {pickText(unit.engineer_note, lang)}
            </p>
          )}
        </div>
      );
    }
    if (key === 'troubles' && unit.troubles) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.troubles, lang)}
          </p>
        </div>
      );
    }
    if (key === 'economics_constraint' && unit.economics_constraint) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.economics_constraint, lang)}
          </p>
        </div>
      );
    }
    if (key === 'engineer_note' && engineerMode && unit.engineer_note && !unit.control_points) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.engineer_note, lang)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-start gap-3">
        <UnitIcon
          unitId={unit.id}
          symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
          role={unit.role}
          className="mt-1 h-9 w-12 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {unit.layer} · {t.roles[unit.role]}
            </p>
            <StatusBadge status={unit.status} verifiedOn={unit.verified_on} lang={lang} />
          </div>
          <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
            {pickText(unit.name, lang)}
          </h3>
          <p className="mt-1 text-xs font-medium text-sky-900 dark:text-sky-200">
            {pickText(unit.summary, lang)}
          </p>
        </div>
      </div>

      {import.meta.env.DEV && canUseDevEditor && isEditorUnlocked && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openEditUnitModal(unit.id)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
          >
            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{p.edit_unit_desc}</span>
          </button>
          <button
            type="button"
            onClick={() => openSectionEditor('unit-sections')}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <span>{p.edit_sections}</span>
          </button>
        </div>
      )}

      {unit.layer === 'L1' && (
        <UnitConnectivitySection
          unit={unit}
          ctx={ctx}
          contextProductId={contextProductId}
        />
      )}

      {(unit.inputs?.length || unit.outputs?.length) ? (
        <div className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {p.inputs_outputs}
          </h4>
          {unit.inputs && unit.inputs.length > 0 && (
            <p className="text-slate-700 dark:text-slate-300">
              {p.input_prefix} {formatStreamList(unit.inputs, lang)}
            </p>
          )}
          {unit.outputs && unit.outputs.length > 0 && (
            <p className="text-slate-700 dark:text-slate-300">
              {p.output_prefix} {formatStreamList(unit.outputs, lang)}
            </p>
          )}
        </div>
      ) : null}

      {catalog.unitSectionOrder.map((key) => renderSection(key))}

      {unit.id === 'cdu' && !hideInsideLink && (
        <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
          <a
            href="/unit/cdu/inside/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/unit/cdu/inside/');
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600"
          >
            {p.open_cdu_inside}
          </a>
        </div>
      )}

      {unitConcepts.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {p.related_principles}
          </h4>
          <ul className="space-y-1">
            {unitConcepts.map((concept) => (
              <li key={concept.id}>
                <a
                  href={`/concept/${concept.id}/`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/concept/${concept.id}/`);
                  }}
                  className="inline-flex min-h-[32px] items-center text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                >
                  {pickText(concept.name, lang)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {unitArticles.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {p.deep_dive_articles}
          </h4>
          <ul className="space-y-2">
            {unitArticles.map((article) => (
              <li key={article.id} className="text-xs">
                {article.status === 'published' && article.url && isSafeExternalUrl(article.url) ? (
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('article_clicked', { article: article.id, unit: unit.id })}
                    className="inline-flex items-start gap-1 text-sky-700 hover:underline dark:text-sky-400"
                  >
                    <span>{article.title}</span>
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">
                    [{t.article_badges.planned} Day {article.planned_day}] {article.title}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <NodeQuizBlock nodeId={unit.id} lang={lang} />

      <div className="border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {t.site.updated_label}: <span className="font-mono tabular-nums">{unit.updated}</span>
      </div>

      <DHookCallout hook={unit.d_hook} lang={lang} onNavigate={onNavigate} />
    </div>
  );
}
