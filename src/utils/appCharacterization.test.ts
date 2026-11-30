import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { parseRoute } from './router';

test('characterization: key routes render expected headings, badges, links, and R1 disclaimer in ja and en', async () => {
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

    const renderPage = (
      url: string,
      lang: 'ja' | 'en',
      opts: { search?: string; selectedMapUnitId?: string | null } = {}
    ): string => {
      const route = parseRoute(url);
      const selectedChainNodeId =
        opts.search && opts.search.startsWith('?node=')
          ? opts.search.slice('?node='.length)
          : null;

      const ctx = {
        lang,
        engineerMode: true,
        selectedCrude: defaultCrude,
        keroEndPoint: defaultKnob.range.default,
        selectedMapUnitId: opts.selectedMapUnitId ?? null,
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
            lang,
            currentPath: route.path,
            breadcrumbs: [{ label: lang === 'ja' ? '全体' : 'Overview', href: '/', current: true }],
            onNavigate: () => {},
            onOpenSettings: () => {},
          }),
          React.createElement(CanvasStage, {
            route,
            lang,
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
            selectedMapUnitId: opts.selectedMapUnitId ?? null,
            onSelectMapUnitId: () => {},
            selectedChainNodeId,
            onOpenInspector: () => {},
            reduceMotion: false,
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
          }),
          React.createElement(Footer, {
            lang,
            onNavigate: () => {},
          })
        )
      );

      return renderToStaticMarkup(element);
    };

    // 1. Home (/)
    const homeJa = renderPage('/', 'ja', { selectedMapUnitId: 'cdu' });
    assert.ok(homeJa.includes('製油所・石油産業 インタラクティブ学習サイト'));
    assert.ok(homeJa.includes('典型（製油所により構成は異なります）'));
    assert.ok(homeJa.includes('/route/jet/'));
    assert.ok(homeJa.includes('教育目的の概念モデルです。設計・運転の判断には使用できません。'));

    const homeEn = renderPage('/', 'en', { selectedMapUnitId: 'cdu' });
    assert.ok(homeEn.includes('Oil Refinery &amp; Petroleum Learning Explorer'));
    assert.ok(homeEn.includes('This is an educational conceptual model and must not be used for design or operational decisions.'));

    // 2. Route (/route/jet/)
    const jetJa = renderPage('/route/jet/', 'ja');
    assert.ok(jetJa.includes('ジェット燃料'));
    assert.ok(jetJa.includes('/unit/cdu/'));
    assert.ok(jetJa.includes('Tier2: 概念ベンチマーク値'));
    assert.ok(jetJa.includes('ドラフト（確認中）'));

    // 3. Unit (/unit/cdu/) & Inside (/unit/cdu/inside/)
    const cduJa = renderPage('/unit/cdu/', 'ja');
    assert.ok(cduJa.includes('常圧蒸留装置'));
    assert.ok(cduJa.includes('/unit/cdu/inside/'));
    assert.ok(cduJa.includes('/concept/distillation/'));

    const cduInsideJa = renderPage('/unit/cdu/inside/', 'ja');
    assert.ok(cduInsideJa.includes('/concept/flashing/'));
    assert.ok(cduInsideJa.includes('CDU'));

    // 4. Chain (/chain/?node=up-explore)
    const chainJa = renderPage('/chain/', 'ja', { search: '?node=up-explore' });
    assert.ok(chainJa.includes('探鉱・開発'));

    // 5. Crude Compare (/crude/)
    const crudeJa = renderPage('/crude/', 'ja');
    assert.ok(crudeJa.includes('WTI Light'));
    assert.ok(crudeJa.includes('Arabian Heavy'));
    assert.ok(crudeJa.includes('出典未確認'));

    const crudeEn = renderPage('/crude/', 'en');
    assert.ok(crudeEn.includes('Source Unverified'));

    // 6. Articles (/articles/) & Glossary (/glossary/)
    const articlesJa = renderPage('/articles/', 'ja');
    assert.ok(articlesJa.includes('noteで読む'));
    assert.ok(articlesJa.includes('references.yaml'));

    const glossaryJa = renderPage('/glossary/', 'ja');
    assert.ok(glossaryJa.includes('用語集'));
  } finally {
    await vite.close();
  }
});
