import { useRef } from 'react';
import { X } from 'lucide-react';
import { i18nByLang } from '../data';
import type { Lang } from '../types/data';
import { useDialogFocusTrap } from '../utils/dialogFocus';
import type { RouteMatch } from '../utils/router';
import { ProductChipList } from './LeftNavSidebar';

interface MobileNavMenuProps {
  open: boolean;
  lang: Lang;
  currentPath: string;
  route: RouteMatch;
  onNavigate: (path: string) => void;
  onClose: () => void;
}

export function MobileNavMenu({
  open,
  lang,
  currentPath,
  route,
  onNavigate,
  onClose,
}: MobileNavMenuProps) {
  const drawerRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const t = i18nByLang[lang];

  useDialogFocusTrap(open, drawerRef, closeBtnRef, onClose);

  if (!open) return null;

  const activeProductId = route.kind === 'route' ? route.productId : undefined;
  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/map/', label: t.nav.map },
    { href: '/chain/', label: t.nav.chain },
    { href: '/crude/', label: t.nav.crude },
    { href: '/scenarios/', label: t.nav.scenarios },
    { href: '/articles/', label: t.nav.articles },
    { href: '/glossary/', label: t.nav.glossary },
    { href: '/about/', label: t.nav.about },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/40 md:hidden"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        id="mobile-nav-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.layout.nav_heading}
        className="flex max-h-[85vh] w-full flex-col border-b border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t.layout.nav_heading}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={lang === 'ja' ? 'メニューを閉じる' : 'Close menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <nav aria-label={t.layout.nav_heading} className="grid grid-cols-2 gap-2">
            {navItems.map((item, idx) => {
              const active = currentPath === item.href;
              const isLastOdd = idx === navItems.length - 1 && navItems.length % 2 === 1;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.href);
                    onClose();
                  }}
                  className={`flex min-h-[44px] items-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    isLastOdd ? 'col-span-2' : ''
                  } ${
                    active
                      ? 'border-sky-700 bg-sky-50 text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.layout.product_selector_heading}
            </h3>
            <ProductChipList
              lang={lang}
              activeProductId={activeProductId}
              onNavigate={(p) => {
                onNavigate(p);
                onClose();
              }}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
