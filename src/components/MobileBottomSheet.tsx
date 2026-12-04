import { useState } from 'react';
import { BookOpen, SlidersHorizontal } from 'lucide-react';
import { i18nByLang } from '../data';
import type { RouteMatch } from '../utils/router';
import { type ExplanationContext, ExplanationPanelContent } from './ExplanationPanel';

export type SheetStage = 'peek' | 'half' | 'full';

interface MobileBottomSheetProps {
  route: RouteMatch;
  ctx: ExplanationContext;
  onOpenSettings: () => void;
}

const STAGE_HEIGHT: Record<SheetStage, string> = {
  peek: 'h-auto',
  half: 'h-[48vh]',
  full: 'h-[84vh]',
};

export function MobileBottomSheet({ route, ctx, onOpenSettings }: MobileBottomSheetProps) {
  const [stage, setStage] = useState<SheetStage>('peek');
  const { lang } = ctx;
  const t = i18nByLang[lang];
  const expanded = stage !== 'peek';

  return (
    <section
      aria-label={lang === 'ja' ? 'モバイル操作シート' : 'Mobile control sheet'}
      className={`fixed inset-x-0 bottom-0 z-40 flex flex-col border-t border-slate-300 bg-white shadow-lg transition-transform md:hidden dark:border-slate-700 dark:bg-slate-900 ${STAGE_HEIGHT[stage]}`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 ${
          expanded ? 'border-b border-slate-200 dark:border-slate-800' : ''
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setStage((s) => (s === 'peek' ? 'half' : 'peek'))}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
              expanded
                ? 'bg-slate-900 text-white dark:bg-sky-700'
                : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.layout.panel_heading}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.nav.settings}
            title={t.nav.settings}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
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

      {expanded && (
        <div className="flex-1 overflow-y-auto p-4">
          <ExplanationPanelContent route={route} ctx={ctx} />
        </div>
      )}
    </section>
  );
}
