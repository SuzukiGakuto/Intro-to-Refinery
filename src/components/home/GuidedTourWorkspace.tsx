import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
  X,
} from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { formatText, i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import {
  getTourProgressPercent,
  getTourStepCopy,
  GUIDED_TOUR_STEPS,
  TOTAL_TOUR_STEPS,
} from '../../utils/guidedTour';
import type { FractionYieldResult } from '../../utils/model';
import { RefineryMapSvg } from '../RefineryMapSvg';
import { UnitIcon } from '../UnitSymbolSvg';

interface GuidedTourWorkspaceProps {
  lang: Lang;
  isWideScreen: boolean;
  stepIndex: number;
  selectedMapUnitId: string | null;
  affectedNodes: Set<string>;
  yields: FractionYieldResult;
  keroEndPoint: number;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onSelectMapUnitId: (unitId: string) => void;
  onSelectStep: (idx: number) => void;
  onRestart: () => void;
  onSkip: () => void;
  onNavigate: (path: string) => void;
}

export function GuidedTourWorkspace({
  lang,
  isWideScreen,
  stepIndex,
  selectedMapUnitId,
  affectedNodes,
  yields,
  keroEndPoint,
  showQcBranch,
  onToggleQcBranch,
  onSelectMapUnitId,
  onSelectStep,
  onRestart,
  onSkip,
  onNavigate,
}: GuidedTourWorkspaceProps) {
  const { catalog, getNodeById, getConceptById } = useContent();
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const h = i18nByLang[lang].ui.home;
  const t = i18nByLang[lang];
  const stepConfig = GUIDED_TOUR_STEPS[stepIndex] ?? GUIDED_TOUR_STEPS[0];
  const stepCopy = getTourStepCopy(h, stepConfig.id);
  const progressPercent = getTourProgressPercent(stepIndex);
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOTAL_TOUR_STEPS - 1;

  useEffect(() => {
    headingRef.current?.focus();
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onSkip();
    }
  };

  const liveAnnouncement = isLast
    ? h.tour_announced_complete
    : formatText(h.tour_announced_step_tpl, {
        step: stepConfig.stepNumber,
        total: TOTAL_TOUR_STEPS,
        headline: stepCopy.headline,
      });

  return (
    <section
      ref={sectionRef}
      aria-labelledby="guided-tour-heading"
      onKeyDown={handleKeyDown}
      data-testid="guided-tour-workspace"
      className="rounded-2xl border border-teal-700/40 bg-white p-4 shadow-sm sm:p-6 dark:border-teal-700/60 dark:bg-slate-900"
    >
      <div aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Header & Progress Bar */}
      <div className="space-y-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 text-xs font-bold text-teal-300 dark:bg-teal-950 dark:text-teal-200">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{h.tour_badge}</span>
            </span>
            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
              {formatText(h.tour_step_counter_tpl, {
                step: stepConfig.stepNumber,
                total: TOTAL_TOUR_STEPS,
              })}
            </span>
            <span className="hidden text-xs text-slate-500 sm:inline dark:text-slate-400">
              · {h.tour_duration}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{h.tour_restart}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isLast ? h.tour_close_complete : h.tour_skip}</span>
            </button>
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div
          role="progressbar"
          aria-label={h.tour_progress_aria}
          aria-valuemin={1}
          aria-valuemax={TOTAL_TOUR_STEPS}
          aria-valuenow={stepConfig.stepNumber}
          className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        >
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Step Navigation Pills */}
        <nav aria-label={h.tour_badge} className="grid grid-cols-3 gap-1 sm:gap-1.5 lg:grid-cols-6">
          {GUIDED_TOUR_STEPS.map((step, idx) => {
            const label = getTourStepCopy(h, step.id).navLabel;
            const active = idx === stepIndex;
            const visited = idx < stepIndex;
            return (
              <button
                key={step.id}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelectStep(idx)}
                className={`min-h-[34px] truncate rounded-lg border px-2 py-1 text-left text-[11px] font-medium transition-colors sm:min-h-[36px] sm:px-2.5 sm:text-xs ${
                  active
                    ? 'border-teal-700 bg-slate-900 font-bold text-white dark:border-teal-400 dark:bg-teal-700'
                    : visited
                      ? 'border-teal-300 bg-teal-50/70 text-teal-950 hover:bg-teal-100/70 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Content + Synchronized Refinery Visual */}
      <div className="mt-4 grid gap-4 sm:mt-5 sm:gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-5">
          {isLast && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/40">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{h.tour_completed_badge}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-950/90 dark:text-emerald-100/90">
                {h.tour_completed_body}
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            <h2
              id="guided-tour-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-lg font-bold leading-snug text-slate-900 focus:outline-none sm:text-xl dark:text-slate-100"
            >
              {stepCopy.headline}
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {stepCopy.body}
            </p>
          </div>

          <ul className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200">
            {stepCopy.points.map((pt) => (
              <li key={pt} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400" aria-hidden="true" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-lg border-l-4 border-amber-500 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-400 dark:bg-amber-950/40 dark:text-amber-100">
            <span className="font-bold">{h.tour_key_point_label}: </span>
            <span>{stepCopy.takeaway}</span>
          </div>

          {/* Direct Related Concept / Unit Links */}
          {Boolean(stepConfig.relatedConcepts?.length || stepConfig.relatedUnitIds.length) && (
            <div className="flex flex-wrap gap-1.5">
              {stepConfig.relatedConcepts?.map((cid) => {
                const concept = getConceptById(cid);
                if (!concept) return null;
                return (
                  <a
                    key={cid}
                    href={`/concept/${cid}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/concept/${cid}/`);
                    }}
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-teal-300 bg-teal-50/70 px-2.5 text-xs font-medium text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
                  >
                    {t.breadcrumbs.concept}: {pickText(concept.name, lang)} →
                  </a>
                );
              })}
              {stepConfig.relatedUnitIds.slice(0, 2).map((uid) => {
                const unit = getNodeById(uid);
                if (!unit) return null;
                return (
                  <a
                    key={uid}
                    href={`/unit/${uid}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/unit/${uid}/`);
                    }}
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {pickText(unit.name, lang)} →
                  </a>
                );
              })}
            </div>
          )}

          {/* Step Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 pt-3.5 dark:border-slate-800">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onSelectStep(Math.max(0, stepIndex - 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{h.tour_prev}</span>
            </button>

            {isLast ? (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/map/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/map/');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  <span>{h.tour_cta_map}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{h.tour_restart}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onSelectStep(Math.min(TOTAL_TOUR_STEPS - 1, stepIndex + 1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <span>{stepIndex === TOTAL_TOUR_STEPS - 2 ? h.tour_finish : h.tour_next}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Synchronized Refinery Map (Desktop/Wide >=900px) or Focused Unit Cards (Mobile/Tablet <900px) */}
        <div className="space-y-2 lg:col-span-7">
          {isWideScreen ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {h.tour_map_label}
                </span>
                <span>{h.tour_map_click_hint}</span>
              </div>
              <RefineryMapSvg
                lang={lang}
                highlightRoute={stepConfig.highlightUnits}
                routeColorToken={stepConfig.colorToken}
                selectedUnitId={selectedMapUnitId ?? undefined}
                activeStepUnitId={stepConfig.focusUnitId}
                affectedNodes={affectedNodes}
                yields={yields}
                keroEndPoint={keroEndPoint}
                showQcBranch={showQcBranch}
                showTypicalBadge={false}
                showViewportTools={false}
                onToggleQcBranch={onToggleQcBranch}
                onSelectUnit={onSelectMapUnitId}
              />
            </>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="mb-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {h.tour_mobile_flow_label}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {stepConfig.highlightUnits.map((unitId) => {
                  const unit = getNodeById(unitId);
                  if (!unit) return null;
                  const isFocus = unit.id === stepConfig.focusUnitId;
                  return (
                    <a
                      key={unit.id}
                      href={`/unit/${unit.id}/`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/unit/${unit.id}/`);
                      }}
                      className={`flex min-h-[52px] items-center gap-3 rounded-lg border p-2.5 transition-colors ${
                        isFocus
                          ? 'border-teal-600 bg-teal-50/80 dark:border-teal-400 dark:bg-teal-950/50'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <UnitIcon
                        unitId={unit.id}
                        symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                        role={unit.role}
                        className="h-6 w-9 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                          {pickText(unit.name, lang)}
                        </div>
                        <div className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                          {pickText(unit.summary, lang)}
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
