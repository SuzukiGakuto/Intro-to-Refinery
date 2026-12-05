import { useEffect, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { getNodeById, i18nByLang, pickText } from '../../data';
import { MODEL_CLASSIFICATIONS } from '../../domain/engineering/classification';
import {
  type CutBoundaryField,
  type CutBoundarySet,
  type InteractiveDistillationResult,
  validateCutBoundaries,
} from '../../domain/engineering/distillationExplorer';
import type { CrudeItem, KnobItem, Lang } from '../../types/data';

interface CutPointControlsPanelProps {
  lang: Lang;
  crude: CrudeItem;
  knob: KnobItem;
  boundaries: CutBoundarySet;
  distillation: InteractiveDistillationResult;
  onChangeBoundaries: (next: CutBoundarySet) => void;
  onResetCuts: () => void;
  onNavigate: (path: string) => void;
}

const FRACTION_BAR_COLORS: Record<string, string> = {
  'gas-lpg': 'bg-slate-500 text-white',
  naphtha: 'bg-sky-600 text-white',
  'kero-jet': 'bg-teal-600 text-white',
  diesel: 'bg-amber-600 text-white',
  residue: 'bg-stone-700 text-white',
};

export function CutPointControlsPanel({
  lang,
  crude,
  knob,
  boundaries,
  distillation,
  onChangeBoundaries,
  onResetCuts,
  onNavigate,
}: CutPointControlsPanelProps) {
  const ja = lang === 'ja';
  const ce = i18nByLang[lang].ui.crude_explorer;

  const [drafts, setDrafts] = useState({
    naphthaEndC: String(boundaries.naphthaEndC),
    keroEndC: String(boundaries.keroEndC),
    dieselEndC: String(boundaries.dieselEndC),
  });
  const [validationError, setValidationError] = useState<{
    field: CutBoundaryField;
    message: string;
  } | null>(null);

  useEffect(() => {
    setDrafts({
      naphthaEndC: String(boundaries.naphthaEndC),
      keroEndC: String(boundaries.keroEndC),
      dieselEndC: String(boundaries.dieselEndC),
    });
    setValidationError(null);
  }, [boundaries.naphthaEndC, boundaries.keroEndC, boundaries.dieselEndC]);

  const maxDieselC =
    crude.cuts.length >= 2 ? crude.cuts[crude.cuts.length - 1].end_c : knob.atm_end_c;

  const applyCandidate = (field: 'naphthaEndC' | 'keroEndC' | 'dieselEndC', rawValue: string) => {
    const nextDrafts = { ...drafts, [field]: rawValue };
    setDrafts(nextDrafts);
    const parsed = rawValue.trim() === '' ? Number.NaN : Number(rawValue);
    const candidate: CutBoundarySet = {
      gasEndC: boundaries.gasEndC,
      naphthaEndC: field === 'naphthaEndC' ? parsed : Number(nextDrafts.naphthaEndC),
      keroEndC: field === 'keroEndC' ? parsed : Number(nextDrafts.keroEndC),
      dieselEndC: field === 'dieselEndC' ? parsed : Number(nextDrafts.dieselEndC),
    };
    const check = validateCutBoundaries(candidate, crude.cuts, knob);
    if (!check.valid) {
      const firstErr = check.errors[0];
      setValidationError({ field: firstErr.field, message: pickText(firstErr.message, lang) });
      return;
    }
    setValidationError(null);
    onChangeBoundaries(candidate);
  };

  const controlRows: Array<{
    field: 'naphthaEndC' | 'keroEndC' | 'dieselEndC';
    id: string;
    label: string;
    min: number;
    max: number;
    step: number;
    accent: string;
  }> = [
    {
      field: 'naphthaEndC',
      id: 'cut-naphtha-end',
      label: ce.cut_naphtha_label,
      min: 100,
      max: 220,
      step: 5,
      accent: 'accent-sky-700',
    },
    {
      field: 'keroEndC',
      id: 'cut-kero-end',
      label: ce.cut_kero_label,
      min: knob.range.min,
      max: knob.range.max,
      step: knob.range.step,
      accent: 'accent-teal-700',
    },
    {
      field: 'dieselEndC',
      id: 'cut-diesel-end',
      label: ce.cut_diesel_label,
      min: 290,
      max: maxDieselC,
      step: 5,
      accent: 'accent-amber-700',
    },
  ];

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ce.controls_heading}
          </h3>
          <button
            type="button"
            onClick={() => {
              setValidationError(null);
              onResetCuts();
            }}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ce.reset_cuts_btn}</span>
          </button>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          {controlRows.map((ctrl) => {
            const valStr = drafts[ctrl.field];
            const numVal = Number(valStr);
            const sliderVal = Number.isFinite(numVal)
              ? Math.max(ctrl.min, Math.min(ctrl.max, numVal))
              : boundaries[ctrl.field];
            const invalid =
              validationError?.field === ctrl.field || validationError?.field === 'general';

            return (
              <div
                key={ctrl.field}
                className={`flex flex-col justify-between gap-2 rounded-lg border p-3 ${
                  invalid
                    ? 'border-rose-400 bg-rose-50/40 dark:border-rose-700 dark:bg-rose-950/30'
                    : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={ctrl.id}
                    className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {ctrl.label}
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      id={`${ctrl.id}-input`}
                      type="number"
                      aria-label={`${ctrl.label} (°C)`}
                      aria-invalid={invalid || undefined}
                      min={ctrl.min}
                      max={ctrl.max}
                      step={1}
                      value={valStr}
                      onChange={(e) => applyCandidate(ctrl.field, e.target.value)}
                      className={`w-16 rounded border px-1.5 py-0.5 text-right font-mono text-xs font-bold tabular-nums ${
                        invalid
                          ? 'border-rose-500 bg-white text-rose-800 dark:bg-slate-900 dark:text-rose-200'
                          : 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                    />
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">°C</span>
                  </div>
                </div>

                <input
                  id={ctrl.id}
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={sliderVal}
                  onChange={(e) => applyCandidate(ctrl.field, e.target.value)}
                  className={`h-2 w-full cursor-pointer ${ctrl.accent}`}
                />

                <div className="flex justify-between font-mono text-[10.5px] text-slate-500 tabular-nums dark:text-slate-400">
                  <span>{ctrl.min}°C</span>
                  <span>{ctrl.max}°C</span>
                </div>
              </div>
            );
          })}
        </div>

        {validationError && (
          <div
            role="alert"
            data-testid="cut-validation-error"
            className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError.message}</span>
          </div>
        )}
      </section>

      {distillation.ok ? (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {ce.bar_heading}
              </h3>
              <span className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                {distillation.distillationMethod} · {distillation.basis} · Σ = {distillation.totalWt.toFixed(1)}%
              </span>
            </div>

            <div
              data-testid="fraction-distribution-bar"
              className="flex h-8 w-full overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700"
            >
              {distillation.fractions.map((f) => (
                <div
                  key={f.id}
                  style={{ width: `${Math.max(0, f.yieldWt)}%` }}
                  title={`${pickText(f.label, lang)}: ${f.yieldWt.toFixed(1)} ${f.unit}`}
                  className={`flex items-center justify-center overflow-hidden border-r border-white/30 px-1 font-mono text-[11px] font-bold tabular-nums last:border-r-0 ${
                    FRACTION_BAR_COLORS[f.id] ?? 'bg-slate-600 text-white'
                  }`}
                >
                  {f.yieldWt >= 8 ? `${f.yieldWt.toFixed(1)}%` : ''}
                </div>
              ))}
            </div>
          </div>

          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            {pickText(distillation.tradeoffSummary, lang)}
          </p>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3">{ce.table_fraction_col}</th>
                  <th className="py-2 pr-3">{ce.table_range_col}</th>
                  <th className="py-2 pr-3 text-right">{ce.table_yield_col}</th>
                  <th className="py-2 pr-3 text-right">{ce.table_delta_col}</th>
                  <th className="py-2 pr-3">{ce.table_basis_col}</th>
                  <th className="py-2 pr-3">{ce.table_classification_col}</th>
                  <th className="py-2">{ce.table_downstream_col}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {distillation.fractions.map((f) => {
                  const unitNode = getNodeById(f.downstreamUnitId);
                  const rangeLabel =
                    f.lowerTempC === null
                      ? `< ${f.upperTempC}°C`
                      : f.upperTempC === null
                        ? `> ${f.lowerTempC}°C`
                        : `${f.lowerTempC}–${f.upperTempC}°C`;
                  const delta = f.deltaFromDefaultWt;
                  const deltaSign = delta > 0 ? `+${delta.toFixed(1)} ↑` : delta < 0 ? `${delta.toFixed(1)} ↓` : '0.0';
                  const deltaTone =
                    delta > 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : delta < 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400';

                  return (
                    <tr key={f.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-slate-100">
                        {pickText(f.label, lang)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-700 tabular-nums dark:text-slate-300">
                        {rangeLabel}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                        {f.yieldWt.toFixed(1)} {f.unit}
                      </td>
                      <td className={`py-2.5 pr-3 text-right font-mono font-semibold tabular-nums ${deltaTone}`}>
                        {deltaSign}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {distillation.distillationMethod} · {f.unit}
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-slate-600 dark:text-slate-400">
                        {pickText(MODEL_CLASSIFICATIONS[f.calculationClassification].label, lang)}
                      </td>
                      <td className="py-2.5">
                        {unitNode ? (
                          <button
                            type="button"
                            onClick={() => onNavigate(`/unit/${encodeURIComponent(unitNode.id)}/`)}
                            className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                          >
                            {pickText(unitNode.name, lang)} →
                          </button>
                        ) : (
                          f.downstreamUnitId
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
        >
          {pickText(distillation.error, lang)}
        </div>
      )}
    </div>
  );
}
