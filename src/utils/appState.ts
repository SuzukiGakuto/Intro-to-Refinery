import type { AccessibilityPrefs } from '../components/SettingsModal';
import { i18nByLang, pickText } from '../data';
import type { ConceptItem, Lang, NodeItem, ProductItem } from '../types/data';
import {
  buildBreadcrumbs,
  canonicalizeRedirectPath,
  normalizePathname,
  type BreadcrumbItem,
  type RouteMatch,
} from './router';

export const PREFS_KEY = 'refinery-edu-prefs-v1';
export const DEFAULT_PANEL_WIDTH = 380;
export const MIN_PANEL_WIDTH = 300;
export const MAX_PANEL_WIDTH = 640;
export const MIN_MAIN_STAGE_WIDTH = 440;

export interface StoredSettings {
  prefs: AccessibilityPrefs;
  lang: Lang;
  engineerMode: boolean;
  panelDocked: boolean;
  panelWidth: number;
}

export function getMaxPanelWidth(viewportWidth?: number): number {
  if (typeof viewportWidth !== 'number' || !Number.isFinite(viewportWidth)) {
    return MAX_PANEL_WIDTH;
  }
  return Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, Math.floor(viewportWidth - MIN_MAIN_STAGE_WIDTH)));
}

export function clampPanelWidth(width: number, viewportWidth?: number): number {
  if (typeof width !== 'number' || !Number.isFinite(width)) {
    return DEFAULT_PANEL_WIDTH;
  }
  const maxAllowed = getMaxPanelWidth(viewportWidth);
  return Math.round(Math.max(MIN_PANEL_WIDTH, Math.min(maxAllowed, width)));
}

export function getDockedPanelCssValue(widthPx: number): string {
  const safeWidth = clampPanelWidth(widthPx);
  return `max(${MIN_PANEL_WIDTH}px, min(${safeWidth}px, calc(100vw - ${MIN_MAIN_STAGE_WIDTH}px)))`;
}

export function computeAppBreadcrumbs(params: {
  route: RouteMatch;
  selectedChainNodeId: string | null;
  lang: Lang;
  getProductById: (id: string) => ProductItem | undefined;
  getNodeById: (id: string) => NodeItem | undefined;
  getConceptById: (id: string) => ConceptItem | undefined;
}): BreadcrumbItem[] {
  const { route, selectedChainNodeId, lang, getProductById, getNodeById, getConceptById } = params;
  const t = i18nByLang[lang];
  const productName =
    route.kind === 'route' ? pickText(getProductById(route.productId)?.name, lang) : undefined;
  const unitName =
    route.kind === 'unit' || route.kind === 'unit-inside'
      ? pickText(getNodeById(route.unitId)?.name, lang)
      : undefined;
  const conceptName =
    route.kind === 'concept' ? pickText(getConceptById(route.conceptId)?.name, lang) : undefined;
  const chainNode =
    route.kind === 'chain' && selectedChainNodeId ? getNodeById(selectedChainNodeId) : undefined;
  const chainNodeName =
    chainNode && chainNode.layer === 'L0' ? pickText(chainNode.name, lang) : undefined;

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
      scenarios: t.nav.scenarios,
      articles: t.nav.articles,
      glossary: t.nav.glossary,
      about: t.nav.about,
      inside: t.breadcrumbs.inside,
    },
  });
}

export interface LocationState {
  pathname: string;
  search: string;
}

export function getRouteDepth(kind: RouteMatch['kind']): number {
  if (kind === 'unit') return 1;
  if (kind === 'unit-inside') return 2;
  if (kind === 'concept') return 3;
  return 0;
}

export function resolveLocation(
  url: string,
  l0NodeIds?: ReadonlySet<string>
): {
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

export function loadInitialSettings(): StoredSettings {
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : undefined;

  const fallback: StoredSettings = {
    prefs: {
      largeText: false,
      darkMode: false,
    },
    lang: 'ja',
    engineerMode: false,
    panelDocked: false,
    panelWidth: clampPanelWidth(DEFAULT_PANEL_WIDTH, viewportWidth),
  };

  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    return {
      prefs: {
        largeText: Boolean(parsed.prefs?.largeText),
        darkMode: Boolean(parsed.prefs?.darkMode),
      },
      lang: parsed.lang === 'en' ? 'en' : 'ja',
      engineerMode: Boolean(parsed.engineerMode),
      panelDocked: Boolean(parsed.panelDocked),
      panelWidth: clampPanelWidth(
        typeof parsed.panelWidth === 'number' ? parsed.panelWidth : DEFAULT_PANEL_WIDTH,
        viewportWidth
      ),
    };
  } catch {
    return fallback;
  }
}

export function saveStoredSettings(settings: StoredSettings): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy mode blocks
  }
}
