import { ExternalLink } from 'lucide-react';
import { getLatestUpdatedDate, i18nByLang, pickText, publication } from '../data';
import type { Lang } from '../types/data';
import { isSafeExternalUrl } from '../utils/router';

interface FooterProps {
  lang: Lang;
  onNavigate: (path: string) => void;
}

export function Footer({ lang, onNavigate }: FooterProps) {
  const latestDate = getLatestUpdatedDate();
  const t = i18nByLang[lang];
  const h = t.ui.home;
  const authorName = pickText(publication.author, lang);
  const hasNoteUrl = Boolean(publication.url && isSafeExternalUrl(publication.url));

  const sectionLinks = [
    { href: '/', label: t.nav.home },
    { href: '/map/', label: t.nav.map },
    { href: '/chain/', label: t.nav.chain },
    { href: '/crude/', label: t.nav.crude },
    { href: '/scenarios/', label: t.nav.scenarios },
    { href: '/glossary/', label: t.nav.glossary },
  ];

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <div className="mx-auto max-w-[1440px] space-y-3 px-4 py-5 text-xs sm:px-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {t.site.title}
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-slate-600 dark:text-slate-400">
              {authorName}
            </span>
          </div>

          <nav
            aria-label={h.footer_nav_heading}
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5"
          >
            {sectionLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.href);
                }}
                className="font-medium text-slate-700 hover:text-sky-700 hover:underline dark:text-slate-300 dark:hover:text-sky-400"
              >
                {item.label}
              </a>
            ))}
            {hasNoteUrl && (
              <a
                href={publication.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline dark:text-sky-400"
              >
                <span>{h.footer_note_label}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            )}
          </nav>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
      </div>
    </footer>
  );
}
