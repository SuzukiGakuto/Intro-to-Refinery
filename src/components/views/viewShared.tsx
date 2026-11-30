import { useEffect, useState } from 'react';
import { i18nByLang } from '../../data';
import type { Lang, ProductColorToken } from '../../types/data';

export function useIsWideScreen(minWidthPx = 900): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia(`(min-width: ${minWidthPx}px)`).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia(`(min-width: ${minWidthPx}px)`);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [minWidthPx]);

  return matches;
}

export const PRODUCT_SWATCH: Record<ProductColorToken, string> = {
  teal: 'bg-teal-600',
  amber: 'bg-amber-600',
  rose: 'bg-rose-600',
  emerald: 'bg-emerald-600',
  slate: 'bg-slate-600',
  indigo: 'bg-indigo-600',
  sky: 'bg-sky-600',
};

export function MissingDataCard({
  lang,
  title,
  onNavigate,
}: {
  lang: Lang;
  title?: string;
  onNavigate: (path: string) => void;
}) {
  const t = i18nByLang[lang];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        {title ?? t.states.missing_data}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        {t.ui.views.missing_body}
      </p>
      <div className="mt-4 flex justify-center gap-3">
        <a
          href="/map/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/map/');
          }}
          className="inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
        >
          {t.nav.map}
        </a>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
        >
          {t.nav.home}
        </a>
      </div>
    </div>
  );
}
