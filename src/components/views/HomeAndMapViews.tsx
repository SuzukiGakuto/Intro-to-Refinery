import { useMemo } from 'react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang } from '../../data';
import type { Lang } from '../../types/data';
import type { FractionYieldResult } from '../../utils/model';
import { analyzeProductPathway } from '../../utils/refineryGraph';
import { HomeLandingView } from '../home/HomeLandingView';
import { MapProductExplorerBar } from '../map/MapProductExplorerBar';
import { MapProductJourneyBar } from '../map/MapProductJourneyBar';
import { RefineryMapSvg } from '../RefineryMapSvg';
import { MobileProductStepView } from './MobileProductStepView';
import { ProductRouteRibbon } from './ProductRouteRibbon';

interface HomeViewProps {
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

export function HomeView({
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
}: HomeViewProps) {
  return (
    <HomeLandingView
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

interface MapViewProps {
  lang: Lang;
  isWideScreen: boolean;
  activeMapProductId?: string | null;
  hadInvalidMapQuery?: boolean;
  mobileProductId: string;
  onSelectMobileProduct: (id: string) => void;
  selectedMapUnitId: string | null;
  affectedNodes: Set<string>;
  yields: FractionYieldResult;
  keroEndPoint: number;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onSelectMapProduct?: (productId: string | null) => void;
  onSelectMapUnitId: (unitId: string) => void;
  onClearMapUnit?: () => void;
  onResetMapSelection?: () => void;
  onOpenInspector: () => void;
  onNavigate: (path: string) => void;
}

export function MapView({
  lang,
  isWideScreen,
  activeMapProductId = null,
  hadInvalidMapQuery = false,
  mobileProductId,
  onSelectMobileProduct,
  selectedMapUnitId,
  affectedNodes,
  yields,
  keroEndPoint,
  showQcBranch,
  onToggleQcBranch,
  onSelectMapProduct,
  onSelectMapUnitId,
  onClearMapUnit,
  onResetMapSelection,
  onOpenInspector,
  onNavigate,
}: MapViewProps) {
  const { catalog, getProductById } = useContent();
  const t = i18nByLang[lang];
  const mx = t.ui.map_explorer;

  const activeProduct = activeMapProductId ? getProductById(activeMapProductId) : undefined;
  const pathwayAnalysis = useMemo(
    () =>
      activeProduct
        ? analyzeProductPathway(activeProduct, catalog.nodes, catalog.edges, showQcBranch)
        : null,
    [activeProduct, catalog.nodes, catalog.edges, showQcBranch]
  );

  const handleSelectProduct = (productId: string | null) => {
    if (onSelectMapProduct) {
      onSelectMapProduct(productId);
    }
    if (productId) {
      onSelectMobileProduct(productId);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.nav.map}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {t.ui.views.map_page_subtitle}
          </p>
        </div>
      </div>

      {isWideScreen ? (
        <>
          <MapProductExplorerBar
            lang={lang}
            activeProductId={activeMapProductId}
            selectedUnitId={selectedMapUnitId}
            hadInvalidQuery={hadInvalidMapQuery}
            onSelectProduct={handleSelectProduct}
            onResetAll={onResetMapSelection ?? (() => handleSelectProduct(null))}
            onNavigate={onNavigate}
          />

          <RefineryMapSvg
            lang={lang}
            pathwayAnalysis={pathwayAnalysis}
            selectedUnitId={selectedMapUnitId ?? undefined}
            affectedNodes={affectedNodes}
            yields={yields}
            keroEndPoint={keroEndPoint}
            showQcBranch={showQcBranch}
            onToggleQcBranch={onToggleQcBranch}
            onSelectUnit={(id) => onSelectMapUnitId(id)}
          />

          {pathwayAnalysis ? (
            <MapProductJourneyBar
              lang={lang}
              pathway={pathwayAnalysis}
              selectedUnitId={selectedMapUnitId}
              onSelectUnit={onSelectMapUnitId}
              onNavigate={onNavigate}
            />
          ) : (
            <ProductRouteRibbon
              lang={lang}
              isMapOrHome
              onNavigate={onNavigate}
              onOpenInspector={onOpenInspector}
            />
          )}
        </>
      ) : (
        <>
          {hadInvalidMapQuery && (
            <p
              role="status"
              className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
            >
              {mx.invalid_query_notice}
            </p>
          )}
          <MobileProductStepView
            lang={lang}
            activeProductId={activeMapProductId ?? mobileProductId}
            selectedUnitId={selectedMapUnitId}
            showQcBranch={showQcBranch}
            onSelectProduct={(pid) => handleSelectProduct(pid)}
            onSelectUnitId={onSelectMapUnitId}
            onClearSelectedUnit={onClearMapUnit}
            onNavigate={onNavigate}
          />
        </>
      )}
    </div>
  );
}
