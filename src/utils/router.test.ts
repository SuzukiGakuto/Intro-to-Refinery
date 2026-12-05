import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBreadcrumbs,
  buildCrudeUrl,
  buildMapUrl,
  canonicalizeRedirectPath,
  DEFAULT_L0_NODE_IDS,
  getChainNodeHref,
  normalizePathname,
  parseCrudeQueryState,
  parseMapQueryState,
  parseRoute,
} from './router';

test('normalizes paths with trailing slash without hash routing', () => {
  assert.equal(normalizePathname('/'), '/');
  assert.equal(normalizePathname('/map'), '/map/');
  assert.equal(normalizePathname('/route/jet'), '/route/jet/');
  assert.equal(normalizePathname('/unit/cdu/inside?foo=1'), '/unit/cdu/inside/');
});

test('canonicalizes duplicated route, unit, concept, and top-level paths', () => {
  assert.deepEqual(canonicalizeRedirectPath('/route/lube/lube/'), {
    target: '/route/lube/',
    reason: 'duplicate-path',
  });
  assert.deepEqual(canonicalizeRedirectPath('/route/lube/lube'), {
    target: '/route/lube/',
    reason: 'duplicate-path',
  });
  assert.deepEqual(canonicalizeRedirectPath('/unit/sru/sru/'), {
    target: '/unit/sru/',
    reason: 'duplicate-path',
  });
  assert.deepEqual(canonicalizeRedirectPath('/unit/cdu/cdu/inside/'), {
    target: '/unit/cdu/inside/',
    reason: 'duplicate-path',
  });
  assert.deepEqual(canonicalizeRedirectPath('/map/map/'), {
    target: '/map/',
    reason: 'duplicate-path',
  });
  assert.deepEqual(canonicalizeRedirectPath('/concept/distillation/distillation/'), {
    target: '/concept/distillation/',
    reason: 'duplicate-path',
  });
  assert.equal(canonicalizeRedirectPath('/route/lube/'), null);
  assert.equal(canonicalizeRedirectPath('/unit/sru/'), null);
  assert.equal(canonicalizeRedirectPath('/map/'), null);
});

test('redirects L0 node paths under /unit/{L0-id}/ to /chain/ or /map/', () => {
  assert.deepEqual(
    canonicalizeRedirectPath('/unit/down-distribution/', '', DEFAULT_L0_NODE_IDS),
    {
      target: '/chain/?node=down-distribution',
      reason: 'l0-to-chain',
    }
  );
  assert.deepEqual(
    canonicalizeRedirectPath('/unit/down-refinery/', '', DEFAULT_L0_NODE_IDS),
    {
      target: '/map/',
      reason: 'l0-refinery-to-map',
    }
  );
  assert.deepEqual(
    canonicalizeRedirectPath('/unit/down-distribution/down-distribution/', '', DEFAULT_L0_NODE_IDS),
    {
      target: '/chain/?node=down-distribution',
      reason: 'l0-to-chain',
    }
  );
  assert.equal(getChainNodeHref('down-refinery'), '/map/');
  assert.equal(getChainNodeHref('up-explore'), '/chain/?node=up-explore');
});

test('parses all specification URL paths accurately', () => {
  assert.deepEqual(parseRoute('/'), { kind: 'home', path: '/' });
  assert.deepEqual(parseRoute('/map/'), { kind: 'map', path: '/map/' });
  assert.deepEqual(parseRoute('/chain/'), { kind: 'chain', path: '/chain/' });
  assert.deepEqual(parseRoute('/route/jet/'), { kind: 'route', path: '/route/jet/', productId: 'jet' });
  assert.deepEqual(parseRoute('/unit/cdu/'), { kind: 'unit', path: '/unit/cdu/', unitId: 'cdu' });
  assert.deepEqual(parseRoute('/unit/cdu/inside/'), { kind: 'unit-inside', path: '/unit/cdu/inside/', unitId: 'cdu' });
  assert.deepEqual(parseRoute('/concept/distillation/'), {
    kind: 'concept',
    path: '/concept/distillation/',
    conceptId: 'distillation',
  });
  assert.deepEqual(parseRoute('/crude/'), { kind: 'crude', path: '/crude/' });
  assert.deepEqual(parseRoute('/scenarios/'), { kind: 'scenarios', path: '/scenarios/' });
  assert.deepEqual(parseRoute('/articles/'), { kind: 'articles', path: '/articles/' });
  assert.deepEqual(parseRoute('/glossary/'), { kind: 'glossary', path: '/glossary/' });
  assert.deepEqual(parseRoute('/about/'), { kind: 'about', path: '/about/' });
  assert.deepEqual(parseRoute('/unknown/path'), { kind: 'not-found', path: '/unknown/path/' });
});

test('parses and builds /map/ query state safely with graceful fallback on invalid parameters', () => {
  const products = new Set(['gasoline', 'jet', 'diesel']);
  const units = new Set(['cdu', 'fcc', 'blender']);

  assert.deepEqual(parseMapQueryState('?product=gasoline&unit=blender', products, units), {
    productId: 'gasoline',
    unitId: 'blender',
    hadInvalidProduct: false,
    hadInvalidUnit: false,
  });

  assert.deepEqual(parseMapQueryState('?product=unknown&unit=bad', products, units), {
    productId: null,
    unitId: null,
    hadInvalidProduct: true,
    hadInvalidUnit: true,
  });

  assert.equal(buildMapUrl({ productId: 'gasoline', unitId: 'blender' }), '/map/?product=gasoline&unit=blender');
  assert.equal(buildMapUrl({ productId: 'jet', unitId: null }), '/map/?product=jet');
  assert.equal(buildMapUrl({}), '/map/');
});

test('builds hierarchical breadcrumbs matching 全体 > 製品/装置 > 内部 and 全体 > バリューチェン > {要素}', () => {
  const labels = {
    l0: '全体',
    map: '製油所全体図',
    chain: 'バリューチェン',
    crude: '原油比較',
    scenarios: '制約・経済・シナリオ',
    articles: '記事・出典',
    glossary: '用語集',
    about: '使い方と限界',
    inside: '内部',
  };

  const crumbs = buildBreadcrumbs(parseRoute('/unit/cdu/inside/'), {
    unitName: '常圧蒸留装置',
    labels,
  });

  assert.deepEqual(
    crumbs.map((c) => c.label),
    ['全体', '製油所全体図', '常圧蒸留装置', '内部']
  );
  assert.equal(crumbs[3].current, true);

  const chainCrumbs = buildBreadcrumbs(parseRoute('/chain/'), {
    chainNodeName: '探鉱・開発',
    labels,
  });
  assert.deepEqual(
    chainCrumbs.map((c) => c.label),
    ['全体', 'バリューチェン', '探鉱・開発']
  );
  assert.equal(chainCrumbs[1].href, '/chain/');
  assert.equal(chainCrumbs[2].current, true);
});

test('parses and builds /crude/ query state safely with invalid-parameter and ordering guards', () => {
  const crudes = new Set(['wti-light', 'tapis', 'arab-light', 'arab-heavy']);
  const bounds = {
    gasEndC: 20,
    keroMin: 205,
    keroMax: 275,
    maxDieselC: 370,
    defaults: { naphthaEndC: 175, keroEndC: 240, dieselEndC: 370 },
  };

  assert.deepEqual(
    parseCrudeQueryState('?crude=arab-heavy&mode=distillation&naphtha=165&kero=250&diesel=355&learn=1', crudes, bounds),
    {
      crudeId: 'arab-heavy',
      compareCrudeId: null,
      mode: 'distillation',
      naphthaEndC: 165,
      keroEndC: 250,
      dieselEndC: 355,
      learn: true,
      hadInvalidParam: false,
    }
  );

  const invalid = parseCrudeQueryState('?crude=unknown&mode=bad&naphtha=250&kero=240', crudes, bounds);
  assert.equal(invalid.crudeId, null);
  assert.equal(invalid.mode, null);
  assert.equal(invalid.naphthaEndC, null);
  assert.equal(invalid.hadInvalidParam, true);

  assert.equal(
    buildCrudeUrl({
      crudeId: 'arab-heavy',
      mode: 'distillation',
      naphthaEndC: 175,
      keroEndC: 240,
      dieselEndC: 370,
      defaults: bounds.defaults,
    }),
    '/crude/?crude=arab-heavy&mode=distillation'
  );
  assert.equal(buildCrudeUrl({ defaults: bounds.defaults }), '/crude/');
});

