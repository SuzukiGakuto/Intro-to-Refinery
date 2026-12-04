import { i18nByLang } from '../../data';
import type { Lang } from '../../types/data';
import type { FractionYieldResult } from '../../utils/model';
import { HomeLandingView } from '../home/HomeLandingView';
import { RefineryMapSvg } from '../RefineryMapSvg';
import { MobileProductStepView } from './MobileProductStepView';
import { ProductRouteRibbon } from './ProductRouteRibbon';

interface SharedMapViewProps {
  lang: Lang;
  isWideScreen: boolean;
  mobileProductId: string;
  onSelectMobileProduct: (id: string) => void;
  selectedMapUnitId: string | null;
  affectedNodes: Set<string>;
  yields: FractionYieldResult;
  keroEndPoint: number;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onSelectMapUnitId: (unitId: string) => void;
  onOpenInspector: () => void;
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
  onNavigate,
}: SharedMapViewProps) {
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
      onNavigate={onNavigate}
    />
  );
}

export function MapView({
  lang,
  isWideScreen,
  mobileProductId,
  onSelectMobileProduct,
  selectedMapUnitId,
  affectedNodes,
  yields,
  keroEndPoint,
  showQcBranch,
  onToggleQcBranch,
  onSelectMapUnitId,
  onOpenInspector,
  onNavigate,
}: SharedMapViewProps) {
  const t = i18nByLang[lang];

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
          <RefineryMapSvg
            lang={lang}
            selectedUnitId={selectedMapUnitId ?? undefined}
            affectedNodes={affectedNodes}
            yields={yields}
            keroEndPoint={keroEndPoint}
            showQcBranch={showQcBranch}
            onToggleQcBranch={onToggleQcBranch}
            onSelectUnit={(id) => onSelectMapUnitId(id)}
          />

          <ProductRouteRibbon
            lang={lang}
            isMapOrHome
            onNavigate={onNavigate}
            onOpenInspector={onOpenInspector}
          />
        </>
      ) : (
        <MobileProductStepView
          lang={lang}
          activeProductId={mobileProductId}
          onSelectProduct={onSelectMobileProduct}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}
