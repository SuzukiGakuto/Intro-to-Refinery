import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, PencilLine, X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import {
  getArticleById,
  getSpecsForProduct,
  i18nByLang,
  pickText,
  rules,
} from '../data';
import type { CrudeItem, Lang, NodeItem, UnitDetailSectionKey } from '../types/data';
import { evaluateSpecFlags, trackEvent } from '../utils/model';
import { isSafeExternalUrl, type RouteMatch } from '../utils/router';
import { SourceButton, SpecStatusBadge, StatusBadge, TierBadge, UnverifiedSourceBadge } from './MetaBadges';
import { NodeQuizBlock } from './NodeQuizBlock';
import { UnitIcon } from './UnitSymbolSvg';

export interface ExplanationContext {
  lang: Lang;
  engineerMode: boolean;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  selectedMapUnitId: string | null;
  routeStepIndex: number;
  onChangeRouteStep: (idx: number) => void;
  onNavigate: (path: string) => void;
}

const STREAM_LABELS: Record<string, { ja: string; en: string }> = {
  'crude-oil': { ja: '原油', en: 'Crude oil' },
  'natural-gas': { ja: '天然ガス', en: 'Natural gas' },
  'refined-products': { ja: '石油製品', en: 'Refined products' },
  'lng': { ja: 'LNG', en: 'LNG' },
  'jet': { ja: 'ジェット燃料', en: 'Jet fuel' },
  'kero': { ja: '灯油', en: 'Kerosene' },
  'gasoline': { ja: 'ガソリン', en: 'Gasoline' },
  'diesel': { ja: '軽油', en: 'Diesel' },
  'asphalt': { ja: 'アスファルト', en: 'Asphalt' },
  'lube': { ja: '潤滑油', en: 'Lubricants' },
  'naphtha-petchem': { ja: '石油化学用ナフサ', en: 'Petrochemical naphtha' },
  'petrochemicals': { ja: '基礎化学品', en: 'Petrochemicals' },
  'delivered-products': { ja: '出荷製品', en: 'Delivered products' },
  '原油': { ja: '原油', en: 'Crude oil' },
  '洗浄水': { ja: '洗浄水', en: 'Wash water' },
  '脱塩原油': { ja: '脱塩原油', en: 'Desalted crude' },
  '塩水': { ja: '塩水', en: 'Brine water' },
  'gas-lpg': { ja: 'ガス・LPG', en: 'Gas / LPG' },
  'naphtha': { ja: 'ナフサ', en: 'Naphtha' },
  'kerosene': { ja: '灯油・ジェット留分', en: 'Kerosene / Jet cut' },
  'gas-oil': { ja: '軽油留分', en: 'Gas oil (Diesel) cut' },
  'atm-residue': { ja: '常圧残油', en: 'Atm. residue' },
  '常圧残油': { ja: '常圧残油', en: 'Atm. residue' },
  '減圧軽油（VGO）': { ja: '減圧軽油（VGO）', en: 'Vacuum gas oil (VGO)' },
  '減圧残油': { ja: '減圧残油', en: 'Vacuum residue' },
  'ナフサ': { ja: 'ナフサ', en: 'Naphtha' },
  '水素': { ja: '水素', en: 'Hydrogen' },
  '脱硫ナフサ': { ja: '脱硫ナフサ', en: 'Desulfurized naphtha' },
  '灯油留分': { ja: '灯油留分', en: 'Kerosene cut' },
  '精製灯油': { ja: '精製灯油', en: 'Hydrotreated kerosene' },
  '軽油留分': { ja: '軽油留分', en: 'Diesel cut' },
  '低硫黄軽油': { ja: '低硫黄軽油', en: 'Ultra-low sulfur diesel' },
  '重質ナフサ': { ja: '重質ナフサ', en: 'Heavy naphtha' },
  '高オクタン基材': { ja: '高オクタン基材', en: 'High-octane reformate' },
  '芳香族': { ja: '芳香族', en: 'Aromatics' },
  'VGO等': { ja: 'VGO等', en: 'VGO / heavy feeds' },
  '分解ガソリン': { ja: '分解ガソリン', en: 'Cracked gasoline' },
  'LPG': { ja: 'LPG', en: 'LPG' },
  '分解軽油': { ja: '分解軽油', en: 'Light cycle oil' },
  '軽質製品': { ja: '軽質製品', en: 'Light products' },
  '残油': { ja: '残油', en: 'Residue' },
  '軽質分': { ja: '軽質分', en: 'Light fractions' },
  '重質基材': { ja: '重質基材', en: 'Heavy blendstock' },
  'アスファルト': { ja: 'アスファルト', en: 'Asphalt' },
  '減圧留分': { ja: '減圧留分', en: 'Vacuum distillates' },
  '基油': { ja: '基油', en: 'Lube base oil' },
  '乾いたジェット/灯油': { ja: '乾いたジェット/灯油', en: 'Dry jet / kerosene' },
  'ジェット': { ja: 'ジェット燃料', en: 'Jet fuel' },
  '規格適合ジェット': { ja: '規格適合ジェット', en: 'On-spec jet fuel' },
  '軽質ガス': { ja: '軽質ガス', en: 'Light gas' },
  '燃料ガス': { ja: '燃料ガス', en: 'Fuel gas' },
  '硫化水素': { ja: '硫化水素（H2S）', en: 'Hydrogen sulfide (H2S)' },
  '硫黄': { ja: '硫黄', en: 'Elemental sulfur' },
  '天然ガス等': { ja: '天然ガス等', en: 'Natural gas / light ends' },
  '各基材': { ja: '各調合基材', en: 'Blendstocks' },
  '規格製品': { ja: '規格適合製品', en: 'Finished spec products' },
  '製品サンプル': { ja: '製品サンプル', en: 'Product sample' },
  '出荷許可製品': { ja: '出荷許可製品', en: 'Released product' },
  '製品': { ja: '製品', en: 'Finished product' },
  '船': { ja: 'タンカー（船）', en: 'Marine tanker' },
  'ローリー': { ja: 'タンクローリー', en: 'Tank truck' },
  '配管': { ja: 'パイプライン', en: 'Pipeline' },
};

function formatStreamList(items: string[], lang: Lang): string {
  const sep = lang === 'ja' ? '、' : ', ';
  return items
    .map((item) => STREAM_LABELS[item]?.[lang] ?? item)
    .join(sep);
}

function DHookCallout({
  hook,
  lang,
  onNavigate,
}: {
  hook?: 'D1' | 'D2' | 'D3' | 'D4';
  lang: Lang;
  onNavigate: (path: string) => void;
}) {
  const ja = lang === 'ja';
  const target =
    hook === 'D1'
      ? { href: '/route/jet/', label: ja ? 'D1: 製品経路（ジェット燃料）を辿る →' : 'D1: Follow Jet Fuel Route →' }
      : hook === 'D2'
        ? { href: '/crude/', label: ja ? 'D2: 原油切替と歩留まり変化を比較 →' : 'D2: Compare Crudes & Yields →' }
        : hook === 'D3'
          ? { href: '/map/', label: ja ? 'D3: 全体図で制約・経済性を操作 →' : 'D3: Explore Constraints & Margin →' }
          : { href: '/concept/distillation/', label: ja ? 'D4: 原理カード（L3）で深掘り →' : 'D4: Deep Dive in L3 Principles →' };

  return (
    <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
      <a
        href={target.href}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(target.href);
        }}
        className="inline-flex min-h-[36px] items-center text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
      >
        {target.label}
      </a>
    </div>
  );
}

function NodeDetailSections({
  unit,
  ctx,
  hideInsideLink = false,
}: {
  unit: NodeItem;
  ctx: ExplanationContext;
  hideInsideLink?: boolean;
}) {
  const {
    catalog,
    canUseDevEditor,
    getConceptById,
    isEditorUnlocked,
    openEditUnitModal,
    openSectionEditor,
  } = useContent();
  const { lang, engineerMode, onNavigate } = ctx;
  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  const unitConcepts = (unit.concepts ?? [])
    .map((id) => getConceptById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const unitArticles = (unit.articles ?? [])
    .map((id) => getArticleById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const renderSection = (key: UnitDetailSectionKey) => {
    const title = pickText(catalog.unitSectionTitles[key], lang);
    if (key === 'why_needed' && unit.why_needed) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.why_needed, lang)}
          </p>
        </div>
      );
    }
    if (key === 'control_points' && unit.control_points) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.control_points, lang)}
          </p>
          {engineerMode && unit.engineer_note && (
            <p className="mt-1 rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              <strong>{ja ? 'エンジニア視点: ' : 'Engineer Focus: '}</strong>
              {pickText(unit.engineer_note, lang)}
            </p>
          )}
        </div>
      );
    }
    if (key === 'troubles' && unit.troubles) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.troubles, lang)}
          </p>
        </div>
      );
    }
    if (key === 'economics_constraint' && unit.economics_constraint) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.economics_constraint, lang)}
          </p>
        </div>
      );
    }
    if (key === 'engineer_note' && engineerMode && unit.engineer_note && !unit.control_points) {
      return (
        <div key={key} className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">{title}</h4>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.engineer_note, lang)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-start gap-3">
        <UnitIcon
          unitId={unit.id}
          symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
          role={unit.role}
          className="mt-1 h-9 w-12 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {unit.layer} · {t.roles[unit.role]}
            </p>
            <StatusBadge status={unit.status} verifiedOn={unit.verified_on} lang={lang} />
          </div>
          <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
            {pickText(unit.name, lang)}
          </h3>
          <p className="mt-1 text-xs font-medium text-sky-900 dark:text-sky-200">
            {pickText(unit.summary, lang)}
          </p>
        </div>
      </div>

      {import.meta.env.DEV && canUseDevEditor && isEditorUnlocked && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openEditUnitModal(unit.id)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
          >
            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ja ? 'この装置・説明を編集' : 'Edit Unit & Description'}</span>
          </button>
          <button
            type="button"
            onClick={() => openSectionEditor('unit-sections')}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <span>{ja ? 'セクション構成を編集' : 'Edit Sections'}</span>
          </button>
        </div>
      )}

      {(unit.inputs?.length || unit.outputs?.length) ? (
        <div className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <h4 className="font-semibold text-slate-500 dark:text-slate-400">
            {ja ? '入力と出力' : 'Inputs & Outputs'}
          </h4>
          {unit.inputs && unit.inputs.length > 0 && (
            <p className="text-slate-700 dark:text-slate-300">
              {ja ? '入力:' : 'In:'} {formatStreamList(unit.inputs, lang)}
            </p>
          )}
          {unit.outputs && unit.outputs.length > 0 && (
            <p className="text-slate-700 dark:text-slate-300">
              {ja ? '出力:' : 'Out:'} {formatStreamList(unit.outputs, lang)}
            </p>
          )}
        </div>
      ) : null}

      {catalog.unitSectionOrder.map((key) => renderSection(key))}

      {unit.id === 'cdu' && !hideInsideLink && (
        <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
          <a
            href="/unit/cdu/inside/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/unit/cdu/inside/');
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600"
          >
            {ja ? 'CDUの内部図（L2）を開く' : 'Open CDU Internal Diagram (L2)'}
          </a>
        </div>
      )}

      {unitConcepts.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {ja ? '関連する原理（L3）' : 'Related Principles (L3)'}
          </h4>
          <ul className="space-y-1">
            {unitConcepts.map((concept) => (
              <li key={concept.id}>
                <a
                  href={`/concept/${concept.id}/`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/concept/${concept.id}/`);
                  }}
                  className="inline-flex min-h-[32px] items-center text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                >
                  {pickText(concept.name, lang)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {unitArticles.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {ja ? '深掘り（記事・出典）' : 'Deep Dive (Articles)'}
          </h4>
          <ul className="space-y-2">
            {unitArticles.map((article) => (
              <li key={article.id} className="text-xs">
                {article.status === 'published' && article.url && isSafeExternalUrl(article.url) ? (
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('article_clicked', { article: article.id, unit: unit.id })}
                    className="inline-flex items-start gap-1 text-sky-700 hover:underline dark:text-sky-400"
                  >
                    <span>{article.title}</span>
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">
                    [{t.article_badges.planned} Day {article.planned_day}] {article.title}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <NodeQuizBlock nodeId={unit.id} lang={lang} />

      <div className="border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {t.site.updated_label}: <span className="font-mono tabular-nums">{unit.updated}</span>
      </div>

      <DHookCallout hook={unit.d_hook} lang={lang} onNavigate={onNavigate} />
    </div>
  );
}

export function ExplanationPanelContent({
  route,
  ctx,
}: {
  route: RouteMatch;
  ctx: ExplanationContext;
}) {
  const { catalog, getNodeById, getProductById } = useContent();
  const { lang, selectedCrude, keroEndPoint, selectedMapUnitId, routeStepIndex, onChangeRouteStep, onNavigate } = ctx;
  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  if (route.kind === 'route') {
    const product = getProductById(route.productId);
    if (!product) {
      return <p className="text-sm text-slate-600 dark:text-slate-400">{t.states.missing_data}</p>;
    }

    const safeIdx = Math.max(0, Math.min(product.route.length - 1, routeStepIndex));
    const currentStepId = product.route[safeIdx];
    const currentUnit = getNodeById(currentStepId);
    const productSpecs = getSpecsForProduct(product.id);
    const specFlags = evaluateSpecFlags(keroEndPoint, selectedCrude, rules);

    return (
      <div className="space-y-4 text-sm">
        {/* Stepper controls (Section 6.3 keyboard & button navigation) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>
                {pickText(product.name, lang)} · {ja ? `工程 ${safeIdx + 1} / ${product.route.length}` : `Step ${safeIdx + 1} / ${product.route.length}`}
              </span>
              <StatusBadge status={product.status} verifiedOn={product.verified_on} lang={lang} />
            </div>
            <span className="font-mono">{ja ? '← → キー操作可' : 'Keys ← →'}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => onChangeRouteStep(Math.max(0, safeIdx - 1))}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ja ? '前へ' : 'Prev'}</span>
            </button>
            <button
              type="button"
              disabled={safeIdx === product.route.length - 1}
              onClick={() => onChangeRouteStep(Math.min(product.route.length - 1, safeIdx + 1))}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <span>{ja ? '次へ' : 'Next'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {currentUnit && <NodeDetailSections unit={currentUnit} ctx={ctx} />}

        {/* Product Spec Checks tied to model (Section 6.3 & 8.3 & Phase B3/B8/B9) */}
        <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {ja ? '製品規格・傾向（モデル連動）' : 'Product Specs & Trends (Live Model)'}
            </h4>
            <div className="flex flex-wrap items-center gap-1.5">
              <TierBadge tier={2} lang={lang} />
              <span
                title={t.educational_rule_tooltip}
                className="border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {t.educational_rule_badge}
              </span>
            </div>
          </div>
          {productSpecs.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.states.missing_data}
            </p>
          ) : (
            <ul className="space-y-2">
              {productSpecs.map((spec) => {
                const evaluation = specFlags[spec.id];
                const isGradeDependent = spec.limit.type === 'grade_dependent' || spec.limit.value === 'TODO';
                const hasTodo =
                  spec.limit.value === 'TODO' ||
                  spec.reference_standard?.name === 'TODO' ||
                  spec.reference_standard?.url === 'TODO';
                return (
                  <li
                    key={spec.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {pickText(spec.label, lang) || spec.property}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {hasTodo && <UnverifiedSourceBadge lang={lang} />}
                        {evaluation && (
                          <SpecStatusBadge status={evaluation.status} lang={lang} isHeuristicRule />
                        )}
                        <SourceButton sourceId={spec.source} checked={spec.checked} lang={lang} />
                      </div>
                    </div>
                    <div className="mt-1 font-mono text-slate-600 tabular-nums dark:text-slate-400">
                      {isGradeDependent
                        ? `${t.grade_dependent}${spec.limit.unit ? ` (${spec.limit.unit})` : ''}`
                        : `${spec.limit.type}: ${String(spec.limit.value)} ${spec.limit.unit}`}
                    </div>
                    {spec.reference_standard && (
                      <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                        <span className="font-semibold">{t.reference_standard_label}: </span>
                        {spec.reference_standard.url && isSafeExternalUrl(spec.reference_standard.url) ? (
                          <a
                            href={spec.reference_standard.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-sky-700 hover:underline dark:text-sky-400"
                          >
                            <span>{spec.reference_standard.name}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="font-mono text-rose-700 dark:text-rose-400">
                            {spec.reference_standard.name}
                          </span>
                        )}
                      </div>
                    )}
                    {evaluation?.ruleMessage && evaluation.status !== 'ok' && (
                      <p className="mt-1 text-[11px] text-amber-800 dark:text-amber-300">
                        {pickText(evaluation.ruleMessage, lang)}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    );
  }

  if (route.kind === 'unit' || route.kind === 'unit-inside') {
    const unit = getNodeById(route.unitId);
    if (!unit) return <p className="text-sm text-slate-600 dark:text-slate-400">{t.states.missing_data}</p>;
    return <NodeDetailSections unit={unit} ctx={ctx} hideInsideLink={route.kind === 'unit-inside'} />;
  }

  if ((route.kind === 'map' || route.kind === 'home') && selectedMapUnitId) {
    const unit = getNodeById(selectedMapUnitId);
    if (unit) {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              {ja ? '選択中の装置（L1）' : 'Selected Unit (L1)'}
            </span>
            <a
              href={`/unit/${unit.id}/`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/unit/${unit.id}/`);
              }}
              className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              {ja ? '装置ページを開く →' : 'Open Unit Page →'}
            </a>
          </div>
          <NodeDetailSections unit={unit} ctx={ctx} />
        </div>
      );
    }
  }

  return (
    <div className="space-y-5 text-sm">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t.layout.panel_heading}
        </h3>
        <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">
          {ja
            ? '上部の製品タブから製品を選ぶか、中央のプロセス全体図から装置シンボルをクリックすると、役割・入出力・規格チェック・原理・記事リンクが表示されます。'
            : 'Select a product from the top ribbon or click any unit symbol in the schematic to inspect its role, inputs/outputs, spec checks, and references.'}
        </p>
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {ja ? '原理カード（L3）' : 'Principle Cards (L3)'}
        </h4>
        <ul className="space-y-1.5">
          {catalog.concepts.map((concept) => (
            <li key={concept.id}>
              <a
                href={`/concept/${concept.id}/`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/concept/${concept.id}/`);
                }}
                className="inline-flex min-h-[36px] items-center text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
              >
                {pickText(concept.name, lang)}
              </a>
            </li>
          ))}
        </ul>
      </div>

      <DHookCallout hook="D1" lang={lang} onNavigate={onNavigate} />
    </div>
  );
}

export function ExplanationPanel({
  open,
  onClose,
  route,
  ctx,
}: {
  open: boolean;
  onClose: () => void;
  route: RouteMatch;
  ctx: ExplanationContext;
}) {
  const { lang } = ctx;
  const t = i18nByLang[lang];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 hidden justify-end bg-slate-950/35 md:flex"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.layout.panel_heading}
        className="flex h-full w-full max-w-[420px] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t.layout.panel_heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ja' ? '解説パネルを閉じる' : 'Close guide panel'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <ExplanationPanelContent route={route} ctx={ctx} />
        </div>
      </aside>
    </div>
  );
}
