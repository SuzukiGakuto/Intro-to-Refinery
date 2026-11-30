import type { ReactNode } from 'react';
import { ArrowRight, PencilLine } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang } from '../../data';
import type { Lang } from '../../types/data';
import type { FractionYieldResult } from '../../utils/model';
import { TypicalBadge } from '../MetaBadges';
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
  reduceMotion: boolean;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onSelectMapUnitId: (unitId: string) => void;
  onOpenInspector: () => void;
  onNavigate: (path: string) => void;
}

export function HomeView({
  lang,
  isWideScreen,
  mobileProductId,
  onSelectMobileProduct,
  selectedMapUnitId,
  affectedNodes,
  yields,
  keroEndPoint,
  reduceMotion,
  showQcBranch,
  onToggleQcBranch,
  onSelectMapUnitId,
  onOpenInspector,
  onNavigate,
}: SharedMapViewProps) {
  const { catalog, canUseDevEditor, getSectionMeta, isEditorUnlocked, openSectionEditor } = useContent();
  const editorActive = import.meta.env.DEV && canUseDevEditor && isEditorUnlocked;
  const t = i18nByLang[lang];
  const v = t.ui.views;

  const heroMeta = getSectionMeta('hero', t.site.title, v.hero_default_desc);
  const mapMeta = getSectionMeta('map', t.layout.canvas_heading);

  const homeBlocks: Record<'hero' | 'map', ReactNode> = {
    hero: heroMeta.visible ? (
      <section
        key="hero"
        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
              {heroMeta.title}
            </h1>
            <TypicalBadge lang={lang} />
            {editorActive && (
              <button
                type="button"
                onClick={() => openSectionEditor('sections')}
                className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
              >
                <PencilLine className="h-3 w-3" aria-hidden="true" />
                <span>{v.edit}</span>
              </button>
            )}
          </div>
          <p className="max-w-3xl text-xs text-slate-600 dark:text-slate-300">
            {heroMeta.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/route/jet/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/route/jet/');
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <span>{v.cta_trace_jet}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href="/crude/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/crude/');
            }}
            className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {v.cta_crude_controls}
          </a>
        </div>
      </section>
    ) : null,
    map: mapMeta.visible ? (
      isWideScreen ? (
        <div key="map" className="space-y-3">
          <RefineryMapSvg
            lang={lang}
            selectedUnitId={selectedMapUnitId ?? undefined}
            affectedNodes={affectedNodes}
            yields={yields}
            keroEndPoint={keroEndPoint}
            reduceMotion={reduceMotion}
            showQcBranch={showQcBranch}
            showTypicalBadge={false}
            onToggleQcBranch={onToggleQcBranch}
            onSelectUnit={(id) => onSelectMapUnitId(id)}
          />
          <ProductRouteRibbon
            lang={lang}
            isMapOrHome
            onNavigate={onNavigate}
            onOpenInspector={onOpenInspector}
          />
        </div>
      ) : (
        <MobileProductStepView
          key="map-mobile"
          lang={lang}
          activeProductId={mobileProductId}
          onSelectProduct={onSelectMobileProduct}
          onNavigate={onNavigate}
        />
      )
    ) : null,
  };

  const homeOrder = catalog.sectionOrder.filter(
    (secId): secId is 'hero' | 'map' => secId === 'hero' || secId === 'map'
  );

  return (
    <div className="space-y-3">
      {homeOrder.map((secId) => homeBlocks[secId])}
      {!mapMeta.visible && isWideScreen && (
        <ProductRouteRibbon
          lang={lang}
          isMapOrHome
          onNavigate={onNavigate}
          onOpenInspector={onOpenInspector}
        />
      )}
    </div>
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
  reduceMotion,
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
            reduceMotion={reduceMotion}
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
