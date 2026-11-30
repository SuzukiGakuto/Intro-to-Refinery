import { useState } from 'react';
import { Languages, Wrench } from 'lucide-react';
import { crudes, i18nByLang, knobs, pickText, rules } from '../data';
import type { CrudeItem, Lang } from '../types/data';
import { evaluateHydrotreatingLoad, type FractionYieldResult } from '../utils/model';
import { SourceButton, TierBadge, UnverifiedSourceBadge } from './MetaBadges';
import {
  ConstraintEconomicsDrawer,
  type ExtraToolbarPanel,
} from './toolbar/ConstraintEconomicsDrawer';
import { YieldBreakdownPanel } from './toolbar/YieldBreakdownPanel';

interface SimulationToolbarProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  engineerMode: boolean;
  onToggleEngineerMode: () => void;
  selectedCrude: CrudeItem;
  onSelectCrude: (crudeId: string) => void;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  yields: FractionYieldResult;
  activeConstraints: string[];
  onToggleConstraint: (id: string) => void;
  econSpread: number;
  onChangeEconSpread: (val: number) => void;
  activeScenarioId: string | null;
  onSelectScenario: (id: string | null) => void;
}

export function SimulationToolbar({
  lang,
  onChangeLang,
  engineerMode,
  onToggleEngineerMode,
  selectedCrude,
  onSelectCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  yields,
  activeConstraints,
  onToggleConstraint,
  econSpread,
  onChangeEconSpread,
  activeScenarioId,
  onSelectScenario,
}: SimulationToolbarProps) {
  const [extraPanel, setExtraPanel] = useState<ExtraToolbarPanel>('none');
  const t = i18nByLang[lang];
  const tb = t.ui.toolbar;
  const knob = knobs[0];
  const hdtLoad = evaluateHydrotreatingLoad(selectedCrude.sulfur_wt, rules);

  return (
    <section
      aria-label={tb.aria_label}
      className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Top workspace mode bar (F-15 Engineer mode & F-16 Language toggle) */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <TierBadge tier={selectedCrude.tier} lang={lang} />
          {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
          <span className="text-xs text-slate-600 dark:text-slate-400">
            {tb.basis_wt}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={engineerMode}
            onClick={onToggleEngineerMode}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              engineerMode
                ? 'border-amber-600 bg-amber-50 text-amber-950 dark:border-amber-500 dark:bg-amber-950/50 dark:text-amber-100'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tb.engineer_mode}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeLang(lang === 'ja' ? 'en' : 'ja')}
            aria-label={tb.switch_lang_aria}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tb.lang_toggle_label}</span>
          </button>
        </div>
      </div>

      {/* F-06 Crude Switcher + F-07 Cut Slider (Full-width compact deck) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tb.crude_feed_selection}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                API {selectedCrude.api} · S {selectedCrude.sulfur_wt} wt%
              </span>
              <SourceButton sourceId={selectedCrude.source} checked={selectedCrude.checked} lang={lang} />
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label={tb.select_crude_aria}
            className="grid grid-cols-2 gap-1.5"
          >
            {crudes.map((crude) => {
              const active = crude.id === selectedCrude.id;
              return (
                <button
                  key={crude.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectCrude(crude.id)}
                  className={`flex min-h-[40px] flex-col items-start justify-center rounded-lg border px-2.5 py-1 text-left transition-colors ${
                    active
                      ? 'border-sky-700 bg-sky-50 text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-bold">{crude.name}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {pickText(crude.category, lang)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>{tb.residue_label}</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {yields.residueWt}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-amber-600 transition-transform"
                  style={{ width: `${Math.min(100, yields.residueWt)}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>{tb.hdt_duty_label}</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {t.hdt_load[hdtLoad]}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {hdtLoad === 'high' ? tb.hdt_high_note : tb.hdt_normal_note}
              </div>
            </div>
          </div>
        </div>

        <YieldBreakdownPanel
          lang={lang}
          knob={knob}
          selectedCrude={selectedCrude}
          keroEndPoint={keroEndPoint}
          onChangeKeroEndPoint={onChangeKeroEndPoint}
          yields={yields}
        />
      </div>

      <ConstraintEconomicsDrawer
        lang={lang}
        extraPanel={extraPanel}
        onChangeExtraPanel={setExtraPanel}
        activeConstraints={activeConstraints}
        onToggleConstraint={onToggleConstraint}
        econSpread={econSpread}
        onChangeEconSpread={onChangeEconSpread}
        activeScenarioId={activeScenarioId}
        onSelectScenario={onSelectScenario}
      />
    </section>
  );
}
