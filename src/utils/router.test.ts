import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBreadcrumbs, normalizePathname, parseRoute } from './router';

test('normalizes paths with trailing slash without hash routing', () => {
  assert.equal(normalizePathname('/'), '/');
  assert.equal(normalizePathname('/map'), '/map/');
  assert.equal(normalizePathname('/route/jet'), '/route/jet/');
  assert.equal(normalizePathname('/unit/cdu/inside?foo=1'), '/unit/cdu/inside/');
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
  assert.deepEqual(parseRoute('/articles/'), { kind: 'articles', path: '/articles/' });
  assert.deepEqual(parseRoute('/glossary/'), { kind: 'glossary', path: '/glossary/' });
  assert.deepEqual(parseRoute('/unknown/path'), { kind: 'not-found', path: '/unknown/path/' });
});

test('builds hierarchical breadcrumbs matching 全体 > 製品/装置 > 内部 > 原理', () => {
  const labels = {
    l0: '全体',
    map: '製油所全体図',
    chain: 'バリューチェン',
    crude: '原油比較',
    articles: '記事・出典',
    glossary: '用語集',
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
});
