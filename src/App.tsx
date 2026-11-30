import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { LazyMotion, m, MotionConfig } from 'motion/react';
import { CanvasStage } from './components/CanvasStage';
import { type ExplanationContext, ExplanationPanel } from './components/ExplanationPanel';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomSheet } from './components/MobileBottomSheet';
import { type AccessibilityPrefs, SettingsModal } from './components/SettingsModal';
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
import {
  buildBreadcrumbs,
  canonicalizeRedirectPath,
  extractQueryParam,
  normalizePathname,
  parseRoute,
  type RouteMatch,
} from './utils/router';

const loadMotionFeatures = () => import('./utils/motionFeatures').then((mod) => mod.default);

function getRouteDepth(kind: RouteMatch['kind']): number {
  if (kind === 'unit') return 1;
  if (kind === 'unit-inside') return 2;
  if (kind === 'concept') return 3;
  return 0;
}

const LazyDevEditorShell = import.meta.env.DEV
  ? lazy(() => import('./components/dev/DevEditorShell'))
  : null;

const PREFS_KEY = 'refinery-edu-prefs-v1';

interface StoredSettings {
  prefs: AccessibilityPrefs;
  lang: Lang;
  engineerMode: boolean;
}

interface LocationState {
  pathname: string;
  search: string;
}

function resolveLocation(url: string, l0NodeIds?: ReadonlySet<string>): {
  pathname: string;
  search: string;
  canonicalUrl: string;
  redirected: boolean;
} {
  const hashClean = url.split('#')[0] || '/';
  const qIndex = hashClean.indexOf('?');
  const rawPath = qIndex === -1 ? hashClean : hashClean.slice(0, qIndex) || '/';
  const rawSearch = qIndex === -1 ? '' : hashClean.slice(qIndex);
  const normPath = normalizePathname(rawPath);

  const redirect = canonicalizeRedirectPath(normPath, rawSearch, l0NodeIds);
  if (redirect) {
    const rQ = redirect.target.indexOf('?');
    const rPath = rQ === -1 ? redirect.target : redirect.target.slice(0, rQ) || '/';
    const rSearch = rQ === -1 ? '' : redirect.target.slice(rQ);
    return {
      pathname: normalizePathname(rPath),
      search: rSearch,
      canonicalUrl: redirect.target,
      redirected: true,
    };
  }

  return {
    pathname: normPath,
    search: rawSearch,
    canonicalUrl: `${normPath}${rawSearch}`,
    redirected: false,
  };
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
  const { catalog, canUseDevEditor, getConceptById, getNodeById, getProductById } = useContent();
  const initial = useMemo(() => loadInitialSettings(), []);
  const defaultKnob = knobs[0];

  const l0NodeIds = useMemo(
    () => new Set(catalog.nodes.filter((n) => n.layer === 'L0').map((n) => n.id)),
    [catalog.nodes]
  );

  const [locationState, setLocationState] = useState<LocationState>(() => {
    const resolved = resolveLocation(
      `${window.location.pathname}${window.location.search}`,
      l0NodeIds
    );
    return { pathname: resolved.pathname, search: resolved.search };
  });
  const [zoomDirection, setZoomDirection] = useState<'in' | 'out' | 'neutral'>('neutral');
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

  // Canonicalize initial URL & popstate history transitions via history.replaceState
  useEffect(() => {
    const syncFromBrowser = () => {
      const current = `${window.location.pathname}${window.location.search}`;
      const resolved = resolveLocation(current, l0NodeIds);
      if (resolved.redirected || current !== resolved.canonicalUrl) {
        window.history.replaceState({}, '', resolved.canonicalUrl);
      }
      setLocationState((prev) => {
        const prevDepth = getRouteDepth(parseRoute(prev.pathname).kind);
        const nextDepth = getRouteDepth(parseRoute(resolved.pathname).kind);
        setZoomDirection(nextDepth > prevDepth ? 'in' : nextDepth < prevDepth ? 'out' : 'neutral');
        return { pathname: resolved.pathname, search: resolved.search };
      });
      setRouteStepIndex(0);
      setInspectorOpen(false);
    };

    const current = `${window.location.pathname}${window.location.search}`;
    const resolved = resolveLocation(current, l0NodeIds);
    if (resolved.redirected || current !== resolved.canonicalUrl) {
      window.history.replaceState({}, '', resolved.canonicalUrl);
      setLocationState({ pathname: resolved.pathname, search: resolved.search });
    }

    window.addEventListener('popstate', syncFromBrowser);
    return () => window.removeEventListener('popstate', syncFromBrowser);
  }, [l0NodeIds]);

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

  const route = useMemo(() => parseRoute(locationState.pathname), [locationState.pathname]);
  const selectedChainNodeId = useMemo(
    () => (route.kind === 'chain' ? extractQueryParam(locationState.search, 'node') : null),
    [route.kind, locationState.search]
  );

  const navigate = useCallback(
    (nextPath: string) => {
      const resolved = resolveLocation(nextPath, l0NodeIds);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== resolved.canonicalUrl) {
        window.history.pushState({}, '', resolved.canonicalUrl);
      }
      const nextParsed = parseRoute(resolved.pathname);
      setLocationState((prev) => {
        const prevDepth = getRouteDepth(parseRoute(prev.pathname).kind);
        const nextDepth = getRouteDepth(nextParsed.kind);
        setZoomDirection(nextDepth > prevDepth ? 'in' : nextDepth < prevDepth ? 'out' : 'neutral');
        return { pathname: resolved.pathname, search: resolved.search };
      });
      setRouteStepIndex(0);
      setSelectedMapUnitId(null);
      setInspectorOpen(false);

      if (nextParsed.kind === 'route') {
        trackEvent('route_selected', { product: nextParsed.productId });
      }
    },
    [l0NodeIds]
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
    const chainNode =
      route.kind === 'chain' && selectedChainNodeId
        ? getNodeById(selectedChainNodeId)
        : undefined;
    const chainNodeName =
      chainNode && chainNode.layer === 'L0'
        ? pickText(chainNode.name, lang)
        : undefined;

    return buildBreadcrumbs(route, {
      productName,
      unitName,
      conceptName,
      chainNodeName,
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
  }, [route, selectedChainNodeId, lang, t, getProductById, getNodeById, getConceptById]);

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
    <MotionConfig reducedMotion={prefs.reduceMotion ? 'always' : 'user'}>
      <LazyMotion features={loadMotionFeatures}>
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

          {import.meta.env.DEV && LazyDevEditorShell && canUseDevEditor && (
            <Suspense fallback={null}>
              <LazyDevEditorShell lang={lang} />
            </Suspense>
          )}

          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
            <main
              id="main-content"
              tabIndex={-1}
              className="min-w-0 flex-1 p-4 pb-28 sm:p-5 lg:p-6 md:pb-8"
            >
              <m.div
                key={route.path}
                data-zoom-transition={prefs.reduceMotion ? 'static' : zoomDirection}
                initial={
                  prefs.reduceMotion
                    ? false
                    : zoomDirection === 'in'
                      ? { opacity: 0.72, scale: 0.96 }
                      : zoomDirection === 'out'
                        ? { opacity: 0.72, scale: 1.04 }
                        : { opacity: 0.9, scale: 1 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={
                  prefs.reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
                }
                style={{ transformOrigin: '50% 24%' }}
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
                  selectedChainNodeId={selectedChainNodeId}
                  onOpenInspector={() => setInspectorOpen(true)}
                  reduceMotion={prefs.reduceMotion}
                  showQcBranch={showQcBranch}
                  onToggleQcBranch={() => setShowQcBranch((v) => !v)}
                  onNavigate={navigate}
                />
              </m.div>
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
        </div>
      </LazyMotion>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <AppInner />
    </ContentProvider>
  );
}
