import { getReferenceById, i18nByLang, pickText } from '../data';
import {
  EVIDENCE_CLASSIFICATIONS,
  MODEL_CLASSIFICATIONS,
} from '../domain/engineering/classification';
import type {
  EvidenceClassification,
  Lang,
  LocalizedText,
  ModelClassification,
} from '../types/data';
import { SourceButton, TierBadge, UnverifiedSourceBadge } from './MetaBadges';

const EVIDENCE_TONE_CLASSES: Record<
  'emerald' | 'sky' | 'amber' | 'slate' | 'rose',
  string
> = {
  emerald:
    'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  sky: 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
  amber:
    'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
  slate:
    'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  rose: 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
};

export function EvidenceClassificationBadge({
  classification,
  lang,
}: {
  classification: EvidenceClassification;
  lang: Lang;
}) {
  const meta = EVIDENCE_CLASSIFICATIONS[classification];
  return (
    <span
      title={pickText(meta.description, lang)}
      className={`inline-flex items-center border px-2 py-0.5 text-[11px] font-medium ${EVIDENCE_TONE_CLASSES[meta.tone]}`}
    >
      {pickText(meta.label, lang)}
    </span>
  );
}

export function ModelClassificationBadge({
  modelClassification,
  lang,
}: {
  modelClassification: ModelClassification;
  lang: Lang;
}) {
  const meta = MODEL_CLASSIFICATIONS[modelClassification];
  return (
    <span
      title={pickText(meta.description, lang)}
      className="inline-flex items-center border border-indigo-300 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
    >
      {pickText(meta.label, lang)}
    </span>
  );
}

interface DataProvenanceBlockProps {
  lang: Lang;
  title?: string;
  tier?: 1 | 2 | 3;
  evidenceClassification: EvidenceClassification;
  modelClassification?: ModelClassification;
  sourceId: string;
  checkedDate: string;
  sourceVerified?: boolean;
  grade?: string;
  measurementMethod?: string;
  measurementBasis?: string;
  referenceCondition?: string;
  assumptions?: string | LocalizedText;
  compact?: boolean;
}

export function DataProvenanceBlock({
  lang,
  title,
  tier,
  evidenceClassification,
  modelClassification,
  sourceId,
  checkedDate,
  sourceVerified = true,
  grade,
  measurementMethod,
  measurementBasis,
  referenceCondition,
  assumptions,
  compact = false,
}: DataProvenanceBlockProps) {
  const p = i18nByLang[lang].ui.provenance;
  const refItem = getReferenceById(sourceId);
  const assumptionText =
    typeof assumptions === 'string'
      ? assumptions
      : assumptions
        ? pickText(assumptions, lang)
        : undefined;

  return (
    <div
      data-testid="data-provenance-block"
      className={`rounded-lg border border-slate-200 bg-slate-50/90 text-xs dark:border-slate-800 dark:bg-slate-950 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {title ?? p.heading}
          </span>
          {tier !== undefined && <TierBadge tier={tier} lang={lang} />}
          <EvidenceClassificationBadge classification={evidenceClassification} lang={lang} />
          {modelClassification && (
            <ModelClassificationBadge modelClassification={modelClassification} lang={lang} />
          )}
          {!sourceVerified && <UnverifiedSourceBadge lang={lang} />}
        </div>
        <SourceButton sourceId={sourceId} checked={checkedDate} lang={lang} />
      </div>

      <dl className="mt-2.5 grid gap-x-4 gap-y-1 text-[11px] sm:grid-cols-2">
        <div className="flex flex-wrap gap-1">
          <dt className="font-semibold text-slate-500 dark:text-slate-400">{p.source_label}:</dt>
          <dd className="text-slate-800 dark:text-slate-200">
            {refItem ? `${refItem.title} (${refItem.publisher})` : sourceId}
          </dd>
        </div>
        <div className="flex flex-wrap gap-1">
          <dt className="font-semibold text-slate-500 dark:text-slate-400">{p.checked_label}:</dt>
          <dd className="font-mono text-slate-800 tabular-nums dark:text-slate-200">
            {checkedDate}
          </dd>
        </div>
        {grade && (
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">{p.grade_label}:</dt>
            <dd className="text-slate-800 dark:text-slate-200">{grade}</dd>
          </div>
        )}
        {measurementMethod && (
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">{p.method_label}:</dt>
            <dd className="font-mono text-slate-800 dark:text-slate-200">{measurementMethod}</dd>
          </div>
        )}
        {measurementBasis && (
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">{p.basis_label}:</dt>
            <dd className="text-slate-800 dark:text-slate-200">{measurementBasis}</dd>
          </div>
        )}
        {referenceCondition && (
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">{p.condition_label}:</dt>
            <dd className="text-slate-800 dark:text-slate-200">{referenceCondition}</dd>
          </div>
        )}
      </dl>

      {assumptionText && (
        <p className="mt-2 border-t border-slate-200 pt-2 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {p.assumptions_label}:{' '}
          </span>
          {assumptionText}
        </p>
      )}
    </div>
  );
}
