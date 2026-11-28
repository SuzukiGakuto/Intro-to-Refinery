export type RouteMatch =
  | { kind: 'home'; path: '/' }
  | { kind: 'map'; path: '/map/' }
  | { kind: 'chain'; path: '/chain/' }
  | { kind: 'route'; path: string; productId: string }
  | { kind: 'unit'; path: string; unitId: string }
  | { kind: 'unit-inside'; path: string; unitId: string }
  | { kind: 'concept'; path: string; conceptId: string }
  | { kind: 'crude'; path: '/crude/' }
  | { kind: 'articles'; path: '/articles/' }
  | { kind: 'glossary'; path: '/glossary/' }
  | { kind: 'not-found'; path: string };

export interface BreadcrumbItem {
  label: string;
  href: string;
  current?: boolean;
}

export function normalizePathname(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  if (clean === '/') return '/';
  return clean.endsWith('/') ? clean : `${clean}/`;
}

export function parseRoute(pathname: string): RouteMatch {
  const normalized = normalizePathname(pathname);

  if (normalized === '/') return { kind: 'home', path: '/' };
  if (normalized === '/map/') return { kind: 'map', path: '/map/' };
  if (normalized === '/chain/') return { kind: 'chain', path: '/chain/' };
  if (normalized === '/crude/') return { kind: 'crude', path: '/crude/' };
  if (normalized === '/articles/') return { kind: 'articles', path: '/articles/' };
  if (normalized === '/glossary/') return { kind: 'glossary', path: '/glossary/' };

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
  labels: {
    l0: string;
    map: string;
    chain: string;
    crude: string;
    articles: string;
    glossary: string;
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
      return [...items, { label: ctx.labels.chain, href: '/chain/', current: true }];
    case 'crude':
      return [...items, { label: ctx.labels.crude, href: '/crude/', current: true }];
    case 'articles':
      return [...items, { label: ctx.labels.articles, href: '/articles/', current: true }];
    case 'glossary':
      return [...items, { label: ctx.labels.glossary, href: '/glossary/', current: true }];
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
