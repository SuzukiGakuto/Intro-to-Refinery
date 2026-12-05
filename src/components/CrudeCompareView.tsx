import type { ReactNode } from 'react';
import { useState } from 'react';
import { crudes, getReferenceById, i18nByLang, knobs, pickText, rules } from '../data';
import { buildCrudeProvenanceDisplay } from '../domain/engineering/classification';
import { assessCrudeAssayReadiness as getAssayReadiness } from '../domain/engineering/crude';
import type { CrudeItem, Lang } from '../types/data';
import { calculateFractionYields, evaluateHydrotreatingLoad } from '../utils/model';
import { DataProvenanceBlock } from './DataProvenanceBlock';
import { SourceButton, TierBadge, UnverifiedSourceBadge } from './MetaBadges';
import { YieldSankeyDiagram } from './YieldSankeyDiagram';

interface CrudeCompareViewProps {
  lang: Lang;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  onSelectCrude: (id: string) => void;
  onNavigate: (path: string) => void;
  simulationToolbar?: ReactNode;
}

export function CrudeCompareView({
  lang,
  selectedCrude,
  keroEndPoint,
  onSelectCrude,
  onNavigate,
  simulationToolbar,
}: CrudeCompareViewProps) {
  const [compareCrudeId, setCompareCrudeId] = useState<string>(() =>
    selectedCrude.id === 'arab-heavy' ? 'wti-light' : 'arab-heavy'
  );
  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const knob = knobs[0];

  const compareCrude = crudes.find((c) => c.id === compareCrudeId) ?? crudes[crudes.length - 1];
  const yieldsA = calculateFractionYields(selectedCrude, keroEndPoint, knob);
  const yieldsB = calculateFractionYields(compareCrude, keroEndPoint, knob);

  const rows = [
    { label: ja ? 'ガス・LPG' : 'Gas / LPG', a: yieldsA.gasLpgWt, b: yieldsB.gasLpgWt },
    { label: ja ? 'ナフサ' : 'Naphtha', a: yieldsA.naphthaWt, b: yieldsB.naphthaWt },
    { label: ja ? '灯油・ジェット' : 'Kero / Jet', a: yieldsA.keroJetWt, b: yieldsB.keroJetWt },
    { label: ja ? '軽油' : 'Diesel', a: yieldsA.dieselWt, b: yieldsB.dieselWt },
    { label: ja ? '常圧残油（>370℃・VDUへ）' : 'Atm. Residue (>370°C)', a: yieldsA.residueWt, b: yieldsB.residueWt },
  ];

  const primaryProv = buildCrudeProvenanceDisplay(
    selectedCrude,
    getReferenceById(selectedCrude.source)
  );
  const readiness = getAssayReadiness(selectedCrude);
  const provUi = t.ui.provenance;
  const formatNum = (val: number | null | undefined, suffix: string) =>
    val === null || val === undefined ? provUi.unknown_value : `${val} ${suffix}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          {t.nav.crude}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {ja
            ? `4油種の性状や灯油終点カット（現在 ${keroEndPoint}℃）を切り替えて、留分別歩留まり（質量％）やサンキー図を比較できます。`
            : `Switch among 4 benchmark crudes and adjust the ${keroEndPoint}°C cut point to compare distillation fraction yields (wt%) and the yield Sankey diagram.`}
        </p>
      </div>

      {/* Tier 2 Crude & Operating Simulation Controls */}
      {simulationToolbar}

      {/* C1 Interactive Yield Sankey Diagram */}
      <YieldSankeyDiagram
        lang={lang}
        selectedCrude={selectedCrude}
        keroEndPoint={keroEndPoint}
        yields={yieldsA}
        onNavigate={onNavigate}
      />

      {/* Phase 3A Primary Crude Assay Provenance & Readiness */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <DataProvenanceBlock
          lang={lang}
          title={`${selectedCrude.name} — ${provUi.heading}`}
          tier={primaryProv.tier}
          evidenceClassification={primaryProv.evidenceClassification}
          modelClassification={primaryProv.modelClassification}
          sourceId={primaryProv.sourceId}
          checkedDate={primaryProv.checkedDate}
          sourceVerified={primaryProv.sourceVerified}
          grade={selectedCrude.origin ? pickText(selectedCrude.origin, lang) : undefined}
          measurementMethod={primaryProv.measurementMethod}
          measurementBasis={primaryProv.measurementBasis}
          referenceCondition={primaryProv.referenceCondition}
          assumptions={primaryProv.assumptions}
          compact
        />
        <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">API (60°F/60°F)</div>
            <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {selectedCrude.api ?? provUi.unknown_value}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {ja ? '硫黄分 (mass%)' : 'Sulfur (mass%)'}
            </div>
            <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {formatNum(selectedCrude.sulfur_wt, 'mass%')}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {ja ? '密度 (15°C kg/m³)' : 'Density (15°C kg/m³)'}
            </div>
            <div className="font-mono text-slate-700 dark:text-slate-300">
              {formatNum(selectedCrude.density_kg_m3?.value, 'kg/m³')}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {ja ? '動粘度 (mm²/s)' : 'Viscosity (mm²/s)'}
            </div>
            <div className="font-mono text-slate-700 dark:text-slate-300">
              {formatNum(selectedCrude.viscosity?.value, 'mm²/s')}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {ja ? '全酸価 (TAN)' : 'TAN (mg KOH/g)'}
            </div>
            <div className="font-mono text-slate-700 dark:text-slate-300">
              {formatNum(selectedCrude.tan_mg_koh_g?.value, 'mg KOH/g')}
            </div>
          </div>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-400">
          <strong>{provUi.assay_readiness_heading}:</strong> {provUi.distillation_curve_note}{' '}
          {readiness.unknownProperties.length > 0 && provUi.properties_missing_note}
        </p>
      </section>

      {/* 4 Crude Cards (Section 6.5) */}
      <div className="grid gap-3 sm:grid-cols-2">
        {crudes.map((crude) => {
          const active = crude.id === selectedCrude.id;
          const duty = evaluateHydrotreatingLoad(crude.sulfur_wt, rules);
          const y = calculateFractionYields(crude, keroEndPoint, knob);
          return (
            <div
              key={crude.id}
              className={`rounded-xl border p-4 transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-50/60 dark:border-sky-500 dark:bg-sky-950/40'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {crude.name}
                    </h2>
                    <TierBadge tier={crude.tier} lang={lang} />
                    {!crude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {pickText(crude.category, lang)}
                  </p>
                </div>
                <SourceButton sourceId={crude.source} checked={crude.checked} lang={lang} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                <span>API {crude.api ?? '—'}</span>
                <span>·</span>
                <span>S {crude.sulfur_wt ?? '—'} mass%</span>
                <span>·</span>
                <span>{t.hdt_load[duty]}</span>
                <span>·</span>
                <span>
                  {ja ? '残油（>370℃）' : 'Residue (>370°C)'} {y.residueWt}%
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {pickText(crude.notes, lang)}
              </p>
              {crude.provenance && (
                <p className="mt-1 font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                  {ja ? 'カット定義:' : 'Cut def:'} {crude.provenance.cut_definition} ({crude.provenance.basis})
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectCrude(crude.id)}
                  className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold ${
                    active
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {active
                    ? ja
                      ? '主油種として選択中'
                      : 'Selected Primary'
                    : ja
                      ? 'この油種を適用'
                      : 'Select Primary'}
                </button>
                <button
                  type="button"
                  onClick={() => setCompareCrudeId(crude.id)}
                  className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {ja ? '比較対象Bに設定' : 'Set as Compare B'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2-Crude Side-by-Side Comparison Bar Chart (Section 6.5) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {ja ? '2油種の留分別歩留まり比較（質量％）' : 'Two-Crude Fraction Yield Comparison (wt%)'}
            </h2>
            {(!selectedCrude.provenance?.source_verified || !compareCrude.provenance?.source_verified) && (
              <UnverifiedSourceBadge lang={lang} />
            )}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="compare-crude-select" className="text-slate-600 dark:text-slate-400">
              {ja ? '比較対象B:' : 'Compare B:'}
            </label>
            <select
              id="compare-crude-select"
              value={compareCrude.id}
              onChange={(e) => setCompareCrudeId(e.target.value)}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {crudes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({pickText(c.category, lang)})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">{row.label}</span>
                <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                  {selectedCrude.name}: <strong className="text-sky-700 dark:text-sky-400">{row.a}%</strong>
                  {' / '}
                  {compareCrude.name}: <strong className="text-amber-700 dark:text-amber-400">{row.b}%</strong>
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2.5 w-full overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                  <div className="h-full bg-sky-600" style={{ width: `${Math.min(100, row.a)}%` }} />
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                  <div className="h-full bg-amber-600" style={{ width: `${Math.min(100, row.b)}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
