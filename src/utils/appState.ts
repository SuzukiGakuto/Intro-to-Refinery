import type { AccessibilityPrefs } from '../components/SettingsModal';
import type { Lang } from '../types/data';
import {
  canonicalizeRedirectPath,
  normalizePathname,
  type RouteMatch,
} from './router';

export const PREFS_KEY = 'refinery-edu-prefs-v1';

export interface StoredSettings {
  prefs: AccessibilityPrefs;
  lang: Lang;
  engineerMode: boolean;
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

export function saveStoredSettings(settings: StoredSettings): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy mode blocks
  }
}
