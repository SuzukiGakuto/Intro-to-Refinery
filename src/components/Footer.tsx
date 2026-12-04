import { getLatestUpdatedDate, i18nByLang } from '../data';
import type { Lang } from '../types/data';

interface FooterProps {
  lang: Lang;
  onNavigate: (path: string) => void;
}

export function Footer({ lang, onNavigate }: FooterProps) {
  const latestDate = getLatestUpdatedDate();
  const t = i18nByLang[lang];

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-4 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-medium text-slate-800 dark:text-slate-200">
          {t.site.footer_disclaimer}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
          <a
            href="/about/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/about/');
            }}
            className="font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            {t.site.about_link}
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="/articles/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/articles/');
            }}
            className="font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            {t.site.sources_link}
          </a>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {t.site.updated_label}: {latestDate}
          </span>
        </div>
      </div>
    </footer>
  );
}
