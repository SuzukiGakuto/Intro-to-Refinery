export type RouteMatch =
  | { kind: 'home'; path: '/' }
  | { kind: 'map'; path: '/map/' }
  | { kind: 'chain'; path: '/chain/' }
  | { kind: 'route'; path: string; productId: string }
  | { kind: 'unit'; path: string; unitId: string }
  | { kind: 'unit-inside'; path: string; unitId: string }
  | { kind: 'concept'; path: string; conceptId: string }
  | { kind: 'crude'; path: '/crude/' }
  | { kind: 'scenarios'; path: '/scenarios/' }
  | { kind: 'articles'; path: '/articles/' }
  | { kind: 'glossary'; path: '/glossary/' }
  | { kind: 'about'; path: '/about/' }
  | { kind: 'not-found'; path: string };

export interface BreadcrumbItem {
  label: string;
  href: string;
  current?: boolean;
}

export interface RedirectResolution {
  target: string;
  reason: 'duplicate-path' | 'l0-to-chain' | 'l0-refinery-to-map';
}

export const DEFAULT_L0_NODE_IDS = new Set<string>([
  'up-explore',
  'up-produce',
  'mid-pipeline',
  'mid-tanker',
  'mid-storage',
  'down-refinery',
  'down-petchem',
  'down-distribution',
  'down-demand',
]);

export function getChainNodeHref(nodeId: string): string {
  if (nodeId === 'down-refinery') return '/map/';
  return `/chain/?node=${encodeURIComponent(nodeId)}`;
}

export function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'TODO') return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizePathname(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  // Reject scheme-bearing or backslash-prefixed strings from becoming internal navigation targets
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(clean) || clean.startsWith('\\')) {
    return '/';
  }
  const withLeadingSlash = clean.startsWith('/') ? clean : `/${clean}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, '/');
  if (collapsed === '/') return '/';
  return collapsed.endsWith('/') ? collapsed : `${collapsed}/`;
}

export function extractQueryParam(search: string, key: string): string | null {
  if (!search) return null;
  const raw = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(raw);
  const val = params.get(key);
  return val && val.trim().length > 0 ? val.trim() : null;
}

export interface MapQueryState {
  productId: string | null;
  unitId: string | null;
  hadInvalidProduct: boolean;
  hadInvalidUnit: boolean;
}

export function parseMapQueryState(
  search: string,
  validProductIds: ReadonlySet<string>,
  validUnitIds: ReadonlySet<string>
): MapQueryState {
  const rawProduct = extractQueryParam(search, 'product');
  const rawUnit = extractQueryParam(search, 'unit');

  const productValid = rawProduct !== null && validProductIds.has(rawProduct);
  const unitValid = rawUnit !== null && validUnitIds.has(rawUnit);

  return {
    productId: productValid ? rawProduct : null,
    unitId: unitValid ? rawUnit : null,
    hadInvalidProduct: rawProduct !== null && !productValid,
    hadInvalidUnit: rawUnit !== null && !unitValid,
  };
}

export function buildMapUrl(params: {
  productId?: string | null;
  unitId?: string | null;
}): string {
  const search = new URLSearchParams();
  if (params.productId) search.set('product', params.productId);
  if (params.unitId) search.set('unit', params.unitId);
  const query = search.toString();
  return query ? `/map/?${query}` : '/map/';
}

export * from './crudeRouter';

/**
 * Resolves duplicated URL paths (e.g. /route/lube/lube/, /unit/sru/sru/, /map/map/)
 * and L0 unit URLs (/unit/{L0-id}/) to their canonical destination paths.
 */
export function canonicalizeRedirectPath(
  pathname: string,
  search = '',
  l0NodeIds: ReadonlySet<string> = DEFAULT_L0_NODE_IDS
): RedirectResolution | null {
  let normalized = normalizePathname(pathname);
  let duplicateDetected = false;

  // 1. Repeated top-level section: /map/map/, /chain/chain/, /crude/crude/, etc.
  const topRepeat = /^\/([^/]+)\/\1\/$/.exec(normalized);
  if (topRepeat) {
    normalized = `/${topRepeat[1]}/`;
    duplicateDetected = true;
  }

  // 2. Repeated nested ID segment: /route/lube/lube/, /unit/sru/sru/, /unit/cdu/cdu/inside/
  const nestedRepeat = /^\/(route|unit|concept)\/([^/]+)\/\2(\/inside)?\/$/.exec(normalized);
  if (nestedRepeat) {
    normalized = `/${nestedRepeat[1]}/${nestedRepeat[2]}${nestedRepeat[3] ?? ''}/`;
    duplicateDetected = true;
  }

  // 3. L0 nodes belong under /chain/ (except down-refinery which maps to /map/)
  const unitOrInsideMatch = /^\/unit\/([^/]+)(?:\/inside)?\/$/.exec(normalized);
  if (unitOrInsideMatch) {
    const unitId = decodeURIComponent(unitOrInsideMatch[1]);
    if (l0NodeIds.has(unitId)) {
      if (unitId === 'down-refinery') {
        return { target: '/map/', reason: 'l0-refinery-to-map' };
      }
      return {
        target: `/chain/?node=${encodeURIComponent(unitId)}`,
        reason: 'l0-to-chain',
      };
    }
  }

  if (duplicateDetected) {
    return {
      target: `${normalized}${search || ''}`,
      reason: 'duplicate-path',
    };
  }

  return null;
}

export function parseRoute(pathname: string): RouteMatch {
  const normalized = normalizePathname(pathname);

  if (normalized === '/') return { kind: 'home', path: '/' };
  if (normalized === '/map/') return { kind: 'map', path: '/map/' };
  if (normalized === '/chain/') return { kind: 'chain', path: '/chain/' };
  if (normalized === '/crude/') return { kind: 'crude', path: '/crude/' };
  if (normalized === '/scenarios/') return { kind: 'scenarios', path: '/scenarios/' };
  if (normalized === '/articles/') return { kind: 'articles', path: '/articles/' };
  if (normalized === '/glossary/') return { kind: 'glossary', path: '/glossary/' };
  if (normalized === '/about/') return { kind: 'about', path: '/about/' };

  const routeMatch = /^\/route\/([^/]+)\/$/.exec(normalized);
  if (routeMatch) {
    return {
      kind: 'route',
      path: normalized,
      productId: decodeURIComponent(routeMatch[1]),
    };
  }

  const unitInsideMatch = /^\/unit\/([^/]+)\/inside\/$/.exec(normalized);
  if (unitInsideMatch) {
    return {
      kind: 'unit-inside',
      path: normalized,
      unitId: decodeURIComponent(unitInsideMatch[1]),
    };
  }

  const unitMatch = /^\/unit\/([^/]+)\/$/.exec(normalized);
  if (unitMatch) {
    return {
      kind: 'unit',
      path: normalized,
      unitId: decodeURIComponent(unitMatch[1]),
    };
  }

  const conceptMatch = /^\/concept\/([^/]+)\/$/.exec(normalized);
  if (conceptMatch) {
    return {
      kind: 'concept',
      path: normalized,
      conceptId: decodeURIComponent(conceptMatch[1]),
    };
  }

  return { kind: 'not-found', path: normalized };
}

export interface BreadcrumbContext {
  productName?: string;
  unitName?: string;
  conceptName?: string;
  chainNodeName?: string;
  labels: {
    l0: string;
    map: string;
    chain: string;
    crude: string;
    scenarios: string;
    articles: string;
    glossary: string;
    about: string;
    inside: string;
  };
}

export function buildBreadcrumbs(route: RouteMatch, ctx: BreadcrumbContext): BreadcrumbItem[] {
  const items: BreadcrumbItem[] = [{ label: ctx.labels.l0, href: '/' }];

  switch (route.kind) {
    case 'home':
      items[0].current = true;
      return items;
    case 'map':
      return [...items, { label: ctx.labels.map, href: '/map/', current: true }];
    case 'chain':
      if (ctx.chainNodeName) {
        return [
          ...items,
          { label: ctx.labels.chain, href: '/chain/' },
          { label: ctx.chainNodeName, href: route.path, current: true },
        ];
      }
      return [...items, { label: ctx.labels.chain, href: '/chain/', current: true }];
    case 'crude':
      return [...items, { label: ctx.labels.crude, href: '/crude/', current: true }];
    case 'scenarios':
      return [...items, { label: ctx.labels.scenarios, href: '/scenarios/', current: true }];
    case 'articles':
      return [...items, { label: ctx.labels.articles, href: '/articles/', current: true }];
    case 'glossary':
      return [...items, { label: ctx.labels.glossary, href: '/glossary/', current: true }];
    case 'about':
      return [...items, { label: ctx.labels.about, href: '/about/', current: true }];
    case 'route':
      return [
        ...items,
        { label: ctx.labels.map, href: '/map/' },
        { label: ctx.productName ?? route.productId, href: route.path, current: true },
      ];
    case 'unit':
      return [
        ...items,
        { label: ctx.labels.map, href: '/map/' },
        { label: ctx.unitName ?? route.unitId, href: route.path, current: true },
      ];
    case 'unit-inside':
      return [
        ...items,
        { label: ctx.labels.map, href: '/map/' },
        { label: ctx.unitName ?? route.unitId, href: `/unit/${encodeURIComponent(route.unitId)}/` },
        { label: ctx.labels.inside, href: route.path, current: true },
      ];
    case 'concept':
      return [
        ...items,
        { label: ctx.labels.map, href: '/map/' },
        { label: ctx.conceptName ?? route.conceptId, href: route.path, current: true },
      ];
    case 'not-found':
      return [...items, { label: 'データ準備中', href: route.path, current: true }];
  }
}
