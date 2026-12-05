import { AlertTriangle, Scale } from 'lucide-react';
import { crudes, i18nByLang, pickText, rules } from '../../data';
import {
  assessCrudeCharacteristics,
  assessCrudeComparisonCompatibility,
} from '../../domain/engineering/crude';
import {
  type CutBoundarySet,
  evaluateInteractiveDistillation,
} from '../../domain/engineering/distillationExplorer';
import type { CrudeItem, KnobItem, Lang } from '../../types/data';
import { UnverifiedSourceBadge } from '../MetaBadges';
import { DistillationCurveChart } from './DistillationCurveChart';

interface CrudeComparisonPanelProps {
  lang: Lang;
  primaryCrude: CrudeItem;
  compareCrude: CrudeItem;
  knob: KnobItem;
  boundaries: CutBoundarySet;
  onSelectPrimary: (id: string) => void;
  onSelectCompare: (id: string) => void;
}

export function CrudeComparisonPanel({
  lang,
  primaryCrude,
  compareCrude,
  knob,
  boundaries,
  onSelectPrimary,
  onSelectCompare,
}: CrudeComparisonPanelProps) {
  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const ce = t.ui.crude_explorer;
  const unknownLabel = t.ui.provenance.unknown_value;

  const compat = assessCrudeComparisonCompatibility(primaryCrude, compareCrude, rules);
  const resA = evaluateInteractiveDistillation(primaryCrude, boundaries, knob);
  const resB = evaluateInteractiveDistillation(compareCrude, boundaries, knob);
  const sumA = assessCrudeCharacteristics(primaryCrude, rules);
  const sumB = assessCrudeCharacteristics(compareCrude, rules);

  const metricRows = [
    {
      label: ce.prop_api,
      valA: primaryCrude.api !== null ? `${primaryCrude.api.toFixed(1)} °API` : unknownLabel,
      valB: compareCrude.api !== null ? `${compareCrude.api.toFixed(1)} °API` : unknownLabel,
    },
    {
      label: ce.prop_sulfur,
      valA: primaryCrude.sulfur_wt !== null ? `${primaryCrude.sulfur_wt.toFixed(2)} mass%` : unknownLabel,
      valB: compareCrude.sulfur_wt !== null ? `${compareCrude.sulfur_wt.toFixed(2)} mass%` : unknownLabel,
    },
    {
      label: ce.prop_density,
      valA:
        primaryCrude.density_kg_m3?.value != null
          ? `${primaryCrude.density_kg_m3.value} ${primaryCrude.density_kg_m3.unit}`
          : unknownLabel,
      valB:
        compareCrude.density_kg_m3?.value != null
          ? `${compareCrude.density_kg_m3.value} ${compareCrude.density_kg_m3.unit}`
          : unknownLabel,
    },
    {
      label: ce.prop_viscosity,
      valA:
        primaryCrude.viscosity?.value != null
          ? `${primaryCrude.viscosity.value} ${primaryCrude.viscosity.unit}`
          : unknownLabel,
      valB:
        compareCrude.viscosity?.value != null
          ? `${compareCrude.viscosity.value} ${compareCrude.viscosity.unit}`
          : unknownLabel,
    },
    {
      label: ce.prop_tan,
      valA:
        primaryCrude.tan_mg_koh_g?.value != null
          ? `${primaryCrude.tan_mg_koh_g.value} ${primaryCrude.tan_mg_koh_g.unit}`
          : unknownLabel,
      valB:
        compareCrude.tan_mg_koh_g?.value != null
          ? `${compareCrude.tan_mg_koh_g.value} ${compareCrude.tan_mg_koh_g.unit}`
          : unknownLabel,
    },
    {
      label: ja ? '常圧残油（>370°C）' : 'Atm. Residue (>370°C)',
      valA: sumA.residueWtAt370 !== null ? `${sumA.residueWtAt370.toFixed(1)} wt%` : unknownLabel,
      valB: sumB.residueWtAt370 !== null ? `${sumB.residueWtAt370.toFixed(1)} wt%` : unknownLabel,
    },
  ];

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {ce.compare_heading}
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {ce.compare_lead}
            </p>
          </div>
          {(!primaryCrude.provenance?.source_verified || !compareCrude.provenance?.source_verified) && (
            <UnverifiedSourceBadge lang={lang} />
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-sky-800 dark:text-sky-300">
              {ce.compare_primary_label}
            </span>
            <select
              value={primaryCrude.id}
              onChange={(e) => onSelectPrimary(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {crudes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({pickText(c.category, lang)})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-semibold text-amber-800 dark:text-amber-300">
              {ce.compare_secondary_label}
            </span>
            <select
              value={compareCrude.id}
              onChange={(e) => onSelectCompare(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {crudes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({pickText(c.category, lang)})
                </option>
              ))}
            </select>
          </label>
        </div>

        {!compat.canCompareCurves && (
          <div
            role="status"
            data-testid="compare-incompatible-banner"
            className="flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <div className="font-bold">{ce.compare_blocked_heading}</div>
              {compat.reasons.map((r, idx) => (
                <p key={idx}>{pickText(r, lang)}</p>
              ))}
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3">{ja ? '比較項目' : 'Property'}</th>
                <th className="py-2 pr-3 text-sky-800 dark:text-sky-300">{primaryCrude.name}</th>
                <th className="py-2 text-amber-800 dark:text-amber-300">{compareCrude.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {metricRows.map((row) => (
                <tr key={row.label}>
                  <td className="py-2 pr-3 font-medium text-slate-700 dark:text-slate-300">
                    {row.label}
                  </td>
                  <td className="py-2 pr-3 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {row.valA}
                  </td>
                  <td className="py-2 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {row.valB}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {compat.canCompareCurves && resA.ok && resB.ok && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ce.compare_overlay_heading}
          </h3>
          <DistillationCurveChart
            lang={lang}
            crudeName={primaryCrude.name}
            basis={resA.basis}
            distillationMethod={resA.distillationMethod}
            curvePoints={resA.curvePoints}
            boundaries={resA.boundaries}
            boundaryMarkers={resA.boundaryMarkers.map((m) => ({
              id: m.id,
              label: pickText(m.label, lang),
              tempC: m.tempC,
              cumYield: m.cumYield,
            }))}
            compareCurve={{ name: compareCrude.name, points: resB.curvePoints }}
          />
        </div>
      )}

      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {ce.compare_implications_heading}
        </h3>
        <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {compat.implications.map((imp, idx) => (
            <li key={idx}>{pickText(imp, lang)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
