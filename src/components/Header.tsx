import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { i18nByLang } from '../data';
import type { Lang } from '../types/data';
import type { BreadcrumbItem } from '../utils/router';

interface HeaderProps {
  lang: Lang;
  currentPath: string;
  breadcrumbs: BreadcrumbItem[];
  onNavigate: (path: string) => void;
  onOpenSettings: () => void;
}

export function Header({
  lang,
  currentPath,
  breadcrumbs,
  onNavigate,
  onOpenSettings,
}: HeaderProps) {
  const t = i18nByLang[lang];

  const primaryNav = [
    { href: '/map/', label: t.nav.map },
    { href: '/chain/', label: t.nav.chain },
    { href: '/crude/', label: t.nav.crude },
    { href: '/articles/', label: t.nav.articles },
    { href: '/glossary/', label: t.nav.glossary },
  ];

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-[1440px] flex-nowrap md:flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 lg:gap-6 xl:gap-8 sm:px-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="min-w-0 truncate text-sm font-bold tracking-tight text-slate-900 hover:text-sky-700 sm:text-base lg:whitespace-nowrap lg:shrink-0 dark:text-slate-100 dark:hover:text-sky-400"
        >
          {t.site.title}
        </a>

        <nav
          aria-label={lang === 'ja' ? 'メインナビゲーション' : 'Main navigation'}
          className="hidden md:flex order-3 w-full flex-wrap items-center gap-x-5 gap-y-1 border-t border-slate-100 pt-2 text-sm font-medium text-slate-600 lg:order-none lg:w-auto lg:flex-nowrap lg:border-t-0 lg:pt-0 lg:gap-5 xl:gap-7 dark:border-slate-800/80 dark:text-slate-300"
        >
          {primaryNav.map((item) => {
            const active = currentPath === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.href);
                }}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  active
                    ? 'border-sky-700 text-slate-950 font-semibold dark:border-sky-400 dark:text-white'
                    : 'border-transparent hover:border-slate-300 hover:text-slate-900 dark:hover:border-slate-600 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.settings}</span>
          </button>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60">
        <nav
          aria-label={lang === 'ja' ? 'パンくずリスト' : 'Breadcrumb'}
          className="mx-auto flex max-w-[1440px] items-center gap-1.5 overflow-x-auto px-4 py-2 text-xs text-slate-600 sm:px-6 dark:text-slate-400"
        >
          {breadcrumbs.map((crumb, index) => (
            <span
              key={`${crumb.href}-${index}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {index > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              )}
              {crumb.current ? (
                <span
                  aria-current="page"
                  className="font-semibold text-slate-900 dark:text-slate-100"
                >
                  {crumb.label}
                </span>
              ) : (
                <a
                  href={crumb.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(crumb.href);
                  }}
                  className="hover:text-sky-700 hover:underline dark:hover:text-sky-400"
                >
                  {crumb.label}
                </a>
              )}
            </span>
          ))}
        </nav>
      </div>
    </header>
  );
}
