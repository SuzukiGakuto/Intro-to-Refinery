import { useCallback, useEffect, useMemo, useState } from 'react';
import { CanvasStage } from './components/CanvasStage';
import { EditorAuthModal } from './components/EditorAuthModal';
import { EditorBar } from './components/EditorBar';
import { type ExplanationContext, ExplanationPanel } from './components/ExplanationPanel';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomSheet } from './components/MobileBottomSheet';
import { SectionEditorModal } from './components/SectionEditorModal';
import { type AccessibilityPrefs, SettingsModal } from './components/SettingsModal';
import { UnitEditorModal } from './components/UnitEditorModal';
import { ContentProvider, useContent } from './context/ContentContext';
import {
  crudes,
  economics,
  getCrudeById,
  i18nByLang,
  knobs,
  pickText,
} from './data';
import type { Lang } from './types/data';
import { calculateFractionYields, trackEvent } from './utils/model';
import { buildBreadcrumbs, normalizePathname, parseRoute } from './utils/router';

const PREFS_KEY = 'refinery-edu-prefs-v1';

interface StoredSettings {
  prefs: AccessibilityPrefs;
  lang: Lang;
  engineerMode: boolean;
}

function loadInitialSettings(): StoredSettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fallback: StoredSettings = {
    prefs: {
      largeText: false,
      reduceMotion: prefersReduced,
      darkMode: false,
    },
    lang: 'ja',
    engineerMode: false,
  };

  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    return {
      prefs: {
        largeText: Boolean(parsed.prefs?.largeText),
        reduceMotion:
          typeof parsed.prefs?.reduceMotion === 'boolean'
            ? parsed.prefs.reduceMotion
            : prefersReduced,
        darkMode: Boolean(parsed.prefs?.darkMode),
      },
      lang: parsed.lang === 'en' ? 'en' : 'ja',
      engineerMode: Boolean(parsed.engineerMode),
    };
  } catch {
    return fallback;
  }
}

function AppInner() {
  const { getConceptById, getNodeById, getProductById } = useContent();
  const initial = useMemo(() => loadInitialSettings(), []);
  const defaultKnob = knobs[0];

  const [pathname, setPathname] = useState<string>(() =>
    normalizePathname(window.location.pathname)
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(initial.prefs);
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [engineerMode, setEngineerMode] = useState<boolean>(initial.engineerMode);
  const [selectedCrudeId, setSelectedCrudeId] = useState<string>('wti-light');
  const [keroEndPoint, setKeroEndPoint] = useState<number>(defaultKnob.range.default);
  const [activeConstraints, setActiveConstraints] = useState<string[]>([]);
  const [econSpread, setEconSpread] = useState<number>(economics.slider.default);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [routeStepIndex, setRouteStepIndex] = useState<number>(0);
  const [selectedMapUnitId, setSelectedMapUnitId] = useState<string | null>(null);
  const [showQcBranch, setShowQcBranch] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const t = i18nByLang[lang];

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePathname(window.location.pathname));
      setRouteStepIndex(0);
      setInspectorOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.classList.toggle('text-lg-mode', prefs.largeText);
    root.classList.toggle('reduce-motion', prefs.reduceMotion);
    root.classList.toggle('dark', prefs.darkMode);
    document.title = t.site.title;

    try {
      window.localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ prefs, lang, engineerMode })
      );
    } catch {
      // Ignore storage quota / privacy mode blocks
    }
  }, [prefs, lang, engineerMode, t.site.title]);

  const route = useMemo(() => parseRoute(pathname), [pathname]);

  const navigate = useCallback(
    (nextPath: string) => {
      const normalized = normalizePathname(nextPath);
      if (window.location.pathname !== normalized) {
        window.history.pushState({}, '', normalized);
      }
      setPathname(normalized);
      setRouteStepIndex(0);
      setSelectedMapUnitId(null);
      setInspectorOpen(false);

      const nextParsed = parseRoute(normalized);
      if (nextParsed.kind === 'route') {
        trackEvent('route_selected', { product: nextParsed.productId });
      }
    },
    []
  );

  // Keyboard navigation (ArrowLeft / ArrowRight) on /route/{product}/
  useEffect(() => {
    if (route.kind !== 'route') return;
    const product = getProductById(route.productId);
    if (!product) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setRouteStepIndex((prev) => Math.min(product.route.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setRouteStepIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [route, settingsOpen, getProductById]);

  const selectedCrude = useMemo(
    () => getCrudeById(selectedCrudeId) ?? crudes[0],
    [selectedCrudeId]
  );

  const yields = useMemo(
    () => calculateFractionYields(selectedCrude, keroEndPoint, defaultKnob),
    [selectedCrude, keroEndPoint, defaultKnob]
  );

  const handleSelectCrude = useCallback((id: string) => {
    setSelectedCrudeId(id);
    trackEvent('crude_changed', { crude: id });
  }, []);

  const handleChangeKeroEndPoint = useCallback((val: number) => {
    setKeroEndPoint(val);
    trackEvent('slider_changed', { knob: 'kero_end_point', value: val });
  }, []);

  const handleToggleConstraint = useCallback((id: string) => {
    setActiveConstraints((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleSelectMapUnit = useCallback((unitId: string) => {
    setSelectedMapUnitId(unitId);
    setInspectorOpen(true);
  }, []);

  const breadcrumbs = useMemo(() => {
    const productName =
      route.kind === 'route'
        ? pickText(getProductById(route.productId)?.name, lang)
        : undefined;
    const unitName =
      route.kind === 'unit' || route.kind === 'unit-inside'
        ? pickText(getNodeById(route.unitId)?.name, lang)
        : undefined;
    const conceptName =
      route.kind === 'concept'
        ? pickText(getConceptById(route.conceptId)?.name, lang)
        : undefined;

    return buildBreadcrumbs(route, {
      productName,
      unitName,
      conceptName,
      labels: {
        l0: t.breadcrumbs.l0,
        map: t.nav.map,
        chain: t.nav.chain,
        crude: t.nav.crude,
        articles: t.nav.articles,
        glossary: t.nav.glossary,
        inside: t.breadcrumbs.inside,
      },
    });
  }, [route, lang, t, getProductById, getNodeById, getConceptById]);

  const explanationContext: ExplanationContext = {
    lang,
    engineerMode,
    selectedCrude,
    keroEndPoint,
    selectedMapUnitId,
    routeStepIndex,
    onChangeRouteStep: setRouteStepIndex,
    onNavigate: navigate,
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-sky-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t.layout.skip_to_content}
      </a>

      {!isOnline && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
        >
          {t.states.offline}
        </div>
      )}

      <Header
        lang={lang}
        currentPath={route.path}
        breadcrumbs={breadcrumbs}
        onNavigate={navigate}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <EditorBar lang={lang} />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-4 pb-28 sm:p-5 lg:p-6 md:pb-8"
        >
          <CanvasStage
            route={route}
            lang={lang}
            onChangeLang={setLang}
            engineerMode={engineerMode}
            onToggleEngineerMode={() => setEngineerMode((v) => !v)}
            selectedCrude={selectedCrude}
            onSelectCrude={handleSelectCrude}
            keroEndPoint={keroEndPoint}
            onChangeKeroEndPoint={handleChangeKeroEndPoint}
            yields={yields}
            activeConstraints={activeConstraints}
            onToggleConstraint={handleToggleConstraint}
            econSpread={econSpread}
            onChangeEconSpread={setEconSpread}
            activeScenarioId={activeScenarioId}
            onSelectScenario={setActiveScenarioId}
            routeStepIndex={routeStepIndex}
            onChangeRouteStep={setRouteStepIndex}
            selectedMapUnitId={selectedMapUnitId}
            onSelectMapUnitId={handleSelectMapUnit}
            onOpenInspector={() => setInspectorOpen(true)}
            reduceMotion={prefs.reduceMotion}
            showQcBranch={showQcBranch}
            onToggleQcBranch={() => setShowQcBranch((v) => !v)}
            onNavigate={navigate}
          />
        </main>
      </div>

      <ExplanationPanel
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        route={route}
        ctx={explanationContext}
      />

      <div className="pb-24 md:pb-0">
        <Footer lang={lang} onNavigate={navigate} />
      </div>

      <MobileBottomSheet route={route} ctx={explanationContext} />

      <SettingsModal
        open={settingsOpen}
        lang={lang}
        onChangeLang={setLang}
        engineerMode={engineerMode}
        onToggleEngineerMode={() => setEngineerMode((v) => !v)}
        prefs={prefs}
        onChange={setPrefs}
        onClose={() => setSettingsOpen(false)}
      />

      <EditorAuthModal lang={lang} />
      <UnitEditorModal lang={lang} />
      <SectionEditorModal lang={lang} />
    </div>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <AppInner />
    </ContentProvider>
  );
}
