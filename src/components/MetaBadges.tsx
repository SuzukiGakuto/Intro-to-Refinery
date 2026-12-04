import { useId, useState } from 'react';
import { BookOpen, CheckCircle2, AlertTriangle, HelpCircle, XCircle, X } from 'lucide-react';
import { getReferenceById, i18nByLang } from '../data';
import type { Lang, VerificationStatus } from '../types/data';
import type { SpecStatus } from '../utils/model';
import { isSafeExternalUrl } from '../utils/router';

export function TypicalBadge({ lang, darkSurface = false }: { lang: Lang; darkSurface?: boolean }) {
  const cls = darkSurface
    ? 'border-slate-700 bg-slate-900 text-slate-200'
    : 'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
  return (
    <span className={`inline-flex items-center border px-2.5 py-1 text-xs font-medium ${cls}`}>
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

export function StatusBadge({
  status = 'draft',
  verifiedOn,
  lang,
}: {
  status?: VerificationStatus;
  verifiedOn?: string | null;
  lang: Lang;
}) {
  const labels = i18nByLang[lang].verification_status;
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{labels.verified}</span>
        {verifiedOn && (
          <span className="font-mono text-[10px] opacity-80 tabular-nums">
            ({verifiedOn})
          </span>
        )}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
      <span>{labels.draft}</span>
    </span>
  );
}

export function UnverifiedSourceBadge({ lang }: { lang: Lang }) {
  return (
    <span className="inline-flex items-center gap-1 border border-rose-300 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{i18nByLang[lang].unverified_source_badge}</span>
    </span>
  );
}

export function SpecStatusBadge({
  status,
  lang,
  isHeuristicRule = false,
}: {
  status: SpecStatus;
  lang: Lang;
  isHeuristicRule?: boolean;
}) {
  const [tipOpen, setTipOpen] = useState(false);
  const tipId = useId();
  const t = i18nByLang[lang];
  const labels = t.spec_status;
  const prefix = isHeuristicRule ? (lang === 'ja' ? '傾向: ' : 'Trend: ') : '';

  const colorClass =
    status === 'ok'
      ? 'text-emerald-700 dark:text-emerald-400'
      : status === 'warn'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-rose-700 dark:text-rose-400';

  const Icon =
    status === 'ok' ? CheckCircle2 : status === 'warn' ? AlertTriangle : XCircle;

  return (
    <span className="relative inline-flex items-center gap-1">
      <span
        title={isHeuristicRule ? t.educational_rule_tooltip : undefined}
        className={`inline-flex items-center gap-1 text-xs font-semibold ${colorClass}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {prefix}
          {labels[status]}
        </span>
      </span>

      {isHeuristicRule && (
        <>
          <button
            type="button"
            onClick={() => setTipOpen((v) => !v)}
            aria-expanded={tipOpen}
            aria-describedby={tipOpen ? tipId : undefined}
            aria-label={t.educational_rule_tooltip}
            title={t.educational_rule_tooltip}
            className="inline-flex h-4 w-4 items-center justify-center rounded text-slate-500 hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-300"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {tipOpen && (
            <span
              id={tipId}
              role="tooltip"
              className="absolute left-0 top-6 z-30 w-60 border border-slate-300 bg-white p-2 text-[11px] font-normal leading-snug text-slate-800 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t.educational_rule_tooltip}
            </span>
          )}
        </>
      )}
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
              {refItem.url && isSafeExternalUrl(refItem.url) && (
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
