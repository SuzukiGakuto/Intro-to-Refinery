import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { loadDatasetFromDir } from '../../scripts/validate-data';
import {
  extractHrefsFromHtml,
  type LinkViolation,
  scanSourceForBadLinks,
  validateLinkHref,
} from './linkAudit';
import { DEFAULT_L0_NODE_IDS, getChainNodeHref, parseRoute } from './router';

test('static source audit detects zero missing-leading-slash or duplicated links in src/', () => {
  const srcDir = path.resolve(process.cwd(), 'src');
  const violations = scanSourceForBadLinks(srcDir);
  assert.deepEqual(violations, []);
});

test('validateLinkHref catches missing leading slash, duplicate segments, and L0 /unit/ links', () => {
  assert.ok(validateLinkHref('route/lube/', 'test'));
  assert.ok(validateLinkHref('unit/sru/', 'test'));
  assert.ok(validateLinkHref('map/', 'test'));
  assert.ok(validateLinkHref('/route/lube/lube/', 'test'));
  assert.ok(validateLinkHref('/unit/sru/sru/', 'test'));
  assert.ok(validateLinkHref('/map/map/', 'test'));
  assert.ok(validateLinkHref('/unit/down-distribution/', 'test', DEFAULT_L0_NODE_IDS));

  assert.equal(validateLinkHref('/', 'test'), null);
  assert.equal(validateLinkHref('/map/', 'test'), null);
  assert.equal(validateLinkHref('/route/lube/', 'test'), null);
  assert.equal(validateLinkHref('/unit/sru/', 'test'), null);
  assert.equal(validateLinkHref('/unit/cdu/inside/', 'test'), null);
  assert.equal(validateLinkHref('/chain/?node=down-distribution', 'test'), null);
  assert.equal(validateLinkHref('#main-content', 'test'), null);
  assert.equal(validateLinkHref('https://example.com/', 'test'), null);
});

test('rendered page crawl scans every route and finds zero relative or duplicated links', async () => {
  const dataset = loadDatasetFromDir(path.resolve(process.cwd(), 'data'));
  const l0Ids = new Set(dataset.nodes.filter((n) => n.layer === 'L0').map((n) => n.id));
  const l1Ids = dataset.nodes.filter((n) => n.layer === 'L1').map((n) => n.id);

  const pagesToCrawl: Array<{ url: string; search?: string }> = [
    { url: '/' },
    { url: '/map/' },
    { url: '/chain/' },
    { url: '/crude/' },
    { url: '/scenarios/' },
    { url: '/articles/' },
    { url: '/glossary/' },
    { url: '/about/' },
    ...dataset.nodes
      .filter((n) => n.layer === 'L0' && n.id !== 'down-refinery')
      .map((n) => ({ url: '/chain/', search: `?node=${n.id}` })),
    ...dataset.products.map((p) => ({ url: `/route/${p.id}/` })),
    ...l1Ids.map((id) => ({ url: `/unit/${id}/` })),
    ...l1Ids.map((id) => ({ url: `/unit/${id}/inside/` })),
    ...dataset.concepts.map((c) => ({ url: `/concept/${c.id}/` })),
  ];

  const vite = await createServer({
    root: process.cwd(),
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const [
      { ContentProvider },
      { Header },
      { CanvasStage },
      { Footer },
      { ExplanationPanel },
      { MobileBottomSheet },
      { calculateFractionYields },
      dataMod,
    ] = await Promise.all([
      vite.ssrLoadModule('/src/context/ContentContext.tsx'),
      vite.ssrLoadModule('/src/components/Header.tsx'),
      vite.ssrLoadModule('/src/components/CanvasStage.tsx'),
      vite.ssrLoadModule('/src/components/Footer.tsx'),
      vite.ssrLoadModule('/src/components/ExplanationPanel.tsx'),
      vite.ssrLoadModule('/src/components/MobileBottomSheet.tsx'),
      vite.ssrLoadModule('/src/utils/model.ts'),
      vite.ssrLoadModule('/src/data/index.ts'),
    ]);

    const defaultCrude = dataMod.crudes[0];
    const defaultKnob = dataMod.knobs[0];
    const yields = calculateFractionYields(defaultCrude, defaultKnob.range.default, defaultKnob);

    let totalLinksScanned = 0;
    const violations: LinkViolation[] = [];

    for (const page of pagesToCrawl) {
      const route = parseRoute(page.url);
      const selectedChainNodeId =
        page.search && page.search.startsWith('?node=')
          ? page.search.slice('?node='.length)
          : null;
      const fullLabel = `${page.url}${page.search ?? ''}`;

      const ctx = {
        lang: 'ja' as const,
        engineerMode: true,
        selectedCrude: defaultCrude,
        keroEndPoint: defaultKnob.range.default,
        selectedMapUnitId: route.kind === 'map' || route.kind === 'home' ? 'cdu' : null,
        routeStepIndex: 0,
        onChangeRouteStep: () => {},
        onNavigate: () => {},
      };

      const element = React.createElement(
        ContentProvider,
        null,
        React.createElement(
          'div',
          null,
          React.createElement(Header, {
            lang: 'ja',
            currentPath: route.path,
            breadcrumbs: [{ label: '全体', href: '/', current: true }],
            onNavigate: () => {},
            onOpenSettings: () => {},
          }),
          React.createElement(CanvasStage, {
            route,
            lang: 'ja',
            onChangeLang: () => {},
            engineerMode: true,
            onToggleEngineerMode: () => {},
            selectedCrude: defaultCrude,
            onSelectCrude: () => {},
            keroEndPoint: defaultKnob.range.default,
            onChangeKeroEndPoint: () => {},
            yields,
            activeConstraints: [],
            onToggleConstraint: () => {},
            econSpread: dataMod.economics.slider.default,
            onChangeEconSpread: () => {},
            activeScenarioId: null,
            onSelectScenario: () => {},
            routeStepIndex: 0,
            onChangeRouteStep: () => {},
            selectedMapUnitId: null,
            onSelectMapUnitId: () => {},
            selectedChainNodeId,
            onOpenInspector: () => {},
            showQcBranch: true,
            onToggleQcBranch: () => {},
            onNavigate: () => {},
          }),
          React.createElement(ExplanationPanel, {
            open: true,
            onClose: () => {},
            route,
            ctx,
          }),
          React.createElement(MobileBottomSheet, {
            route,
            ctx,
            onOpenSettings: () => {},
          }),
          React.createElement(Footer, {
            lang: 'ja',
            onNavigate: () => {},
          })
        )
      );

      const html = renderToStaticMarkup(element);
      const hrefs = extractHrefsFromHtml(html);
      assert.ok(hrefs.length > 0, `Expected rendered links on ${fullLabel}`);
      totalLinksScanned += hrefs.length;

      for (const href of hrefs) {
        const violation = validateLinkHref(href, fullLabel, l0Ids);
        if (violation) violations.push(violation);
      }

      // Also verify L0 chain link helper resolves cleanly
      for (const l0Id of l0Ids) {
        const l0Href = getChainNodeHref(l0Id);
        assert.equal(validateLinkHref(l0Href, `getChainNodeHref(${l0Id})`, l0Ids), null);
      }
    }

    assert.ok(totalLinksScanned > 500, `Expected >500 rendered links across all pages, got ${totalLinksScanned}`);
    assert.deepEqual(violations, []);
  } finally {
    await vite.close();
  }
});
