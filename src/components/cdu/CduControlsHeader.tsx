import { formatText, i18nByLang, pickText, rules } from '../../data';
import type { CrudeItem, KnobItem, Lang } from '../../types/data';
import { evaluateSpecFlags, type FractionYieldResult } from '../../utils/model';
import { SourceButton, SpecStatusBadge, TierBadge, UnverifiedSourceBadge } from '../MetaBadges';

interface CduControlsHeaderProps {
  lang: Lang;
  knob: KnobItem;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  yields: FractionYieldResult;
}

export function CduControlsHeader({
  lang,
  knob,
  selectedCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  yields,
}: CduControlsHeaderProps) {
  const t = i18nByLang[lang];
  const c = t.ui.cdu;
  const specFlags = evaluateSpecFlags(keroEndPoint, selectedCrude, rules);
  const residueCutC = selectedCrude.provenance?.residue_cut_c ?? knob.atm_end_c;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="cdu-inside-kero-slider"
            className="text-xs font-bold text-slate-900 dark:text-slate-100"
          >
            {pickText(knob.label, lang)}
          </label>
          <TierBadge tier={selectedCrude.tier} lang={lang} />
          {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
          <span
            title={t.educational_rule_tooltip}
            className="border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {t.educational_rule_badge}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
            {selectedCrude.name} ({formatText(c.residue_wt_tpl, { temp: residueCutC })})
          </span>
          <span className="font-mono text-sm font-bold text-teal-700 tabular-nums dark:text-teal-400">
            {keroEndPoint} °{knob.range.unit}
          </span>
          <SourceButton sourceId={knob.source} checked={knob.checked} lang={lang} />
        </div>
      </div>

      <div className="mt-2.5 grid gap-3 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <input
            id="cdu-inside-kero-slider"
            type="range"
            min={knob.range.min}
            max={knob.range.max}
            step={knob.range.step}
            value={keroEndPoint}
            onChange={(e) => onChangeKeroEndPoint(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-teal-700"
          />
          <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            <span>{knob.range.min}°C ({c.min_cut_note})</span>
            <span>{knob.range.default}°C</span>
            <span>{knob.range.max}°C ({c.max_cut_note})</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs lg:col-span-5 lg:justify-end">
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {c.kero_jet_colon} <strong>{yields.keroJetWt} wt%</strong>
          </span>
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {c.diesel_colon} <strong>{yields.dieselWt} wt%</strong>
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            {c.freeze_colon}{' '}
            <SpecStatusBadge status={specFlags['jet-freeze'].status} lang={lang} isHeuristicRule />
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            {c.flash_colon}{' '}
            <SpecStatusBadge status={specFlags['jet-flash'].status} lang={lang} isHeuristicRule />
          </span>
        </div>
      </div>

      {knob.cut_note && (
        <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          {pickText(knob.cut_note, lang)}
        </p>
      )}
    </div>
  );
}
