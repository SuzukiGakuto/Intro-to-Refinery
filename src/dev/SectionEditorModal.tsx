/**
 * Dev-only section editor modal (intentionally kept unsplit inside src/dev/).
 * Production builds exclude src/dev/ via import.meta.env.DEV and Vite stripDevEditorModules().
 */
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import { type SectionEditorTab, useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import type { Lang, PageSectionId, UnitDetailSectionKey } from '../types/data';
import {
  DEFAULT_SECTION_ORDER,
  DEFAULT_UNIT_SECTION_ORDER,
  DEFAULT_UNIT_SECTION_TITLES,
  reorderSections,
  updateConceptOverride,
  updateProductOverride,
  updateSectionOverride,
} from './editorContent';

const PAGE_SECTION_LABELS: Record<PageSectionId, { ja: string; en: string }> = {
  hero: { ja: 'トップ紹介セクション（Hero）', en: 'Hero Intro Section' },
  map: { ja: 'プロセス全体図セクション', en: 'Refinery Process Map Section' },
  toolbar: { ja: '原油・運転条件コントロールセクション', en: 'Crude & Cut-Point Simulation Section' },
};

export function SectionEditorModal({ lang }: { lang: Lang }) {
  const {
    catalog,
    overrides,
    saveOverrides,
    saving,
    sectionEditor,
    closeSectionEditor,
  } = useContent();

  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  const [tab, setTab] = useState<SectionEditorTab>('sections');

  // Page section drafts
  const [sectionOrder, setSectionOrder] = useState<PageSectionId[]>(DEFAULT_SECTION_ORDER);
  const [heroTitleJa, setHeroTitleJa] = useState('');
  const [heroDescJa, setHeroDescJa] = useState('');
  const [heroVisible, setHeroVisible] = useState(true);
  const [mapTitleJa, setMapTitleJa] = useState('');
  const [mapDescJa, setMapDescJa] = useState('');
  const [mapVisible, setMapVisible] = useState(true);
  const [toolbarVisible, setToolbarVisible] = useState(true);

  // Product route drafts
  const [selectedProductId, setSelectedProductId] = useState('jet');
  const [prodNameJa, setProdNameJa] = useState('');
  const [prodNoteJa, setProdNoteJa] = useState('');
  const [prodRoute, setProdRoute] = useState<string[]>([]);
  const [addStepUnitId, setAddStepUnitId] = useState('');

  // Unit detail section order & titles
  const [unitSecOrder, setUnitSecOrder] = useState<UnitDetailSectionKey[]>(DEFAULT_UNIT_SECTION_ORDER);
  const [unitSecTitles, setUnitSecTitles] = useState<Record<UnitDetailSectionKey, string>>({
    why_needed: DEFAULT_UNIT_SECTION_TITLES.why_needed.ja,
    control_points: DEFAULT_UNIT_SECTION_TITLES.control_points.ja,
    troubles: DEFAULT_UNIT_SECTION_TITLES.troubles.ja,
    economics_constraint: DEFAULT_UNIT_SECTION_TITLES.economics_constraint.ja,
    engineer_note: DEFAULT_UNIT_SECTION_TITLES.engineer_note.ja,
  });

  // Concept L3 drafts
  const [selectedConceptId, setSelectedConceptId] = useState('distillation');
  const [conceptNameJa, setConceptNameJa] = useState('');
  const [conceptSummaryJa, setConceptSummaryJa] = useState('');
  const [conceptMechanismJa, setConceptMechanismJa] = useState('');
  const [conceptKeyJa, setConceptKeyJa] = useState('');

  useEffect(() => {
    if (!sectionEditor.open) return;
    setTab(sectionEditor.tab);

    setSectionOrder(catalog.sectionOrder);
    setHeroTitleJa(catalog.sections.hero?.title?.ja ?? t.site.title);
    setHeroDescJa(
      catalog.sections.hero?.description?.ja ??
        '原油が蒸留塔（CDU）や精製・分解装置を経て製品へ変わる流れを、設備シンボルと原油・カット点操作で体験できます。'
    );
    setHeroVisible(catalog.sections.hero?.visible !== false);

    setMapTitleJa(catalog.sections.map?.title?.ja ?? t.layout.canvas_heading);
    setMapDescJa(
      catalog.sections.map?.description?.ja ??
        '装置シンボルをクリックすると詳細パネルが開きます（点線枠は「構成により有無」の装置）。'
    );
    setMapVisible(catalog.sections.map?.visible !== false);
    setToolbarVisible(catalog.sections.toolbar?.visible !== false);

    const prodId =
      sectionEditor.tab === 'routes' && sectionEditor.targetId
        ? sectionEditor.targetId
        : catalog.products[0]?.id ?? 'jet';
    setSelectedProductId(prodId);

    setUnitSecOrder(catalog.unitSectionOrder);
    setUnitSecTitles({
      why_needed: catalog.unitSectionTitles.why_needed.ja,
      control_points: catalog.unitSectionTitles.control_points.ja,
      troubles: catalog.unitSectionTitles.troubles.ja,
      economics_constraint: catalog.unitSectionTitles.economics_constraint.ja,
      engineer_note: catalog.unitSectionTitles.engineer_note.ja,
    });

    const cId =
      sectionEditor.tab === 'concepts' && sectionEditor.targetId
        ? sectionEditor.targetId
        : catalog.concepts[0]?.id ?? 'distillation';
    setSelectedConceptId(cId);
  }, [sectionEditor, catalog, t.site.title, t.layout.canvas_heading]);

  // Sync product draft when selectedProductId changes
  useEffect(() => {
    const prod = catalog.products.find((p) => p.id === selectedProductId);
    if (!prod) return;
    setProdNameJa(prod.name.ja);
    setProdNoteJa(prod.note?.ja ?? '');
    setProdRoute(prod.route);
    const firstUnused = catalog.nodes.find((n) => n.layer === 'L1' && !prod.route.includes(n.id));
    setAddStepUnitId(firstUnused?.id ?? catalog.nodes[0]?.id ?? '');
  }, [selectedProductId, catalog.products, catalog.nodes]);

  // Sync concept draft when selectedConceptId changes
  useEffect(() => {
    const c = catalog.concepts.find((item) => item.id === selectedConceptId);
    if (!c) return;
    setConceptNameJa(c.name.ja);
    setConceptSummaryJa(c.summary.ja);
    setConceptMechanismJa(c.mechanism?.ja ?? '');
    setConceptKeyJa(c.key_point?.ja ?? '');
  }, [selectedConceptId, catalog.concepts]);

  useEffect(() => {
    if (!sectionEditor.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSectionEditor();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sectionEditor.open, closeSectionEditor]);

  if (!sectionEditor.open) return null;

  const moveItem = <T,>(list: T[], idx: number, dir: -1 | 1): T[] => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= list.length) return list;
    const copy = [...list];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    return copy;
  };

  const handleSave = async () => {
    let next = { ...overrides };

    if (tab === 'sections') {
      next = reorderSections(next, sectionOrder);
      next = updateSectionOverride(next, 'hero', {
        title: { ja: heroTitleJa.trim() || t.site.title },
        description: { ja: heroDescJa.trim() },
        visible: heroVisible,
      });
      next = updateSectionOverride(next, 'map', {
        title: { ja: mapTitleJa.trim() || t.layout.canvas_heading },
        description: { ja: mapDescJa.trim() },
        visible: mapVisible,
      });
      next = updateSectionOverride(next, 'toolbar', {
        visible: toolbarVisible,
      });
    } else if (tab === 'routes') {
      next = updateProductOverride(next, selectedProductId, {
        name: { ja: prodNameJa.trim() || selectedProductId },
        note: prodNoteJa.trim() ? { ja: prodNoteJa.trim() } : undefined,
        route: prodRoute,
      });
    } else if (tab === 'unit-sections') {
      next = {
        ...next,
        unitSectionOrder: unitSecOrder,
        unitSectionTitles: {
          why_needed: { ja: unitSecTitles.why_needed.trim() || DEFAULT_UNIT_SECTION_TITLES.why_needed.ja },
          control_points: { ja: unitSecTitles.control_points.trim() || DEFAULT_UNIT_SECTION_TITLES.control_points.ja },
          troubles: { ja: unitSecTitles.troubles.trim() || DEFAULT_UNIT_SECTION_TITLES.troubles.ja },
          economics_constraint: {
            ja: unitSecTitles.economics_constraint.trim() || DEFAULT_UNIT_SECTION_TITLES.economics_constraint.ja,
          },
          engineer_note: { ja: unitSecTitles.engineer_note.trim() || DEFAULT_UNIT_SECTION_TITLES.engineer_note.ja },
        },
      };
    } else if (tab === 'concepts') {
      next = updateConceptOverride(next, selectedConceptId, {
        name: { ja: conceptNameJa.trim() || selectedConceptId },
        summary: { ja: conceptSummaryJa.trim() },
        mechanism: conceptMechanismJa.trim() ? { ja: conceptMechanismJa.trim() } : undefined,
        key_point: conceptKeyJa.trim() ? { ja: conceptKeyJa.trim() } : undefined,
      });
    }

    const ok = await saveOverrides(next);
    if (ok) {
      closeSectionEditor();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSectionEditor();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="section-editor-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2
            id="section-editor-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
          >
            {ja ? 'セクション・説明・工程構成の編集' : 'Edit Sections, Descriptions & Routes'}
          </h2>
          <button
            type="button"
            onClick={closeSectionEditor}
            aria-label={ja ? 'セクションエディタを閉じる' : 'Close section editor'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div role="tablist" className="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
          {(
            [
              ['sections', ja ? 'ページセクション順・見出し' : 'Page Sections'],
              ['routes', ja ? '製品ルート・工程順' : 'Product Routes'],
              ['unit-sections', ja ? '装置詳細セクション構成' : 'Unit Detail Sections'],
              ['concepts', ja ? '原理解説 (L3)' : 'Principle Cards (L3)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors ${
                tab === id
                  ? 'bg-sky-700 text-white dark:bg-sky-600'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'sections' && (
            <>
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {ja ? '表示順と表示/非表示' : 'Section Order & Visibility'}
                </h3>
                <ul className="space-y-2">
                  {sectionOrder
                    .filter((secId): secId is 'hero' | 'map' => secId === 'hero' || secId === 'map')
                    .map((secId, idx, homeSecs) => {
                      const checked = secId === 'hero' ? heroVisible : mapVisible;
                      const toggle = () => {
                        if (secId === 'hero') setHeroVisible((v) => !v);
                        else setMapVisible((v) => !v);
                      };

                      const actualIdx = sectionOrder.indexOf(secId);

                      return (
                        <li
                          key={secId}
                          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={toggle}
                              className="h-4 w-4 accent-sky-700"
                            />
                            <span>{pickText(PAGE_SECTION_LABELS[secId], lang)}</span>
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              aria-label={ja ? '上へ移動' : 'Move up'}
                              onClick={() => {
                                if (idx === 0) return;
                                const targetActual = sectionOrder.indexOf(homeSecs[idx - 1]);
                                setSectionOrder((prev) => {
                                  const copy = [...prev];
                                  [copy[actualIdx], copy[targetActual]] = [
                                    copy[targetActual],
                                    copy[actualIdx],
                                  ];
                                  return copy;
                                });
                              }}
                              className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === homeSecs.length - 1}
                              aria-label={ja ? '下へ移動' : 'Move down'}
                              onClick={() => {
                                if (idx === homeSecs.length - 1) return;
                                const targetActual = sectionOrder.indexOf(homeSecs[idx + 1]);
                                setSectionOrder((prev) => {
                                  const copy = [...prev];
                                  [copy[actualIdx], copy[targetActual]] = [
                                    copy[targetActual],
                                    copy[actualIdx],
                                  ];
                                  return copy;
                                });
                              }}
                              className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div>
                  <label htmlFor="sec-hero-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {ja ? 'トップ紹介セクションの見出し' : 'Hero Section Heading'}
                  </label>
                  <input
                    id="sec-hero-title"
                    type="text"
                    value={heroTitleJa}
                    onChange={(e) => setHeroTitleJa(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="sec-hero-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {ja ? 'トップ紹介セクションの説明文' : 'Hero Section Description'}
                  </label>
                  <textarea
                    id="sec-hero-desc"
                    rows={2}
                    value={heroDescJa}
                    onChange={(e) => setHeroDescJa(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="sec-map-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {ja ? 'プロセス全体図の見出し' : 'Process Diagram Heading'}
                  </label>
                  <input
                    id="sec-map-title"
                    type="text"
                    value={mapTitleJa}
                    onChange={(e) => setMapTitleJa(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="sec-map-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {ja ? 'プロセス全体図の操作案内' : 'Process Diagram Caption'}
                  </label>
                  <input
                    id="sec-map-desc"
                    type="text"
                    value={mapDescJa}
                    onChange={(e) => setMapDescJa(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'routes' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="route-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '編集する製品ルート' : 'Select Product Route'}
                </label>
                <select
                  id="route-select"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {catalog.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {pickText(p.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="route-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {ja ? '製品名' : 'Product Name'}
                  </label>
                  <input
                    id="route-name"
                    type="text"
                    value={prodNameJa}
                    onChange={(e) => setProdNameJa(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="route-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {ja ? '説明文（ノート）' : 'Route Description'}
                  </label>
                  <input
                    id="route-note"
                    type="text"
                    value={prodNoteJa}
                    onChange={(e) => setProdNoteJa(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  {ja ? '工程順序（順番の入れ替え・追加・削除）' : 'Ordered Process Steps'}
                </span>
                <ul className="space-y-1.5">
                  {prodRoute.map((uId, idx) => {
                    const unit = catalog.nodes.find((n) => n.id === uId);
                    return (
                      <li
                        key={`${uId}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          <span className="mr-2 font-mono font-bold text-sky-700 tabular-nums dark:text-sky-400">
                            {idx + 1}.
                          </span>
                          {unit ? pickText(unit.name, lang) : uId}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label={ja ? '上へ' : 'Up'}
                            onClick={() => setProdRoute((prev) => moveItem(prev, idx, -1))}
                            className="rounded border border-slate-300 bg-white p-1 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-900"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === prodRoute.length - 1}
                            aria-label={ja ? '下へ' : 'Down'}
                            onClick={() => setProdRoute((prev) => moveItem(prev, idx, 1))}
                            className="rounded border border-slate-300 bg-white p-1 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-900"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={prodRoute.length <= 1}
                            aria-label={ja ? '削除' : 'Remove'}
                            onClick={() => setProdRoute((prev) => prev.filter((_, i) => i !== idx))}
                            className="rounded border border-rose-200 bg-white p-1 text-rose-700 disabled:opacity-35 dark:border-rose-900 dark:bg-slate-900 dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex items-center gap-2 pt-2">
                  <select
                    aria-label={ja ? '追加する装置' : 'Unit to add'}
                    value={addStepUnitId}
                    onChange={(e) => setAddStepUnitId(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    {catalog.nodes
                      .filter((n) => n.layer === 'L1')
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {pickText(n.name, lang)}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (addStepUnitId) setProdRoute((prev) => [...prev, addStepUnitId]);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-3 text-xs font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-100"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ja ? '工程に追加' : 'Append Step'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'unit-sections' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {ja
                  ? '装置詳細パネルおよび装置ページに表示される各セクションの見出しと並び順を変更できます。'
                  : 'Customize the heading and display order of detail sections shown for every refinery unit.'}
              </p>
              <ul className="space-y-2">
                {unitSecOrder.map((secKey, idx) => (
                  <li
                    key={secKey}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <span className="w-6 font-mono text-xs font-bold text-slate-500 tabular-nums">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      aria-label={secKey}
                      value={unitSecTitles[secKey]}
                      onChange={(e) =>
                        setUnitSecTitles((prev) => ({ ...prev, [secKey]: e.target.value }))
                      }
                      className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={ja ? '上へ' : 'Up'}
                      onClick={() => setUnitSecOrder((prev) => moveItem(prev, idx, -1))}
                      className="rounded border border-slate-300 bg-white p-1.5 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === unitSecOrder.length - 1}
                      aria-label={ja ? '下へ' : 'Down'}
                      onClick={() => setUnitSecOrder((prev) => moveItem(prev, idx, 1))}
                      className="rounded border border-slate-300 bg-white p-1.5 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'concepts' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="concept-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '編集する原理カード (L3)' : 'Select Principle Card (L3)'}
                </label>
                <select
                  id="concept-select"
                  value={selectedConceptId}
                  onChange={(e) => setSelectedConceptId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {catalog.concepts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pickText(c.name, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="concept-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? 'タイトル' : 'Title'}
                </label>
                <input
                  id="concept-name"
                  type="text"
                  value={conceptNameJa}
                  onChange={(e) => setConceptNameJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="concept-summary" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '概要' : 'Summary'}
                </label>
                <textarea
                  id="concept-summary"
                  rows={2}
                  value={conceptSummaryJa}
                  onChange={(e) => setConceptSummaryJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="concept-mechanism" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? 'メカニズム詳細' : 'Mechanism'}
                </label>
                <textarea
                  id="concept-mechanism"
                  rows={3}
                  value={conceptMechanismJa}
                  onChange={(e) => setConceptMechanismJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="concept-key" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '重要ポイント' : 'Key Takeaway'}
                </label>
                <input
                  id="concept-key"
                  type="text"
                  value={conceptKeyJa}
                  onChange={(e) => setConceptKeyJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={closeSectionEditor}
            className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {ja ? 'キャンセル' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? (ja ? '保存中...' : 'Saving...') : ja ? '変更を保存' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
