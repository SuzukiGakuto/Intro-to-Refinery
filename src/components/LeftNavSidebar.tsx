import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import type { Lang, ProductColorToken } from '../types/data';
import type { RouteMatch } from '../utils/router';

interface LeftNavSidebarProps {
  lang: Lang;
  route: RouteMatch;
  onNavigate: (path: string) => void;
}

const PRODUCT_SWATCH: Record<ProductColorToken, string> = {
  teal: 'bg-teal-600',
  amber: 'bg-amber-600',
  rose: 'bg-rose-600',
  emerald: 'bg-emerald-600',
  slate: 'bg-slate-600',
  indigo: 'bg-indigo-600',
  sky: 'bg-sky-600',
};

export function ProductChipList({
  lang,
  activeProductId,
  onNavigate,
}: {
  lang: Lang;
  activeProductId?: string;
  onNavigate: (path: string) => void;
}) {
  const { catalog } = useContent();
  return (
    <div className="space-y-1.5">
      {catalog.products.map((product) => {
        const active = activeProductId === product.id;
        const href = `/route/${product.id}/`;
        return (
          <a
            key={product.id}
            href={href}
            aria-current={active ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(href);
            }}
            className={`flex min-h-[44px] items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors ${
              active
                ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-100'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
                aria-hidden="true"
              />
              <span className="truncate">{pickText(product.name, lang)}</span>
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {lang === 'ja' ? `${product.route.length}工程` : `${product.route.length} steps`}
            </span>
          </a>
        );
      })}
    </div>
  );
}

export function LeftNavSidebar({ lang, route, onNavigate }: LeftNavSidebarProps) {
  const activeProductId = route.kind === 'route' ? route.productId : undefined;
  const t = i18nByLang[lang];

  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/map/', label: t.nav.map },
    { href: '/chain/', label: t.nav.chain },
    { href: '/crude/', label: t.nav.crude },
    { href: '/scenarios/', label: t.nav.scenarios },
    { href: '/articles/', label: t.nav.articles },
    { href: '/glossary/', label: t.nav.glossary },
  ];

  return (
    <aside
      aria-label={t.layout.nav_heading}
      className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:gap-6 md:border-r md:border-slate-200 md:bg-white md:p-4 dark:md:border-slate-800 dark:md:bg-slate-900"
    >
      <div>
        <h2 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {t.layout.nav_heading}
        </h2>
        <nav aria-label={t.layout.nav_heading} className="space-y-1">
          {navItems.map((item) => {
            const active = route.path === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.href);
                }}
                className={`flex min-h-[40px] items-center rounded-lg px-3 py-2 text-sm transition-colors ${
                  active
                    ? 'bg-slate-900 font-semibold text-white dark:bg-sky-700 dark:text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {t.layout.product_selector_heading}
        </h2>
        <ProductChipList lang={lang} activeProductId={activeProductId} onNavigate={onNavigate} />
      </div>
    </aside>
  );
}
