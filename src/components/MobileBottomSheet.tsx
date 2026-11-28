import { useState } from 'react';
import { i18nByLang } from '../data';
import type { RouteMatch } from '../utils/router';
import { type ExplanationContext, ExplanationPanelContent } from './ExplanationPanel';
import { ProductChipList } from './LeftNavSidebar';

export type SheetStage = 'peek' | 'half' | 'full';

interface MobileBottomSheetProps {
  route: RouteMatch;
  ctx: ExplanationContext;
}

const STAGE_HEIGHT: Record<SheetStage, string> = {
  peek: 'h-[88px]',
  half: 'h-[48vh]',
  full: 'h-[84vh]',
};

export function MobileBottomSheet({ route, ctx }: MobileBottomSheetProps) {
  const [stage, setStage] = useState<SheetStage>('peek');
  const [tab, setTab] = useState<'explain' | 'products'>('explain');
  const activeProductId = route.kind === 'route' ? route.productId : undefined;
  const { lang, onNavigate } = ctx;
  const t = i18nByLang[lang];

  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/map/', label: t.nav.map },
    { href: '/chain/', label: t.nav.chain },
    { href: '/crude/', label: t.nav.crude },
    { href: '/articles/', label: t.nav.articles },
    { href: '/glossary/', label: t.nav.glossary },
  ];

  return (
    <section
      aria-label={lang === 'ja' ? 'モバイル操作シート' : 'Mobile control sheet'}
      className={`fixed inset-x-0 bottom-0 z-40 flex flex-col border-t border-slate-300 bg-white shadow-lg transition-transform md:hidden dark:border-slate-700 dark:bg-slate-900 ${STAGE_HEIGHT[stage]}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={tab === 'explain'}
            onClick={() => {
              setTab('explain');
              if (stage === 'peek') setStage('half');
            }}
            className={`min-h-[44px] rounded-lg px-3 text-xs font-semibold ${
              tab === 'explain'
                ? 'bg-slate-900 text-white dark:bg-sky-700'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.layout.panel_heading}
          </button>
          <button
            type="button"
            aria-pressed={tab === 'products'}
            onClick={() => {
              setTab('products');
              if (stage === 'peek') setStage('half');
            }}
            className={`min-h-[44px] rounded-lg px-3 text-xs font-semibold ${
              tab === 'products'
                ? 'bg-slate-900 text-white dark:bg-sky-700'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {lang === 'ja' ? 'メニュー・製品' : 'Menu & Products'}
          </button>
        </div>

        <div
          className="flex items-center gap-1"
          role="group"
          aria-label={lang === 'ja' ? 'シート高さ切替' : 'Sheet height'}
        >
          {(['peek', 'half', 'full'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stage === s}
              onClick={() => setStage(s)}
              className={`min-h-[44px] min-w-[44px] rounded-lg border px-2 text-xs font-medium ${
                stage === s
                  ? 'border-sky-700 bg-sky-50 text-sky-900 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              {t.layout.sheet_stages[s]}
            </button>
          ))}
        </div>
      </div>

      {stage !== 'peek' && (
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'explain' ? (
            <ExplanationPanelContent route={route} ctx={ctx} />
          ) : (
            <div className="space-y-5">
              <div>
                <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.layout.nav_heading}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {navItems.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(item.href);
                        setStage('peek');
                      }}
                      className="flex min-h-[44px] items-center rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.layout.product_selector_heading}
                </h3>
                <ProductChipList
                  lang={lang}
                  activeProductId={activeProductId}
                  onNavigate={(p) => {
                    onNavigate(p);
                    setTab('explain');
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
