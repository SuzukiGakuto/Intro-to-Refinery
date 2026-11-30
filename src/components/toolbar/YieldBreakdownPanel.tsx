import { AlertTriangle } from 'lucide-react';
import { i18nByLang, pickText, rules } from '../../data';
import type { CrudeItem, KnobItem, Lang } from '../../types/data';
import { evaluateSpecFlags, type FractionYieldResult } from '../../utils/model';
import { SourceButton, SpecStatusBadge, TierBadge, UnverifiedSourceBadge } from '../MetaBadges';

interface YieldBreakdownPanelProps {
  lang: Lang;
  knob: KnobItem;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  yields: FractionYieldResult;
}

export function YieldBreakdownPanel({
  lang,
  knob,
  selectedCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  yields,
}: YieldBreakdownPanelProps) {
  const t = i18nByLang[lang];
  const tb = t.ui.toolbar;
  const specFlags = evaluateSpecFlags(keroEndPoint, selectedCrude, rules);

  return (
    <div className="space-y-2 lg:col-span-7">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="kero-cut-slider"
          className="text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {pickText(knob.label, lang)}
        </label>
        <span className="flex items-center gap-1.5">
          <span className="font-mono text-sm font-bold text-sky-700 tabular-nums dark:text-sky-400">
            {keroEndPoint} °{knob.range.unit}
          </span>
          <SourceButton sourceId={knob.source} checked={knob.checked} lang={lang} />
        </span>
      </div>

      <input
        id="kero-cut-slider"
        type="range"
        min={knob.range.min}
        max={knob.range.max}
        step={knob.range.step}
        value={keroEndPoint}
        onChange={(e) => onChangeKeroEndPoint(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-sky-700"
      />

      <div className="flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
        <span>{knob.range.min}°C</span>
        <span>{knob.range.default}°C</span>
        <span>{knob.range.max}°C</span>
      </div>

      {knob.cut_note && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          {pickText(knob.cut_note, lang)}
          {knob.rationale_type === 'ui_display_range' ? (
            <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
              {typeof knob.range_rationale === 'object' && knob.range_rationale !== null
                ? pickText(knob.range_rationale, lang)
                : tb.ui_display_range_fallback}
            </span>
          ) : (
            knob.range_rationale === 'TODO' && (
              <span className="ml-1.5 font-mono text-[10.5px] text-rose-700 dark:text-rose-400">
                {tb.range_rationale_todo}
              </span>
            )
          )}
        </p>
      )}

      {yields.isAtRangeEdge && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.states.limit_warning}</span>
        </div>
      )}

      {/* Fraction yields strip (wt%) */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
          <span>{tb.estimated_yields_heading}</span>
          <span className="flex flex-wrap items-center gap-1.5">
            <TierBadge tier={selectedCrude.tier} lang={lang} />
            {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
          {[
            { label: tb.fraction_naphtha, val: yields.naphthaWt },
            { label: tb.fraction_kero_jet, val: yields.keroJetWt },
            { label: tb.fraction_diesel, val: yields.dieselWt },
            { label: tb.fraction_residue, val: yields.residueWt },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
              <div className="font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {item.val}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Jet/Kero Educational Rule Trend Flags (B3) */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs">
        <TierBadge tier={2} lang={lang} />
        <span
          title={t.educational_rule_tooltip}
          className="border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          {t.educational_rule_badge}
        </span>
        <span className="text-slate-600 dark:text-slate-400">
          {tb.freeze_label}{' '}
          <SpecStatusBadge status={specFlags['jet-freeze'].status} lang={lang} isHeuristicRule />
        </span>
        <span className="text-slate-600 dark:text-slate-400">
          {tb.flash_label}{' '}
          <SpecStatusBadge status={specFlags['jet-flash'].status} lang={lang} isHeuristicRule />
        </span>
        <span className="text-slate-600 dark:text-slate-400">
          {tb.sulfur_label}{' '}
          <SpecStatusBadge status={specFlags['jet-sulfur'].status} lang={lang} isHeuristicRule />
        </span>
      </div>
    </div>
  );
}
