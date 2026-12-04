import { ExternalLink, FileText } from 'lucide-react';
import { i18nByLang, pickText, publication } from '../../data';
import type { Lang } from '../../types/data';
import { isSafeExternalUrl } from '../../utils/router';

interface AboutAuthorSectionProps {
  lang: Lang;
  onNavigate: (path: string) => void;
}

export function AboutAuthorSection({ lang, onNavigate }: AboutAuthorSectionProps) {
  const h = i18nByLang[lang].ui.home;
  const authorName = pickText(publication.author, lang);
  const authorBio = pickText(publication.bio, lang);
  const hasNoteUrl = Boolean(publication.url && isSafeExternalUrl(publication.url));

  return (
    <section
      aria-labelledby="about-author-heading"
      className="rounded-xl border border-slate-200 bg-stone-100/75 px-5 py-5 sm:px-6 dark:border-slate-800 dark:bg-slate-900/75"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <h2
              id="about-author-heading"
              className="text-sm font-bold text-slate-900 dark:text-slate-100"
            >
              {h.author_heading}
            </h2>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {authorName}
            </span>
            <span className="border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {h.author_role}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {authorBio || h.author_project_note}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {hasNoteUrl && (
            <a
              href={publication.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-600 hover:text-sky-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-sky-400 dark:hover:text-sky-300"
            >
              <span>{h.author_read_note}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
          <a
            href="/articles/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/articles/');
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-2 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{h.author_articles_link}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
