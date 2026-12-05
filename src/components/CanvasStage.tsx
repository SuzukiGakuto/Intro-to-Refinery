import { useMemo, useState } from 'react';
import { constraints, scenarios } from '../data';
import type { CrudeItem, Lang } from '../types/data';
import type { FractionYieldResult } from '../utils/model';
import type { RouteMatch } from '../utils/router';
import { CrudeCompareView, type CrudeExplorerProps } from './CrudeCompareView';
import { SimulationToolbar } from './SimulationToolbar';
import { ValueChainView } from './ValueChainView';
import { AboutView } from './views/AboutView';
import { ArticlesView } from './views/ArticlesView';
import { ConceptDetailView } from './views/ConceptDetailView';
import { GlossaryView } from './views/GlossaryView';
import { HomeView, MapView } from './views/HomeAndMapViews';
import { ProductRouteView } from './views/ProductRouteView';
import { ScenariosView } from './views/ScenariosView';
import { UnitDetailView, UnitInsideView } from './views/UnitViews';
import { MissingDataCard, useIsWideScreen } from './views/viewShared';

interface CanvasStageProps {
  route: RouteMatch;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  engineerMode: boolean;
  onToggleEngineerMode: () => void;
  selectedCrude: CrudeItem;
  onSelectCrude: (id: string) => void;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  crudeExplorer?: CrudeExplorerProps;
  yields: FractionYieldResult;
  activeConstraints: string[];
  onToggleConstraint: (id: string) => void;
  econSpread: number;
  onChangeEconSpread: (val: number) => void;
  activeScenarioId: string | null;
  onSelectScenario: (id: string | null) => void;
  routeStepIndex: number;
  onChangeRouteStep: (idx: number) => void;
  selectedMapUnitId: string | null;
  onSelectMapUnitId: (unitId: string) => void;
  activeMapProductId?: string | null;
  hadInvalidMapQuery?: boolean;
  onSelectMapProduct?: (productId: string | null) => void;
  onClearMapUnit?: () => void;
  onResetMapSelection?: () => void;
  selectedChainNodeId?: string | null;
  onOpenInspector: () => void;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onNavigate: (path: string) => void;
}

export function CanvasStage({
  route,
  lang,
  onChangeLang,
  engineerMode,
  onToggleEngineerMode,
  selectedCrude,
  onSelectCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  crudeExplorer,
  yields,
  activeConstraints,
  onToggleConstraint,
  econSpread,
  onChangeEconSpread,
  activeScenarioId,
  onSelectScenario,
  routeStepIndex,
  onChangeRouteStep,
  selectedMapUnitId,
  onSelectMapUnitId,
  activeMapProductId = null,
  hadInvalidMapQuery = false,
  onSelectMapProduct,
  onClearMapUnit,
  onResetMapSelection,
  selectedChainNodeId,
  onOpenInspector,
  showQcBranch,
  onToggleQcBranch,
  onNavigate,
}: CanvasStageProps) {
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [mobileProductId, setMobileProductId] = useState<string>('jet');
  const isWideScreen = useIsWideScreen(900);

  const affectedNodes = useMemo(() => {
    const ids = new Set<string>();
    for (const cId of activeConstraints) {
      const c = constraints.find((item) => item.id === cId);
      c?.affected_nodes.forEach((n) => ids.add(n));
    }
    if (activeScenarioId) {
      const s = scenarios.find((item) => item.id === activeScenarioId);
      s?.affected_nodes.forEach((n) => ids.add(n));
    }
    return ids;
  }, [activeConstraints, activeScenarioId]);

  const activeScenario = activeScenarioId
    ? scenarios.find((s) => s.id === activeScenarioId)
    : undefined;

  if (route.kind === 'home') {
    return (
      <HomeView
        lang={lang}
        isWideScreen={isWideScreen}
        selectedMapUnitId={selectedMapUnitId}
        affectedNodes={affectedNodes}
        yields={yields}
        keroEndPoint={keroEndPoint}
        showQcBranch={showQcBranch}
        onToggleQcBranch={onToggleQcBranch}
        onSelectMapUnitId={onSelectMapUnitId}
        onClearMapUnit={onClearMapUnit}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'map') {
    return (
      <MapView
        lang={lang}
        isWideScreen={isWideScreen}
        activeMapProductId={activeMapProductId}
        hadInvalidMapQuery={hadInvalidMapQuery}
        mobileProductId={mobileProductId}
        onSelectMobileProduct={setMobileProductId}
        selectedMapUnitId={selectedMapUnitId}
        affectedNodes={affectedNodes}
        yields={yields}
        keroEndPoint={keroEndPoint}
        showQcBranch={showQcBranch}
        onToggleQcBranch={onToggleQcBranch}
        onSelectMapProduct={onSelectMapProduct}
        onSelectMapUnitId={onSelectMapUnitId}
        onClearMapUnit={onClearMapUnit}
        onResetMapSelection={onResetMapSelection}
        onOpenInspector={onOpenInspector}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'chain') {
    return (
      <div className="space-y-5">
        <ValueChainView
          lang={lang}
          selectedNodeId={selectedChainNodeId}
          affectedNodes={affectedNodes}
          onNavigate={onNavigate}
        />
      </div>
    );
  }

  if (route.kind === 'route') {
    return (
      <ProductRouteView
        productId={route.productId}
        lang={lang}
        isWideScreen={isWideScreen}
        routeStepIndex={routeStepIndex}
        onChangeRouteStep={onChangeRouteStep}
        affectedNodes={affectedNodes}
        activeScenario={activeScenario}
        yields={yields}
        keroEndPoint={keroEndPoint}
        showQcBranch={showQcBranch}
        onToggleQcBranch={onToggleQcBranch}
        onOpenInspector={onOpenInspector}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'unit') {
    return (
      <UnitDetailView
        unitId={route.unitId}
        lang={lang}
        isWideScreen={isWideScreen}
        affectedNodes={affectedNodes}
        yields={yields}
        keroEndPoint={keroEndPoint}
        showQcBranch={showQcBranch}
        onToggleQcBranch={onToggleQcBranch}
        onOpenInspector={onOpenInspector}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'unit-inside') {
    return (
      <UnitInsideView
        unitId={route.unitId}
        lang={lang}
        selectedCrude={selectedCrude}
        keroEndPoint={keroEndPoint}
        onChangeKeroEndPoint={onChangeKeroEndPoint}
        yields={yields}
        showQcBranch={showQcBranch}
        onOpenInspector={onOpenInspector}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'concept') {
    return (
      <ConceptDetailView
        conceptId={route.conceptId}
        lang={lang}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'crude') {
    return (
      <CrudeCompareView
        lang={lang}
        selectedCrude={selectedCrude}
        keroEndPoint={keroEndPoint}
        onSelectCrude={onSelectCrude}
        onChangeKeroEndPoint={onChangeKeroEndPoint}
        onNavigate={onNavigate}
        crudeExplorer={crudeExplorer}
        simulationToolbar={
          <SimulationToolbar
            lang={lang}
            onChangeLang={onChangeLang}
            engineerMode={engineerMode}
            onToggleEngineerMode={onToggleEngineerMode}
            selectedCrude={selectedCrude}
            onSelectCrude={onSelectCrude}
            keroEndPoint={keroEndPoint}
            onChangeKeroEndPoint={onChangeKeroEndPoint}
            yields={yields}
          />
        }
      />
    );
  }

  if (route.kind === 'scenarios') {
    return (
      <ScenariosView
        lang={lang}
        activeConstraints={activeConstraints}
        onToggleConstraint={onToggleConstraint}
        econSpread={econSpread}
        onChangeEconSpread={onChangeEconSpread}
        activeScenarioId={activeScenarioId}
        onSelectScenario={onSelectScenario}
        affectedNodes={affectedNodes}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'articles') {
    return <ArticlesView lang={lang} />;
  }

  if (route.kind === 'glossary') {
    return (
      <GlossaryView
        lang={lang}
        query={glossaryQuery}
        onChangeQuery={setGlossaryQuery}
        onNavigate={onNavigate}
      />
    );
  }

  if (route.kind === 'about') {
    return <AboutView lang={lang} onNavigate={onNavigate} />;
  }

  return <MissingDataCard lang={lang} onNavigate={onNavigate} />;
}
