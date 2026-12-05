import { useRef, useState } from 'react';
import { PencilLine } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang } from '../../data';
import type { Lang } from '../../types/data';
import { parseInitialTourState, TOTAL_TOUR_STEPS } from '../../utils/guidedTour';
import type { FractionYieldResult } from '../../utils/model';
import { trackEvent } from '../../utils/model';
import { AboutAuthorSection } from './AboutAuthorSection';
import { GuidedTourWorkspace } from './GuidedTourWorkspace';
import { HomeHero } from './HomeHero';
import { LearningEntryPoints } from './LearningEntryPoints';

export interface HomeLandingViewProps {
  lang: Lang;
  isWideScreen: boolean;
  selectedMapUnitId: string | null;
  affectedNodes: Set<string>;
  yields: FractionYieldResult;
  keroEndPoint: number;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onSelectMapUnitId: (unitId: string) => void;
  onClearMapUnit?: () => void;
  onNavigate: (path: string) => void;
}

export function HomeLandingView({
  lang,
  isWideScreen,
  selectedMapUnitId,
  affectedNodes,
  yields,
  keroEndPoint,
  showQcBranch,
  onToggleQcBranch,
  onSelectMapUnitId,
  onClearMapUnit,
  onNavigate,
}: HomeLandingViewProps) {
  const { canUseDevEditor, isEditorUnlocked, openSectionEditor } = useContent();
  const initialTour = parseInitialTourState(
    typeof window !== 'undefined' ? window.location.search : ''
  );

  const [tourOpen, setTourOpen] = useState(initialTour.active);
  const [stepIndex, setStepIndex] = useState(initialTour.stepIndex);
  const [hasVisitedTour, setHasVisitedTour] = useState(initialTour.active);
  const [tourCompleted, setTourCompleted] = useState(
    initialTour.active && initialTour.stepIndex === TOTAL_TOUR_STEPS - 1
  );
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const heroTriggerRef = useRef<HTMLButtonElement>(null);

  const h = i18nByLang[lang].ui.home;
  const v = i18nByLang[lang].ui.views;
  const editorActive = import.meta.env.DEV && canUseDevEditor && isEditorUnlocked;

  const handleStartTour = () => {
    onClearMapUnit?.();
    setTourOpen(true);
    setHasVisitedTour(true);
    setStatusAnnouncement('');
    trackEvent('tour_started', { step: stepIndex + 1 });
  };

  const handleRestartTour = () => {
    onClearMapUnit?.();
    setStepIndex(0);
    setTourCompleted(false);
    setTourOpen(true);
    setHasVisitedTour(true);
    setStatusAnnouncement('');
    trackEvent('tour_restarted', { step: 1 });
  };

  const handleSelectStep = (idx: number) => {
    onClearMapUnit?.();
    setStepIndex(idx);
    if (idx === TOTAL_TOUR_STEPS - 1) {
      setTourCompleted(true);
    }
  };

  const handleSkipTour = () => {
    onClearMapUnit?.();
    setTourOpen(false);
    setStatusAnnouncement(h.tour_announced_skipped);
    trackEvent('tour_skipped', { step: stepIndex + 1 });
    window.setTimeout(() => {
      heroTriggerRef.current?.focus();
    }, 0);
  };

  return (
    <div className="space-y-6">
      <div aria-live="polite" className="sr-only">
        {statusAnnouncement}
      </div>

      {editorActive && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => openSectionEditor('sections')}
            className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
          >
            <PencilLine className="h-3 w-3" aria-hidden="true" />
            <span>{v.edit}</span>
          </button>
        </div>
      )}

      {tourOpen ? (
        <GuidedTourWorkspace
          lang={lang}
          isWideScreen={isWideScreen}
          stepIndex={stepIndex}
          selectedMapUnitId={selectedMapUnitId}
          affectedNodes={affectedNodes}
          yields={yields}
          keroEndPoint={keroEndPoint}
          showQcBranch={showQcBranch}
          onToggleQcBranch={onToggleQcBranch}
          onSelectMapUnitId={onSelectMapUnitId}
          onSelectStep={handleSelectStep}
          onRestart={handleRestartTour}
          onSkip={handleSkipTour}
          onNavigate={onNavigate}
        />
      ) : (
        <HomeHero
          lang={lang}
          tourCompleted={tourCompleted}
          hasVisitedTour={hasVisitedTour}
          triggerRef={heroTriggerRef}
          onStartTour={handleStartTour}
          onRestartTour={handleRestartTour}
          onNavigate={onNavigate}
        />
      )}

      <LearningEntryPoints lang={lang} onNavigate={onNavigate} />

      <AboutAuthorSection lang={lang} onNavigate={onNavigate} />
    </div>
  );
}
