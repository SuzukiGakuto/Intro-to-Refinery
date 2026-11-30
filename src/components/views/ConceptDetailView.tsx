import { ExternalLink, PencilLine } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { getArticleById, i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import { trackEvent } from '../../utils/model';
import { isSafeExternalUrl } from '../../utils/router';
import { UnitIcon } from '../UnitSymbolSvg';
import { ConceptDiagramSvg } from './ConceptDiagramSvg';
import { MissingDataCard } from './viewShared';

export function ConceptDetailView({
  conceptId,
  lang,
  onNavigate,
}: {
  conceptId: string;
  lang: Lang;
  onNavigate: (path: string) => void;
}) {
  const {
    canUseDevEditor,
    getConceptById,
    getNodeById,
    isEditorUnlocked,
    openSectionEditor,
  } = useContent();
  const editorActive = import.meta.env.DEV && canUseDevEditor && isEditorUnlocked;
  const t = i18nByLang[lang];
  const v = t.ui.views;

  const concept = getConceptById(conceptId);
  if (!concept) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

  const relatedUnits = concept.related_nodes
    .map((id) => getNodeById(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));
  const relatedArticles = concept.articles
    .map((id) => getArticleById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {concept.layer} {v.concept_card_suffix}
          </span>
          <div className="flex items-center gap-2">
            {editorActive && (
              <button
                type="button"
                onClick={() => openSectionEditor('concepts', concept.id)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
              >
                <PencilLine className="h-3 w-3" aria-hidden="true" />
                <span>{v.edit_concept}</span>
              </button>
            )}
            <span className="font-mono tabular-nums">
              {t.site.updated_label}: {concept.updated}
            </span>
          </div>
        </div>

        <h1 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100">
          {pickText(concept.name, lang)}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {pickText(concept.summary, lang)}
        </p>

        <div className="mt-4">
          <ConceptDiagramSvg conceptId={concept.id} lang={lang} />
        </div>

        {concept.mechanism && (
          <div className="mt-4 space-y-1">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {v.concept_mechanism_heading}
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {pickText(concept.mechanism, lang)}
            </p>
          </div>
        )}

        {concept.key_point && (
          <div className="mt-4 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
            <strong className="font-semibold">{v.concept_key_takeaway_prefix}</strong>
            {pickText(concept.key_point, lang)}
          </div>
        )}

        {relatedUnits.length > 0 && (
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {v.concept_related_units}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {relatedUnits.map((unit) => (
                <a
                  key={unit.id}
                  href={`/unit/${unit.id}/`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/unit/${unit.id}/`);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-medium text-sky-700 hover:bg-slate-50 dark:border-slate-700 dark:text-sky-400 dark:hover:bg-slate-800"
                >
                  <UnitIcon unitId={unit.id} role={unit.role} className="h-5 w-7 shrink-0" />
                  <span>{pickText(unit.name, lang)}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {relatedArticles.length > 0 && (
          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {v.concept_related_articles}
            </h2>
            <ul className="mt-2 space-y-1.5 text-xs">
              {relatedArticles.map((art) => (
                <li key={art.id}>
                  {art.status === 'published' && art.url && isSafeExternalUrl(art.url) ? (
                    <a
                      href={art.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('article_clicked', { article: art.id })}
                      className="inline-flex items-center gap-1 text-sky-700 hover:underline dark:text-sky-400"
                    >
                      <span>{art.title}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      [{t.article_badges.planned} Day {art.planned_day}] {art.title}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
