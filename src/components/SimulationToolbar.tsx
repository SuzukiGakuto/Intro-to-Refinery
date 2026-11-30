import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Languages,
  Wrench,
} from 'lucide-react';
import {
  constraints,
  crudes,
  economics,
  i18nByLang,
  knobs,
  pickText,
  rules,
  scenarios,
} from '../data';
import type { CrudeItem, Lang } from '../types/data';
import {
  evaluateEconomicsDirection,
  evaluateHydrotreatingLoad,
  evaluateSpecFlags,
  type FractionYieldResult,
} from '../utils/model';
import { SourceButton, SpecStatusBadge, TierBadge, UnverifiedSourceBadge } from './MetaBadges';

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
  const [extraPanel, setExtraPanel] = useState<'none' | 'constraints' | 'economics' | 'scenarios'>('none');
  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const knob = knobs[0];
  const hdtLoad = evaluateHydrotreatingLoad(selectedCrude.sulfur_wt, rules);
  const specFlags = evaluateSpecFlags(keroEndPoint, selectedCrude, rules);
  const econDir = evaluateEconomicsDirection(econSpread, economics);

  return (
    <section
      aria-label={ja ? '原油・運転条件コントロール' : 'Crude & Operating Controls'}
      className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Top workspace mode bar (F-15 Engineer mode & F-16 Language toggle) */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <TierBadge tier={selectedCrude.tier} lang={lang} />
          {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
          <span className="text-xs text-slate-600 dark:text-slate-400">
            {ja ? '表示単位: 質量％（wt%）' : 'Basis: Weight % (wt%)'}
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
            <span>{ja ? 'エンジニアモード' : 'Engineer Mode'}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeLang(ja ? 'en' : 'ja')}
            aria-label={ja ? '英語表示に切り替え' : 'Switch to Japanese'}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ja ? '日本語 / EN' : 'EN / 日本語'}</span>
          </button>
        </div>
      </div>

      {/* F-06 Crude Switcher + F-07 Cut Slider (Full-width compact deck) */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Crude selector (5 cols on lg) */}
        <div className="space-y-2 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {ja ? '原油（フィード）切替' : 'Crude Feed Selection'}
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
            aria-label={ja ? '原油タイプ選択' : 'Select crude type'}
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

          {/* Relative Residual Load + Hydrotreating Duty */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>{ja ? '残油（>370℃）' : 'Residue (>370°C)'}</span>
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
                <span>{ja ? '脱硫負荷' : 'HDT Duty'}</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {t.hdt_load[hdtLoad]}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {hdtLoad === 'high'
                  ? ja
                    ? '水素・触媒負荷増'
                    : 'Higher H2 & catalyst load'
                  : ja
                    ? '硫黄分に応じた目安'
                    : 'From crude sulfur wt%'}
              </div>
            </div>
          </div>
        </div>

        {/* Cut point slider + Live yield breakdown (7 cols on lg) */}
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
                  {ja
                    ? typeof knob.range_rationale === 'string'
                      ? knob.range_rationale
                      : pickText(knob.range_rationale, lang)
                    : 'Slider display range chosen for educational illustration; not a specification or operating limit.'}
                </span>
              ) : (
                knob.range_rationale === 'TODO' && (
                  <span className="ml-1.5 font-mono text-[10.5px] text-rose-700 dark:text-rose-400">
                    [{ja ? 'スライダー範囲根拠: TODO' : 'Range rationale: TODO'}]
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
              <span>{ja ? '留分別歩留まり目安（wt%）' : 'Estimated Fraction Yields (wt%)'}</span>
              <span className="flex flex-wrap items-center gap-1.5">
                <TierBadge tier={selectedCrude.tier} lang={lang} />
                {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
              {[
                { label: ja ? 'ナフサ' : 'Naphtha', val: yields.naphthaWt },
                { label: ja ? '灯油・Jet' : 'Kero / Jet', val: yields.keroJetWt },
                { label: ja ? '軽油' : 'Diesel', val: yields.dieselWt },
                { label: ja ? '残油（>370℃）' : 'Residue (>370°C)', val: yields.residueWt },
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
              {ja ? '氷点(-47℃):' : 'Freeze:'}{' '}
              <SpecStatusBadge status={specFlags['jet-freeze'].status} lang={lang} isHeuristicRule />
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              {ja ? '引火点(38℃):' : 'Flash:'}{' '}
              <SpecStatusBadge status={specFlags['jet-flash'].status} lang={lang} isHeuristicRule />
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              {ja ? '硫黄分:' : 'Sulfur:'}{' '}
              <SpecStatusBadge status={specFlags['jet-sulfur'].status} lang={lang} isHeuristicRule />
            </span>
          </div>
        </div>
      </div>

      {/* Expandable P1/P2 Control Tabs: Constraints (F-09), Economics (F-10), Scenarios (F-13) */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
        {(
          [
            { id: 'constraints', ja: '制約スイッチ (F-09)', en: 'Constraints (F-09)' },
            { id: 'economics', ja: '経済性タイル (F-10)', en: 'Economics (F-10)' },
            { id: 'scenarios', ja: 'ニュースシナリオ (F-13)', en: 'Scenarios (F-13)' },
          ] as const
        ).map((tab) => {
          const open = extraPanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-expanded={open}
              onClick={() => setExtraPanel(open ? 'none' : tab.id)}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                open
                  ? 'border-sky-700 bg-sky-50 text-sky-950 dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-100'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <span>{ja ? tab.ja : tab.en}</span>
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
                  <div key={c.id} className="rounded-lg border border-rose-200 bg-white p-2.5 text-xs dark:border-rose-900 dark:bg-slate-900">
                    <div className="font-semibold text-rose-800 dark:text-rose-300">
                      {pickText(c.message, lang)}
                    </div>
                    <div className="mt-1 text-slate-600 dark:text-slate-400">
                      {(ja ? c.chain_steps.ja : c.chain_steps.en).join(' → ')}
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ja
                ? '制約スイッチを押すと、該当装置（赤枠）と運転制約の連鎖が表示されます。'
                : 'Toggle a constraint above to highlight affected units and the operational turndown chain.'}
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
              {econDir === 'jet'
                ? ja
                  ? '方向性: ジェット／灯油留分へ寄せる（↑）'
                  : 'Direction: Bias toward Jet / Kerosene (↑)'
                : econDir === 'diesel'
                  ? ja
                    ? '方向性: 軽油留分へ寄せる（↓）'
                    : 'Direction: Bias toward Diesel (↓)'
                  : ja
                    ? '方向性: 中立（標準カット維持）'
                    : 'Direction: Balanced standard cut'}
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
              {ja ? '通常運転' : 'Normal State'}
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
    </section>
  );
}
