import { ArrowLeftRight, ChevronDown, ChevronUp } from 'lucide-react';
import { constraints, economics, i18nByLang, pickText, scenarios } from '../../data';
import type { Lang } from '../../types/data';
import { evaluateEconomicsDirection } from '../../utils/model';
import { SourceButton, TierBadge } from '../MetaBadges';

export type ExtraToolbarPanel = 'none' | 'constraints' | 'economics' | 'scenarios';

interface ConstraintEconomicsDrawerProps {
  lang: Lang;
  extraPanel: ExtraToolbarPanel;
  onChangeExtraPanel: (panel: ExtraToolbarPanel) => void;
  activeConstraints: string[];
  onToggleConstraint: (id: string) => void;
  econSpread: number;
  onChangeEconSpread: (val: number) => void;
  activeScenarioId: string | null;
  onSelectScenario: (id: string | null) => void;
}

export function ConstraintEconomicsDrawer({
  lang,
  extraPanel,
  onChangeExtraPanel,
  activeConstraints,
  onToggleConstraint,
  econSpread,
  onChangeEconSpread,
  activeScenarioId,
  onSelectScenario,
}: ConstraintEconomicsDrawerProps) {
  const tb = i18nByLang[lang].ui.toolbar;
  const econDir = evaluateEconomicsDirection(econSpread, economics);

  const tabs: ReadonlyArray<{ id: Exclude<ExtraToolbarPanel, 'none'>; label: string }> = [
    { id: 'constraints', label: tb.tab_constraints },
    { id: 'economics', label: tb.tab_economics },
    { id: 'scenarios', label: tb.tab_scenarios },
  ];

  const econDirLabel =
    econDir === 'jet'
      ? tb.econ_dir_jet
      : econDir === 'diesel'
        ? tb.econ_dir_diesel
        : tb.econ_dir_neutral;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
        {tabs.map((tab) => {
          const open = extraPanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-expanded={open}
              onClick={() => onChangeExtraPanel(open ? 'none' : tab.id)}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                open
                  ? 'border-sky-700 bg-sky-50 text-sky-950 dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-100'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <span>{tab.label}</span>
              {open ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {extraPanel === 'constraints' && (
        <div className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap gap-2">
            {constraints.map((c) => {
              const active = activeConstraints.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleConstraint(c.id)}
                  className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-rose-600 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-100'
                      : 'border-slate-300 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {pickText(c.label, lang)}
                </button>
              );
            })}
          </div>
          {activeConstraints.length > 0 ? (
            <div className="space-y-2">
              {constraints
                .filter((c) => activeConstraints.includes(c.id))
                .map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-rose-200 bg-white p-2.5 text-xs dark:border-rose-900 dark:bg-slate-900"
                  >
                    <div className="font-semibold text-rose-800 dark:text-rose-300">
                      {pickText(c.message, lang)}
                    </div>
                    <div className="mt-1 text-slate-600 dark:text-slate-400">
                      {c.chain_steps[lang].join(' → ')}
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tb.constraints_empty_hint}
            </p>
          )}
        </div>
      )}

      {extraPanel === 'economics' && (
        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="econ-spread-slider" className="font-semibold text-slate-900 dark:text-slate-100">
              {pickText(economics.title, lang)}
            </label>
            <span className="flex items-center gap-1.5">
              <TierBadge tier={economics.tier} lang={lang} />
              <SourceButton sourceId={economics.source} checked={economics.checked} lang={lang} />
            </span>
          </div>

          <input
            id="econ-spread-slider"
            type="range"
            min={economics.slider.min}
            max={economics.slider.max}
            step={economics.slider.step}
            value={econSpread}
            onChange={(e) => onChangeEconSpread(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-sky-700"
          />

          <div className="flex items-center justify-between font-medium text-slate-800 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <ArrowLeftRight className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              {econDirLabel}
            </span>
            <span className="font-mono tabular-nums">
              {econSpread > 0 ? `+${econSpread}` : econSpread} {pickText(economics.slider.unit, lang)}
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {pickText(economics.disclaimer, lang)}
          </p>
        </div>
      )}

      {extraPanel === 'scenarios' && (
        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={activeScenarioId === null}
              onClick={() => onSelectScenario(null)}
              className={`min-h-[36px] rounded-lg border px-2.5 font-medium ${
                activeScenarioId === null
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-600 dark:bg-sky-700'
                  : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tb.normal_state}
            </button>
            {scenarios.map((s) => {
              const active = activeScenarioId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectScenario(active ? null : s.id)}
                  className={`min-h-[36px] rounded-lg border px-2.5 font-medium ${
                    active
                      ? 'border-sky-700 bg-sky-50 text-sky-950 font-semibold dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {pickText(s.title, lang)}
                </button>
              );
            })}
          </div>
          {activeScenarioId && (
            <p className="text-slate-700 dark:text-slate-300">
              {pickText(scenarios.find((s) => s.id === activeScenarioId)?.summary, lang)}
            </p>
          )}
        </div>
      )}
    </>
  );
}
