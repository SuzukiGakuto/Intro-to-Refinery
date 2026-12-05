import type { ReactNode } from 'react';
import { useState } from 'react';
import { AlertTriangle, GraduationCap } from 'lucide-react';
import { crudes, i18nByLang, knobs, pickText } from '../data';
import { assessCrudeAssayReadiness } from '../domain/engineering/crude';
import {
  type CutBoundarySet,
  evaluateInteractiveDistillation,
  getDefaultCutBoundaries,
} from '../domain/engineering/distillationExplorer';
import type { CrudeItem, Lang } from '../types/data';
import { calculateFractionYields } from '../utils/model';
import type { CrudeMode } from '../utils/router';
import { YieldSankeyDiagram } from './YieldSankeyDiagram';
import { AssumptionsLimitationsCard } from './crude/AssumptionsLimitationsCard';
import { CduLearningGuideDeck } from './crude/CduLearningGuideDeck';
import { CrudeAssayExplorer } from './crude/CrudeAssayExplorer';
import { CrudeComparisonPanel } from './crude/CrudeComparisonPanel';
import { CrudeOverviewSection } from './crude/CrudeOverviewSection';
import { CutPointControlsPanel } from './crude/CutPointControlsPanel';
import { DistillationCurveChart } from './crude/DistillationCurveChart';

export interface CrudeExplorerProps {
  compareCrudeId: string;
  crudeMode: CrudeMode;
  cutBoundaries: CutBoundarySet;
  learnOpen: boolean;
  hadInvalidCrudeQuery: boolean;
  handleSelectCompareCrude: (id: string) => void;
  handleChangeCrudeMode: (mode: CrudeMode) => void;
  handleChangeCutBoundaries: (next: CutBoundarySet) => void;
  handleToggleLearn: () => void;
  handleResetCuts: () => void;
}

interface CrudeCompareViewProps {
  lang: Lang;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  onSelectCrude: (id: string) => void;
  onChangeKeroEndPoint?: (val: number) => void;
  onNavigate: (path: string) => void;
  simulationToolbar?: ReactNode;
  crudeExplorer?: CrudeExplorerProps;
}

export function CrudeCompareView({
  lang,
  selectedCrude,
  keroEndPoint,
  onSelectCrude,
  onChangeKeroEndPoint,
  onNavigate,
  simulationToolbar,
  crudeExplorer,
}: CrudeCompareViewProps) {
  const knob = knobs[0];
  const defaults = getDefaultCutBoundaries(knob);

  const [localCompareId, setLocalCompareId] = useState<string>(() =>
    selectedCrude.id === 'arab-heavy' ? 'wti-light' : 'arab-heavy'
  );
  const [localMode, setLocalMode] = useState<CrudeMode>('overview');
  const [localNaphtha, setLocalNaphtha] = useState<number>(defaults.naphthaEndC);
  const [localDiesel, setLocalDiesel] = useState<number>(defaults.dieselEndC);
  const [localLearnOpen, setLocalLearnOpen] = useState<boolean>(false);

  const mode = crudeExplorer?.crudeMode ?? localMode;
  const setMode = crudeExplorer?.handleChangeCrudeMode ?? setLocalMode;
  const compareCrudeId = crudeExplorer?.compareCrudeId ?? localCompareId;
  const setCompareCrudeId = crudeExplorer?.handleSelectCompareCrude ?? setLocalCompareId;
  const learnOpen = crudeExplorer?.learnOpen ?? localLearnOpen;
  const toggleLearn = crudeExplorer?.handleToggleLearn ?? (() => setLocalLearnOpen((v) => !v));

  const boundaries: CutBoundarySet = crudeExplorer?.cutBoundaries ?? {
    gasEndC: defaults.gasEndC,
    naphthaEndC: localNaphtha,
    keroEndC: keroEndPoint,
    dieselEndC: localDiesel,
  };

  const handleChangeBoundaries =
    crudeExplorer?.handleChangeCutBoundaries ??
    ((next: CutBoundarySet) => {
      setLocalNaphtha(next.naphthaEndC);
      setLocalDiesel(next.dieselEndC);
      onChangeKeroEndPoint?.(next.keroEndC);
    });

  const handleResetCuts =
    crudeExplorer?.handleResetCuts ??
    (() => {
      setLocalNaphtha(defaults.naphthaEndC);
      setLocalDiesel(defaults.dieselEndC);
      onChangeKeroEndPoint?.(defaults.keroEndC);
    });

  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const ce = t.ui.crude_explorer;

  const compareCrude = crudes.find((c) => c.id === compareCrudeId) ?? crudes[crudes.length - 1];
  const yieldsA = calculateFractionYields(selectedCrude, keroEndPoint, knob);
  const distillation = evaluateInteractiveDistillation(selectedCrude, boundaries, knob);
  const readiness = assessCrudeAssayReadiness(selectedCrude);

  const tabs: Array<{ id: CrudeMode; label: string }> = [
    { id: 'overview', label: ce.tab_overview },
    { id: 'assay', label: ce.tab_assay },
    { id: 'distillation', label: ce.tab_distillation },
    { id: 'compare', label: ce.tab_compare },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.nav.crude}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {ja
              ? `4油種の性状や蒸留カット（現在 ${boundaries.naphthaEndC} / ${boundaries.keroEndC} / ${boundaries.dieselEndC}℃）を切り替えて、歩留まり・TBP蒸留曲線・サンキー図を比較できます。`
              : `Explore 4 benchmark crudes and adjust TBP cut boundaries (${boundaries.naphthaEndC} / ${boundaries.keroEndC} / ${boundaries.dieselEndC}°C) to examine yields, curve trade-offs, and Sankey flow.`}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={learnOpen}
          onClick={toggleLearn}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
            learnOpen
              ? 'border-sky-700 bg-sky-700 text-white'
              : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
          }`}
        >
          <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{learnOpen ? ce.learn_toggle_close : ce.learn_toggle_open}</span>
        </button>
      </div>

      {crudeExplorer?.hadInvalidCrudeQuery && (
        <div
          role="status"
          data-testid="invalid-crude-query-notice"
          className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{ce.invalid_query_notice}</span>
        </div>
      )}

      <div
        role="tablist"
        aria-label={ce.mode_tabs_aria}
        className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2 dark:border-slate-800"
      >
        {tabs.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab.id)}
              className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
        <span className="ml-auto hidden text-[11px] text-slate-500 sm:inline dark:text-slate-400">
          {ce.share_hint}
        </span>
      </div>

      {learnOpen && <CduLearningGuideDeck lang={lang} onNavigate={onNavigate} />}

      {mode === 'overview' && (
        <div className="space-y-5">
          {simulationToolbar}

          <YieldSankeyDiagram
            lang={lang}
            selectedCrude={selectedCrude}
            keroEndPoint={keroEndPoint}
            yields={yieldsA}
            onNavigate={onNavigate}
          />

          <CrudeOverviewSection
            lang={lang}
            selectedCrude={selectedCrude}
            compareCrude={compareCrude}
            keroEndPoint={keroEndPoint}
            knob={knob}
            yieldsA={yieldsA}
            onSelectCrude={onSelectCrude}
            onSelectCompare={setCompareCrudeId}
          />
        </div>
      )}

      {mode === 'assay' && (
        <CrudeAssayExplorer
          lang={lang}
          selectedCrude={selectedCrude}
          onSelectCrude={onSelectCrude}
        />
      )}

      {mode === 'distillation' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {ce.distillation_heading}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {ce.distillation_lead}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {crudes.map((c) => {
                const active = c.id === selectedCrude.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCrude(c.id)}
                    className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-semibold ${
                      active
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : 'border-slate-300 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {distillation.ok && (
            <DistillationCurveChart
              lang={lang}
              crudeName={selectedCrude.name}
              basis={distillation.basis}
              distillationMethod={distillation.distillationMethod}
              curvePoints={distillation.curvePoints}
              boundaries={distillation.boundaries}
              boundaryMarkers={distillation.boundaryMarkers.map((m) => ({
                id: m.id,
                label: pickText(m.label, lang),
                tempC: m.tempC,
                cumYield: m.cumYield,
              }))}
            />
          )}

          <CutPointControlsPanel
            lang={lang}
            crude={selectedCrude}
            knob={knob}
            boundaries={boundaries}
            distillation={distillation}
            onChangeBoundaries={handleChangeBoundaries}
            onResetCuts={handleResetCuts}
            onNavigate={onNavigate}
          />
        </div>
      )}

      {mode === 'compare' && (
        <CrudeComparisonPanel
          lang={lang}
          primaryCrude={selectedCrude}
          compareCrude={compareCrude}
          knob={knob}
          boundaries={boundaries}
          onSelectPrimary={onSelectCrude}
          onSelectCompare={setCompareCrudeId}
        />
      )}

      <AssumptionsLimitationsCard
        lang={lang}
        modelClassification={distillation.modelClassification}
        assumptions={
          distillation.ok
            ? distillation.assumptions
            : [
                {
                  ja: '定義カット点データの区間線形補間（wt%）として計算されます。',
                  en: 'Evaluated as piecewise-linear interpolation over defined cut-point wt% data.',
                },
              ]
        }
        readiness={readiness}
      />
    </div>
  );
}
