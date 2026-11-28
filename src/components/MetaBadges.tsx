import { useState } from 'react';
import { BookOpen, CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';
import { getReferenceById, i18nByLang } from '../data';
import type { Lang } from '../types/data';
import type { SpecStatus } from '../utils/model';

export function TypicalBadge({ lang }: { lang: Lang }) {
  return (
    <span className="inline-flex items-center border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
      {i18nByLang[lang].site.typical_badge}
    </span>
  );
}

export function TierBadge({ tier, lang }: { tier: 1 | 2 | 3; lang: Lang }) {
  const t = i18nByLang[lang].tiers;
  const label = tier === 1 ? t.tier1 : tier === 2 ? t.tier2 : t.tier3;
  return (
    <span className="inline-flex items-center border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
      Tier{tier}: {label}
    </span>
  );
}

export function SpecStatusBadge({ status, lang }: { status: SpecStatus; lang: Lang }) {
  const labels = i18nByLang[lang].spec_status;
  if (status === 'ok') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{labels.ok}</span>
      </span>
    );
  }
  if (status === 'warn') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{labels.warn}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{labels.fail}</span>
    </span>
  );
}

export function SourceButton({
  sourceId,
  checked,
  lang,
}: {
  sourceId: string;
  checked?: string;
  lang: Lang;
}) {
  const [open, setOpen] = useState(false);
  const refItem = getReferenceById(sourceId);
  const refTypes = i18nByLang[lang].reference_types;

  return (
    <span className="relative inline-block align-middle">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={lang === 'ja' ? `出典を確認: ${refItem?.title ?? sourceId}` : `Inspect source: ${refItem?.title ?? sourceId}`}
        className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={lang === 'ja' ? '出典情報' : 'Reference details'}
          className="absolute right-0 top-7 z-30 w-72 rounded-lg border border-slate-300 bg-white p-3 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {refItem ? refTypes[refItem.type] : 'Source'} · {refItem?.title ?? sourceId}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={lang === 'ja' ? '出典を閉じる' : 'Close source'}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {refItem && (
            <div className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300">
              <div>
                {lang === 'ja' ? '発行' : 'Publisher'}: {refItem.publisher}
              </div>
              <div>
                {lang === 'ja' ? '確認日' : 'Checked'}: <span className="font-mono tabular-nums">{checked ?? refItem.checked}</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {refItem.license}
              </div>
              {refItem.url && refItem.url !== 'TODO' && (
                <a
                  href={refItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-medium text-sky-700 hover:underline dark:text-sky-400"
                >
                  {lang === 'ja' ? '原典リンクを開く ↗' : 'Open reference URL ↗'}
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </span>
  );
}
