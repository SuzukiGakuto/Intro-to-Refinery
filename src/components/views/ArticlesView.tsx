import { ExternalLink } from 'lucide-react';
import { articles, i18nByLang, references } from '../../data';
import type { Lang } from '../../types/data';
import { trackEvent } from '../../utils/model';
import { isSafeExternalUrl } from '../../utils/router';
import { TierBadge } from '../MetaBadges';

export function ArticlesView({ lang }: { lang: Lang }) {
  const t = i18nByLang[lang];
  const v = t.ui.views;

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.nav.articles}
          </h1>
          <TierBadge tier={1} lang={lang} />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {v.articles_intro}
        </p>

        <div className="space-y-2">
          {articles.map((article) => {
            const isPublished =
              article.status === 'published' && Boolean(article.url) && isSafeExternalUrl(article.url!);
            const plannedLabel = `${t.article_badges.planned}（Day ${article.planned_day}）`;

            return (
              <div
                key={article.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    {isPublished ? (
                      <span className="border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {t.article_badges.published}
                      </span>
                    ) : (
                      <span className="border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {plannedLabel}
                      </span>
                    )}
                    {article.nodes.length > 0 && (
                      <span>· {article.nodes.join(', ')}</span>
                    )}
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {article.title}
                  </h2>
                </div>

                {isPublished ? (
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${article.title} — ${v.read_article_note} (${v.article_external_hint})`}
                    onClick={() => trackEvent('article_clicked', { article: article.id })}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50/70 px-3.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60"
                  >
                    <span>{v.read_article_note}</span>
                    <span className="text-[11px] font-normal text-sky-700 dark:text-sky-400">
                      ({v.article_external_hint})
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span
                    aria-label={plannedLabel}
                    className="inline-flex min-h-[32px] shrink-0 items-center border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {plannedLabel}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {v.reference_registry_heading}
        </h2>
        <div className="space-y-2">
          {references.map((ref) => (
            <div
              key={ref.id}
              className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="border border-slate-300 bg-slate-100 px-2 py-0.5 font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {t.reference_types[ref.type]}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {ref.title}
                  </span>
                </div>
                <span className="font-mono text-slate-500 uppercase dark:text-slate-400">
                  {ref.lang}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-400">
                <span>
                  {v.publisher_colon} {ref.publisher}
                </span>
                <span className="font-mono tabular-nums">
                  {v.checked_colon} {ref.checked}
                </span>
                {ref.url && isSafeExternalUrl(ref.url) && (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline dark:text-sky-400"
                  >
                    <span>{ref.url}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              <div className="mt-1 text-slate-500 dark:text-slate-400">
                {v.license_colon} {ref.license}
              </div>
              {(ref.standard_code || ref.standard_version || ref.notes) && (
                <div className="mt-1 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {(ref.standard_code || ref.standard_version) && (
                    <div className="font-mono">
                      {[ref.standard_code, ref.standard_version].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  {ref.notes && <div>{ref.notes}</div>}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
