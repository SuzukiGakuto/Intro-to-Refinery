import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { formatText, getSpecsForProduct, i18nByLang, pickText, rules } from '../../data';
import { resolveSpecEvidenceClassification } from '../../domain/engineering/classification';
import { evaluateSpecFlags } from '../../utils/model';
import { isSafeExternalUrl } from '../../utils/router';
import { EvidenceClassificationBadge } from '../DataProvenanceBlock';
import {
  SourceButton,
  SpecStatusBadge,
  StatusBadge,
  TierBadge,
  UnverifiedSourceBadge,
} from '../MetaBadges';
import { NodeDetailSections } from './NodeDetailSections';
import type { ExplanationContext } from './panelTypes';

export function RouteGuideContent({
  productId,
  ctx,
}: {
  productId: string;
  ctx: ExplanationContext;
}) {
  const { getNodeById, getProductById } = useContent();
  const { lang, selectedCrude, keroEndPoint, routeStepIndex, onChangeRouteStep } = ctx;
  const t = i18nByLang[lang];
  const p = t.ui.panel;

  const product = getProductById(productId);
  if (!product) {
    return <p className="text-sm text-slate-600 dark:text-slate-400">{t.states.missing_data}</p>;
  }

  const safeIdx = Math.max(0, Math.min(product.route.length - 1, routeStepIndex));
  const currentStepId = product.route[safeIdx];
  const currentUnit = getNodeById(currentStepId);
  const productSpecs = getSpecsForProduct(product.id);
  const specFlags = evaluateSpecFlags(keroEndPoint, selectedCrude, rules);

  return (
    <div className="space-y-4 text-sm">
      {/* Stepper controls (Section 6.3 keyboard & button navigation) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>
              {pickText(product.name, lang)} ·{' '}
              {formatText(p.step_progress_tpl, {
                step: safeIdx + 1,
                total: product.route.length,
              })}
            </span>
            <StatusBadge status={product.status} verifiedOn={product.verified_on} lang={lang} />
          </div>
          <span className="font-mono">{p.keys_hint}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => onChangeRouteStep(Math.max(0, safeIdx - 1))}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{p.prev}</span>
          </button>
          <button
            type="button"
            disabled={safeIdx === product.route.length - 1}
            onClick={() => onChangeRouteStep(Math.min(product.route.length - 1, safeIdx + 1))}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>{p.next}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {currentUnit && (
        <NodeDetailSections
          unit={currentUnit}
          ctx={ctx}
          contextProductId={product.id}
        />
      )}

      {/* Product Spec Checks tied to model (Section 6.3 & 8.3 & Phase B3/B8/B9) */}
      <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {p.product_specs_heading}
          </h4>
          <div className="flex flex-wrap items-center gap-1.5">
            <TierBadge tier={2} lang={lang} />
            <span
              title={t.educational_rule_tooltip}
              className="border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {t.educational_rule_badge}
            </span>
          </div>
        </div>
        {productSpecs.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.states.missing_data}
          </p>
        ) : (
          <ul className="space-y-2">
            {productSpecs.map((spec) => {
              const evaluation = specFlags[spec.id];
              const evidenceClass = resolveSpecEvidenceClassification(spec);
              const isGradeDependent =
                spec.limit.type === 'grade_dependent' || spec.limit.value === 'TODO';
              const hasTodo =
                spec.limit.value === 'TODO' ||
                spec.reference_standard?.name === 'TODO' ||
                spec.reference_standard?.url === 'TODO';
              return (
                <li
                  key={spec.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {pickText(spec.label, lang) || spec.property}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <EvidenceClassificationBadge classification={evidenceClass} lang={lang} />
                      {hasTodo && <UnverifiedSourceBadge lang={lang} />}
                      {evaluation && (
                        <SpecStatusBadge status={evaluation.status} lang={lang} isHeuristicRule />
                      )}
                      <SourceButton sourceId={spec.source} checked={spec.checked} lang={lang} />
                    </div>
                  </div>
                  <div className="mt-1 font-mono text-slate-600 tabular-nums dark:text-slate-400">
                    {isGradeDependent
                      ? `${t.grade_dependent}${spec.limit.unit ? ` (${spec.limit.unit})` : ''}`
                      : `${spec.limit.type}: ${String(spec.limit.value)} ${spec.limit.unit}`}
                  </div>
                  {(spec.grade || spec.test_method || spec.reference_condition) && (
                    <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {spec.grade && (
                        <div>
                          <span className="font-semibold">{t.ui.provenance.grade_label}: </span>
                          {spec.grade}
                        </div>
                      )}
                      {spec.test_method && (
                        <div>
                          <span className="font-semibold">{t.ui.provenance.method_label}: </span>
                          <span className="font-mono">{spec.test_method}</span>
                        </div>
                      )}
                      {spec.reference_condition && (
                        <div>
                          <span className="font-semibold">{t.ui.provenance.condition_label}: </span>
                          {spec.reference_condition}
                        </div>
                      )}
                    </div>
                  )}
                  {spec.reference_standard && (
                    <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">{t.reference_standard_label}: </span>
                      {spec.reference_standard.url && isSafeExternalUrl(spec.reference_standard.url) ? (
                        <a
                          href={spec.reference_standard.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-medium text-sky-700 hover:underline dark:text-sky-400"
                        >
                          <span>{spec.reference_standard.name}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="font-mono text-rose-700 dark:text-rose-400">
                          {spec.reference_standard.name}
                        </span>
                      )}
                    </div>
                  )}
                  {spec.educational_note && (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {pickText(spec.educational_note, lang)}
                    </p>
                  )}
                  {evaluation?.ruleMessage && evaluation.status !== 'ok' && (
                    <p className="mt-1 text-[11px] text-amber-800 dark:text-amber-300">
                      {pickText(evaluation.ruleMessage, lang)}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
