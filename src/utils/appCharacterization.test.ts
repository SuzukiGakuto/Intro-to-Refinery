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
      { MobileNavMenu },
      { CanvasStage },
      { Footer },
      { ExplanationPanel },
      { MobileBottomSheet },
      { SettingsModal },
      { GuidedTourWorkspace },
      { MobileUnitInspectorCard },
      { calculateFractionYields },
      dataMod,
    ] = await Promise.all([
      vite.ssrLoadModule('/src/context/ContentContext.tsx'),
      vite.ssrLoadModule('/src/components/Header.tsx'),
      vite.ssrLoadModule('/src/components/MobileNavMenu.tsx'),
      vite.ssrLoadModule('/src/components/CanvasStage.tsx'),
      vite.ssrLoadModule('/src/components/Footer.tsx'),
      vite.ssrLoadModule('/src/components/ExplanationPanel.tsx'),
      vite.ssrLoadModule('/src/components/MobileBottomSheet.tsx'),
      vite.ssrLoadModule('/src/components/SettingsModal.tsx'),
      vite.ssrLoadModule('/src/components/home/GuidedTourWorkspace.tsx'),
      vite.ssrLoadModule('/src/components/views/MobileUnitInspectorCard.tsx'),
      vite.ssrLoadModule('/src/utils/model.ts'),
      vite.ssrLoadModule('/src/data/index.ts'),
    ]);

    const defaultCrude = dataMod.crudes[0];
    const defaultKnob = dataMod.knobs[0];
    const yields = calculateFractionYields(defaultCrude, defaultKnob.range.default, defaultKnob);

    const renderPage = (
      url: string,
      lang: 'ja' | 'en',
      opts: {
        search?: string;
        selectedMapUnitId?: string | null;
        activeMapProductId?: string | null;
        hadInvalidMapQuery?: boolean;
      } = {}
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
        activeMapProductId: opts.activeMapProductId ?? null,
        showQcBranch: true,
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
            activeMapProductId: opts.activeMapProductId ?? null,
            hadInvalidMapQuery: opts.hadInvalidMapQuery ?? false,
            onSelectMapProduct: () => {},
            onClearMapUnit: () => {},
            onResetMapSelection: () => {},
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
            lang,
            onNavigate: () => {},
          })
        )
      );

      return renderToStaticMarkup(element);
    };

    // 1. Redesigned Home (/) & 6-Step Guided Tour
    const homeJa = renderPage('/', 'ja', { selectedMapUnitId: 'cdu' });
    assert.ok(homeJa.includes('製油所・石油産業 インタラクティブ学習サイト'));
    assert.ok(homeJa.includes('原油はどうやって、ガソリンやジェット燃料になるのか？'));
    assert.ok(homeJa.includes('3分で製油所を探検する'));
    assert.ok(homeJa.includes('製油所の全体図を見る'));
    assert.ok(homeJa.includes('典型（製油所により構成は異なります）'));
    assert.ok(homeJa.includes('A. 製品から学ぶ'));
    assert.ok(homeJa.includes('B. 装置から学ぶ'));
    assert.ok(homeJa.includes('C. 製油所全体を見る'));
    assert.ok(homeJa.includes('D. 用語・原理を学ぶ'));
    assert.ok(homeJa.includes('/route/jet/'));
    assert.ok(homeJa.includes('/unit/cdu/'));
    assert.ok(homeJa.includes('/map/'));
    assert.ok(homeJa.includes('/chain/'));
    assert.ok(homeJa.includes('/crude/'));
    assert.ok(homeJa.includes('/concept/distillation/'));
    assert.ok(homeJa.includes('/unit/cdu/inside/'));
    assert.ok(homeJa.includes('/glossary/'));
    assert.ok(homeJa.includes(dataMod.publication.author.ja));
    assert.ok(homeJa.includes(dataMod.publication.url));
    assert.ok(homeJa.includes('href="/about/"'));
    assert.ok(homeJa.includes('href="/articles/"'));
    assert.ok(homeJa.includes('教育目的の概念モデルです。設計・運転の判断には使用できません。'));

    const homeEn = renderPage('/', 'en', { selectedMapUnitId: 'cdu' });
    assert.ok(homeEn.includes('Oil Refinery &amp; Petroleum Learning Explorer'));
    assert.ok(homeEn.includes('How Does Crude Oil Become Gasoline and Jet Fuel?'));
    assert.ok(homeEn.includes('Explore the Refinery in 3 Minutes'));
    assert.ok(homeEn.includes('A. Learn by Product'));
    assert.ok(homeEn.includes('D. Concepts &amp; Terminology'));
    assert.ok(homeEn.includes(dataMod.publication.author.en));
    assert.ok(homeEn.includes('This is an educational conceptual model and must not be used for design or operational decisions.'));

    const tourStep1Html = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(GuidedTourWorkspace, {
          lang: 'ja',
          isWideScreen: true,
          stepIndex: 0,
          selectedMapUnitId: null,
          affectedNodes: new Set(),
          yields,
          keroEndPoint: defaultKnob.range.default,
          showQcBranch: true,
          onToggleQcBranch: () => {},
          onSelectMapUnitId: () => {},
          onSelectStep: () => {},
          onRestart: () => {},
          onSkip: () => {},
          onNavigate: () => {},
        })
      )
    );
    assert.ok(tourStep1Html.includes('製油所は、原油をさまざまな石油製品に変える場所'));
    assert.ok(tourStep1Html.includes('role="progressbar"'));
    assert.ok(tourStep1Html.includes('ツアーをスキップ'));
    assert.ok(tourStep1Html.includes('id="arrow-backbone"'));

    const tourStep6Html = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(GuidedTourWorkspace, {
          lang: 'ja',
          isWideScreen: false,
          stepIndex: 5,
          selectedMapUnitId: null,
          affectedNodes: new Set(),
          yields,
          keroEndPoint: defaultKnob.range.default,
          showQcBranch: true,
          onToggleQcBranch: () => {},
          onSelectMapUnitId: () => {},
          onSelectStep: () => {},
          onRestart: () => {},
          onSkip: () => {},
          onNavigate: () => {},
        })
      )
    );
    assert.ok(tourStep6Html.includes('イントロツアー完了'));
    assert.ok(tourStep6Html.includes('製油所の全体図を見てみよう'));
    assert.ok(tourStep6Html.includes('href="/map/"'));
    assert.ok(tourStep6Html.includes('最初からやり直す'));

    // 1b. Refinery Map (/map/) — product explorer, process zones, zoom controls & connectivity
    const mapJa = renderPage('/map/', 'ja', { selectedMapUnitId: 'cdu' });
    assert.ok(mapJa.includes('製油所全体図'));
    assert.ok(mapJa.includes('/route/jet/'));
    assert.ok(mapJa.includes('data-testid="map-product-explorer-bar"'));
    assert.ok(mapJa.includes('data-testid="map-viewport-controls"'));
    assert.ok(mapJa.includes('data-testid="map-section-zones"'));
    assert.ok(mapJa.includes('上流の装置を見る'));
    assert.ok(mapJa.includes('下流の装置を見る'));
    assert.ok(mapJa.includes('この装置を通る製品（関連経路）'));

    const mapGasolineBlenderJa = renderPage('/map/', 'ja', {
      activeMapProductId: 'gasoline',
      selectedMapUnitId: 'blender',
    });
    assert.ok(mapGasolineBlenderJa.includes('data-testid="map-product-journey"'));
    assert.ok(mapGasolineBlenderJa.includes('data-testid="map-converging-branches"'));
    assert.ok(mapGasolineBlenderJa.includes('選択中の製品における役割'));
    assert.ok(mapGasolineBlenderJa.includes('data-nav-upstream="fcc"'));
    assert.ok(mapGasolineBlenderJa.includes('data-nav-upstream="reformer"'));

    const mapInvalidQueryEn = renderPage('/map/', 'en', {
      hadInvalidMapQuery: true,
    });
    assert.ok(mapInvalidQueryEn.includes('data-testid="map-product-explorer-bar"'));
    assert.ok(
      mapInvalidQueryEn.includes(dataMod.i18nByLang.en.ui.map_explorer.invalid_query_notice)
    );

    const mobileInspectorJa = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(MobileUnitInspectorCard, {
          lang: 'ja',
          unitId: 'blender',
          activePathway: null,
          showQcBranch: true,
          onSelectUnit: () => {},
          onSelectProduct: () => {},
          onBackToJourney: () => {},
          onNavigate: () => {},
        })
      )
    );
    assert.ok(mobileInspectorJa.includes('data-testid="mobile-unit-inspector"'));
    assert.ok(mobileInspectorJa.includes('製品経路一覧に戻る'));
    assert.ok(mobileInspectorJa.includes('上流の装置を見る'));
    assert.ok(mobileInspectorJa.includes('下流の装置を見る'));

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

    // 5. Crude Compare (/crude/) — no longer embeds Constraints/Economics/Scenarios
    const crudeJa = renderPage('/crude/', 'ja');
    assert.ok(crudeJa.includes('WTI Light'));
    assert.ok(crudeJa.includes('Arabian Heavy'));
    assert.ok(crudeJa.includes('出典未確認'));
    assert.ok(crudeJa.includes('data-testid="yield-sankey-svg"'));
    assert.equal(crudeJa.includes('min-w-[660px]'), false);
    assert.equal(crudeJa.includes('制約スイッチ (F-09)'), false);
    assert.equal(crudeJa.includes('経済性タイル (F-10)'), false);
    assert.equal(crudeJa.includes('ニュースシナリオ (F-13)'), false);

    const crudeEn = renderPage('/crude/', 'en');
    assert.ok(crudeEn.includes('Source Unverified'));
    assert.equal(crudeEn.includes('Constraints (F-09)'), false);

    // 5b. Dedicated Constraints, Economics & Scenarios (/scenarios/)
    const scenariosJa = renderPage('/scenarios/', 'ja');
    assert.ok(scenariosJa.includes('制約・経済・シナリオ'));
    assert.ok(scenariosJa.includes('制約スイッチ (F-09)'));
    assert.ok(scenariosJa.includes('経済性タイル (F-10)'));
    assert.ok(scenariosJa.includes('ニュースシナリオ (F-13)'));
    assert.ok(scenariosJa.includes('id="econ-spread-slider"'));
    assert.ok(scenariosJa.includes('href="/scenarios/"'));

    const scenariosEn = renderPage('/scenarios/', 'en');
    assert.ok(scenariosEn.includes('Constraints &amp; Scenarios'));
    assert.ok(scenariosEn.includes('Constraints (F-09)'));
    assert.ok(scenariosEn.includes('Economics (F-10)'));
    assert.ok(scenariosEn.includes('Scenarios (F-13)'));

    // 6. Articles (/articles/), Glossary (/glossary/), & About (/about/)
    const articlesJa = renderPage('/articles/', 'ja');
    assert.ok(articlesJa.includes('noteで読む'));
    assert.ok(!articlesJa.includes('準備中（Day 4）'));
    assert.ok(!articlesJa.includes('準備中（Day 5）'));
    assert.ok(!articlesJa.includes('準備中（Day 6）'));
    assert.ok(!articlesJa.includes('準備中（Day 7）'));
    assert.ok(articlesJa.includes('準備中（Day 8）'));
    assert.ok(articlesJa.includes('真空にすると、なぜ「低い温度」で分けられる？'));
    assert.ok(articlesJa.includes('なぜ水素と触媒で「磨く」のか？'));
    assert.ok(articlesJa.includes('アスファルトと重油がどう生まれるのか'));
    assert.ok(articlesJa.includes('潤滑油（Lubricant）と基油（Base Oil）'));
    const day6Article = dataMod.articles.find((a: { id: string }) => a.id === 'a-day6');
    const day7Article = dataMod.articles.find((a: { id: string }) => a.id === 'a-day7');
    assert.ok(day6Article?.url && articlesJa.includes(day6Article.url));
    assert.ok(day7Article?.url && articlesJa.includes(day7Article.url));
    assert.ok(articlesJa.includes('references.yaml'));

    const glossaryJa = renderPage('/glossary/', 'ja');
    assert.ok(glossaryJa.includes('用語集'));

    const aboutJa = renderPage('/about/', 'ja');
    assert.ok(aboutJa.includes('このサイトの使い方と限界'));
    assert.ok(aboutJa.includes('refinery-edu-prefs-v1'));
    assert.ok(aboutJa.includes('出典未確認'));

    const aboutEn = renderPage('/about/', 'en');
    assert.ok(aboutEn.includes('How to Use This Site &amp; Its Limitations'));
    assert.ok(aboutEn.includes('refinery-edu-prefs-v1'));

    // 7. Guide Panel docked vs overlay mode & panel width clamping
    const appStateMod = await vite.ssrLoadModule('/src/utils/appState.ts');
    assert.equal(appStateMod.clampPanelWidth(200), appStateMod.MIN_PANEL_WIDTH);
    assert.equal(appStateMod.clampPanelWidth(900), appStateMod.MAX_PANEL_WIDTH);
    assert.equal(appStateMod.clampPanelWidth(600, 900), 460);
    assert.equal(appStateMod.clampPanelWidth(Number.NaN), appStateMod.DEFAULT_PANEL_WIDTH);

    const ctxDockTest = {
      lang: 'ja' as const,
      engineerMode: false,
      selectedCrude: defaultCrude,
      keroEndPoint: defaultKnob.range.default,
      selectedMapUnitId: 'cdu',
      routeStepIndex: 0,
      onChangeRouteStep: () => {},
      onNavigate: () => {},
    };

    const overlayHtml = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(ExplanationPanel, {
          open: true,
          onClose: () => {},
          route: parseRoute('/map/'),
          ctx: ctxDockTest,
          docked: false,
          onToggleDocked: () => {},
        })
      )
    );
    assert.ok(overlayHtml.includes('data-panel-mode="overlay"'));
    assert.ok(overlayHtml.includes('aria-modal="true"'));
    assert.ok(overlayHtml.includes('bg-slate-950/35'));
    assert.ok(overlayHtml.includes('右側に固定'));

    const dockedHtml = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(ExplanationPanel, {
          open: true,
          onClose: () => {},
          route: parseRoute('/map/'),
          ctx: ctxDockTest,
          docked: true,
          onToggleDocked: () => {},
          widthPx: 460,
          onChangeWidth: () => {},
        })
      )
    );
    assert.ok(dockedHtml.includes('data-panel-mode="docked"'));
    assert.equal(dockedHtml.includes('aria-modal="true"'), false);
    assert.equal(dockedHtml.includes('bg-slate-950/35'), false);
    assert.ok(dockedHtml.includes('role="separator"'));
    assert.ok(dockedHtml.includes('aria-valuenow="460"'));
    assert.ok(dockedHtml.includes('固定を解除'));

    // 8. Process diagram arrows are consistent (markerUnits="userSpaceOnUse", uniform stroke-width="2")
    assert.ok(mapJa.includes('markerUnits="userSpaceOnUse"'));
    assert.ok(mapJa.includes('id="arrow-backbone"'));
    assert.equal(mapJa.includes('markerWidth="4.8"'), false);
    assert.equal(mapJa.includes('markerWidth="5.5"'), false);

    // 9. SettingsModal omits Reduce Motion toggle in both ja and en
    const settingsJa = renderToStaticMarkup(
      React.createElement(SettingsModal, {
        open: true,
        lang: 'ja',
        onChangeLang: () => {},
        engineerMode: false,
        onToggleEngineerMode: () => {},
        prefs: { largeText: false, darkMode: false },
        onChange: () => {},
        onClose: () => {},
      })
    );
    assert.equal(settingsJa.includes('動きを減らす'), false);

    const settingsEn = renderToStaticMarkup(
      React.createElement(SettingsModal, {
        open: true,
        lang: 'en',
        onChangeLang: () => {},
        engineerMode: false,
        onToggleEngineerMode: () => {},
        prefs: { largeText: false, darkMode: false },
        onChange: () => {},
        onClose: () => {},
      })
    );
    assert.equal(settingsEn.includes('Reduce Motion'), false);

    // 10. Smartphone navigation: Header has hamburger toggle, MobileBottomSheet has Guide Panel + Display Settings without study menu tab, MobileNavMenu renders study links
    assert.ok(homeJa.includes('aria-controls="mobile-nav-drawer"'));
    assert.ok(homeJa.includes('メニューを開く'));
    assert.equal(homeJa.includes('メニュー・製品'), false);
    assert.equal(homeEn.includes('Menu &amp; Products'), false);

    const mobileSheetJa = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(MobileBottomSheet, {
          route: parseRoute('/chain/'),
          ctx: ctxDockTest,
          onOpenSettings: () => {},
        })
      )
    );
    assert.ok(mobileSheetJa.includes('解説パネル'));
    assert.ok(mobileSheetJa.includes('aria-label="表示設定"'));
    assert.equal(mobileSheetJa.includes('/chain/'), false);

    const mobileDrawerJa = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(MobileNavMenu, {
          open: true,
          lang: 'ja',
          currentPath: '/chain/',
          route: parseRoute('/chain/'),
          onNavigate: () => {},
          onClose: () => {},
        })
      )
    );
    assert.ok(mobileDrawerJa.includes('id="mobile-nav-drawer"'));
    assert.ok(mobileDrawerJa.includes('学習メニュー'));
    assert.ok(mobileDrawerJa.includes('/chain/'));
    assert.ok(mobileDrawerJa.includes('/crude/'));
    assert.ok(mobileDrawerJa.includes('/scenarios/'));
    assert.ok(mobileDrawerJa.includes('aria-current="page"'));
    assert.ok(mobileDrawerJa.includes('/route/jet/'));

    // 11. Phase 3A: Provenance blocks, explicit unknown crude assay properties, test methods, and 5/4 classification taxonomy
    assert.ok(crudeJa.includes('data-testid="data-provenance-block"'));
    assert.ok(crudeJa.includes('概念説明用イラストモデル'));
    assert.ok(crudeJa.includes('未取得・不明'));
    assert.ok(crudeJa.includes('Conceptual TBP'));
    assert.ok(crudeEn.includes('Unknown / Not Acquired'));

    assert.ok(jetJa.includes('Jet A-1 (Civil Aviation)'));
    assert.ok(jetJa.includes('ASTM D2386 / D5972 / D7153 / JIS K 2276'));
    assert.ok(jetJa.includes('出典に基づく実測・規格値'));

    assert.ok(scenariosJa.includes('data-testid="data-provenance-block"'));
    assert.ok(aboutJa.includes('5段階の根拠分類'));
    assert.ok(aboutJa.includes('4段階のモデル計算区分'));
    assert.ok(aboutEn.includes('5-Tier Evidence Classification'));
    assert.ok(articlesJa.includes('JIS K 2207'));
    assert.ok(articlesJa.includes('API 1509 Annex E'));

    // 12. Phase 3B: Crude Assay Explorer, Distillation Curve, Cut Controls, Guided CDU Learning, & Limitations
    assert.ok(crudeJa.includes('data-testid="model-assumptions-block"'));
    assert.ok(crudeJa.includes('蒸留曲線・カット調整'));
    assert.ok(crudeJa.includes('CDUカット点の学び方ガイドを開く'));
    assert.ok(crudeEn.includes('Distillation &amp; Cuts'));

    const [
      { CrudeCompareView },
      { CrudeComparisonPanel },
    ] = await Promise.all([
      vite.ssrLoadModule('/src/components/CrudeCompareView.tsx'),
      vite.ssrLoadModule('/src/components/crude/CrudeComparisonPanel.tsx'),
    ]);
    const distExplorerJa = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(CrudeCompareView, {
          lang: 'ja',
          selectedCrude: defaultCrude,
          keroEndPoint: defaultKnob.range.default,
          onSelectCrude: () => {},
          onNavigate: () => {},
          crudeExplorer: {
            compareCrudeId: 'arab-heavy',
            crudeMode: 'distillation',
            cutBoundaries: { gasEndC: 20, naphthaEndC: 175, keroEndC: 240, dieselEndC: 370 },
            learnOpen: true,
            hadInvalidCrudeQuery: false,
            handleSelectCompareCrude: () => {},
            handleChangeCrudeMode: () => {},
            handleChangeCutBoundaries: () => {},
            handleToggleLearn: () => {},
            handleResetCuts: () => {},
          },
        })
      )
    );
    assert.ok(distExplorerJa.includes('data-testid="distillation-curve-svg"'));
    assert.ok(distExplorerJa.includes('data-testid="fraction-distribution-bar"'));
    assert.ok(distExplorerJa.includes('data-testid="cdu-learning-guide"'));
    assert.ok(distExplorerJa.includes('累積歩留まり (wt%)'));

    const volCrude = structuredClone(dataMod.crudes.find((c: { id: string }) => c.id === 'arab-heavy'));
    volCrude.provenance.basis = 'vol%';
    const blockedCompareHtml = renderToStaticMarkup(
      React.createElement(
        ContentProvider,
        null,
        React.createElement(CrudeComparisonPanel, {
          lang: 'en',
          primaryCrude: defaultCrude,
          compareCrude: volCrude,
          knob: defaultKnob,
          boundaries: { gasEndC: 20, naphthaEndC: 175, keroEndC: 240, dieselEndC: 370 },
          onSelectPrimary: () => {},
          onSelectCompare: () => {},
        })
      )
    );
    assert.ok(blockedCompareHtml.includes('data-testid="compare-incompatible-banner"'));
    assert.equal(blockedCompareHtml.includes('data-testid="distillation-curve-svg"'), false);
  } finally {
    await vite.close();
  }
});
