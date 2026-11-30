import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  Monitor,
  PencilLine,
  Search,
  ZoomIn,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import {
  articles,
  constraints,
  getArticleById,
  glossary,
  i18nByLang,
  pickText,
  references,
  scenarios,
} from '../data';
import type { CrudeItem, Lang, ProductColorToken } from '../types/data';
import { type FractionYieldResult, trackEvent } from '../utils/model';
import { getChainNodeHref, isSafeExternalUrl, type RouteMatch } from '../utils/router';
import { CduInsideSvg } from './CduInsideSvg';
import { CrudeCompareView } from './CrudeCompareView';
import { StatusBadge, TierBadge, TypicalBadge } from './MetaBadges';
import { NodeQuizBlock } from './NodeQuizBlock';
import { RefineryMapSvg } from './RefineryMapSvg';
import { SimulationToolbar } from './SimulationToolbar';
import { UnitLocationMinimap } from './UnitLocationMinimap';
import { UnitIcon } from './UnitSymbolSvg';
import { ValueChainView } from './ValueChainView';

interface CanvasStageProps {
  route: RouteMatch;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  engineerMode: boolean;
  onToggleEngineerMode: () => void;
  selectedCrude: CrudeItem;
  onSelectCrude: (id: string) => void;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  yields: FractionYieldResult;
  activeConstraints: string[];
  onToggleConstraint: (id: string) => void;
  econSpread: number;
  onChangeEconSpread: (val: number) => void;
  activeScenarioId: string | null;
  onSelectScenario: (id: string | null) => void;
  routeStepIndex: number;
  onChangeRouteStep: (idx: number) => void;
  selectedMapUnitId: string | null;
  onSelectMapUnitId: (unitId: string) => void;
  selectedChainNodeId?: string | null;
  onOpenInspector: () => void;
  reduceMotion: boolean;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onNavigate: (path: string) => void;
}

function useIsWideScreen(minWidthPx = 900): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia(`(min-width: ${minWidthPx}px)`).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia(`(min-width: ${minWidthPx}px)`);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, [minWidthPx]);

  return matches;
}

const PRODUCT_SWATCH: Record<ProductColorToken, string> = {
  teal: 'bg-teal-600',
  amber: 'bg-amber-600',
  rose: 'bg-rose-600',
  emerald: 'bg-emerald-600',
  slate: 'bg-slate-600',
  indigo: 'bg-indigo-600',
  sky: 'bg-sky-600',
};

function ProductRouteRibbon({
  lang,
  activeProductId,
  isMapOrHome,
  onNavigate,
  onOpenInspector,
}: {
  lang: Lang;
  activeProductId?: string;
  isMapOrHome: boolean;
  onNavigate: (path: string) => void;
  onOpenInspector: () => void;
}) {
  const { catalog, canUseDevEditor, isEditorUnlocked, toggleEditorMode } = useContent();
  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900">
      <div
        role="navigation"
        aria-label={t.layout.product_selector_heading}
        className="flex flex-wrap items-center gap-1"
      >
        <a
          href="/map/"
          aria-current={isMapOrHome && !activeProductId ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/map/');
          }}
          className={`inline-flex min-h-[32px] items-center rounded-lg border px-2.5 text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
            isMapOrHome && !activeProductId
              ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-600 dark:bg-sky-700'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
          }`}
        >
          {ja ? '全体図（全装置）' : 'All Units'}
        </a>

        {catalog.products.map((product) => {
          const active = activeProductId === product.id;
          const href = `/route/${product.id}/`;
          return (
            <a
              key={product.id}
              href={href}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(href);
              }}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
                aria-hidden="true"
              />
              <span>{pickText(product.name, lang)}</span>
              <span className="font-mono text-[10.5px] text-slate-500 tabular-nums dark:text-slate-400">
                {product.route.length}
              </span>
            </a>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {import.meta.env.DEV && canUseDevEditor && (
          <button
            type="button"
            onClick={toggleEditorMode}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isEditorUnlocked
                ? 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isEditorUnlocked ? (ja ? '編集終了' : 'Close Editor') : ja ? '開発編集' : 'Dev Editor'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenInspector}
          className="hidden md:inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-[11.5px] font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <BookOpen className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span>{t.layout.panel_heading}</span>
        </button>
      </div>
    </div>
  );
}

function MobileProductStepView({
  lang,
  activeProductId,
  activeStepIndex,
  onSelectStepIndex,
  onSelectProduct,
  onNavigate,
}: {
  lang: Lang;
  activeProductId: string;
  activeStepIndex?: number;
  onSelectStepIndex?: (idx: number) => void;
  onSelectProduct: (productId: string) => void;
  onNavigate: (path: string) => void;
}) {
  const { catalog, getNodeById, getProductById } = useContent();
  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const product = getProductById(activeProductId) ?? getProductById('jet') ?? catalog.products[0];
  if (!product) return null;

  return (
    <section
      aria-label={ja ? 'モバイル向け簡易工程ビュー' : 'Compact Product Step View'}
      data-testid="mobile-step-view"
      className="space-y-3"
    >
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100"
      >
        <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
        <p className="leading-relaxed">
          {ja
            ? '全体プロセス図は大きな画面（900px以上）での閲覧を推奨します。現在の画面幅では製品別の工程ステップ一覧を表示しています。'
            : 'For the full refinery process diagram, view on a screen 900px or wider. Showing the ordered product step list below.'}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div
          role="tablist"
          aria-label={t.layout.product_selector_heading}
          className="flex flex-wrap gap-1.5"
        >
          {catalog.products.map((item) => {
            const active = item.id === product.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectProduct(item.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors ${
                  active
                    ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                    : 'border-slate-200 bg-white font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-sm ${PRODUCT_SWATCH[item.color_token]}`}
                  aria-hidden="true"
                />
                <span>{pickText(item.name, lang)}</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  {item.route.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {pickText(product.name, lang)}
                {ja ? ' の工程ステップ（L1）' : ' Process Steps (L1)'}
              </h2>
              <StatusBadge status={product.status} verifiedOn={product.verified_on} lang={lang} />
            </div>
            {product.note && (
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {pickText(product.note, lang)}
              </p>
            )}
          </div>
          <a
            href={`/route/${product.id}/`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/route/${product.id}/`);
            }}
            className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            {ja ? '製品ルートページへ →' : 'Open Route Page →'}
          </a>
        </div>

        <ol className="mt-3 space-y-2">
          {product.route.map((unitId, idx) => {
            const unit = getNodeById(unitId);
            const isCurrent = activeStepIndex === idx;
            return (
              <li
                key={`${unitId}-${idx}`}
                className={`rounded-lg border p-3 transition-colors ${
                  isCurrent
                    ? 'border-sky-700 bg-sky-50/70 dark:border-sky-500 dark:bg-sky-950/40'
                    : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-700 font-mono text-xs font-bold text-white tabular-nums">
                      {idx + 1}
                    </span>
                    {unit && (
                      <UnitIcon
                        unitId={unit.id}
                        symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                        role={unit.role}
                        className="mt-0.5 h-6 w-8 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {pickText(unit?.name, lang) || unitId}
                        </span>
                        {unit && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t.roles[unit.role]}
                          </span>
                        )}
                      </div>
                      {unit && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {pickText(unit.summary, lang)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {onSelectStepIndex && (
                      <button
                        type="button"
                        onClick={() => onSelectStepIndex(idx)}
                        className="inline-flex min-h-[32px] items-center rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {ja ? '選択' : 'Select'}
                      </button>
                    )}
                    <a
                      href={`/unit/${unitId}/`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/unit/${unitId}/`);
                      }}
                      className="inline-flex min-h-[32px] items-center rounded-md border border-sky-700/30 bg-white px-2.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-400"
                    >
                      {ja ? '詳細 (L1)' : 'Unit (L1)'}
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function MissingDataCard({
  lang,
  title,
  onNavigate,
}: {
  lang: Lang;
  title?: string;
  onNavigate: (path: string) => void;
}) {
  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        {title ?? t.states.missing_data}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        {ja
          ? '該当するコンテンツは現在準備中です。製油所全体図またはトップページからお選びください。'
          : 'This view is currently in preparation. Explore the Refinery Map or return home.'}
      </p>
      <div className="mt-4 flex justify-center gap-3">
        <a
          href="/map/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/map/');
          }}
          className="inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
        >
          {t.nav.map}
        </a>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
        >
          {t.nav.home}
        </a>
      </div>
    </div>
  );
}

function ConceptDiagramSvg({ conceptId, lang }: { conceptId: string; lang: Lang }) {
  const ja = lang === 'ja';

  if (conceptId === 'flashing') {
    return (
      <svg
        viewBox="0 0 640 210"
        role="img"
        aria-label={ja ? 'フラッシュ分離の概念図' : 'Flashing separation schematic'}
        className="h-auto w-full rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
      >
        <defs>
          <marker id="l3-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369a1" />
          </marker>
        </defs>
        <rect x="24" y="84" width="130" height="44" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="1.8" />
        <text x="89" y="103" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78350f">
          {ja ? '加熱炉で昇温' : 'Hot Pressurized Feed'}
        </text>
        <text x="89" y="119" textAnchor="middle" fontSize="9.5" fill="#92400e">
          {ja ? '配管内は高圧' : 'High pressure'}
        </text>

        <line x1="154" y1="106" x2="236" y2="106" stroke="#b45309" strokeWidth="2.5" markerEnd="url(#l3-arrow)" />

        <rect x="240" y="24" width="140" height="162" rx="16" fill="#f0f9ff" stroke="#0369a1" strokeWidth="2" />
        <rect x="250" y="80" width="120" height="50" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
        <text x="310" y="102" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78350f">
          {ja ? 'フラッシュゾーン' : 'Flash Zone'}
        </text>
        <text x="310" y="117" textAnchor="middle" fontSize="9" fill="#b45309">
          {ja ? '減圧で一気に気液分離' : 'Pressure drop split'}
        </text>

        <line x1="310" y1="78" x2="310" y2="34" stroke="#0284c7" strokeWidth="2" markerEnd="url(#l3-arrow)" />
        <line x1="310" y1="132" x2="310" y2="176" stroke="#475569" strokeWidth="2.5" markerEnd="url(#l3-arrow)" />

        <rect x="420" y="28" width="190" height="46" rx="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
        <text x="515" y="48" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0c4a6e">
          {ja ? '蒸気（軽質〜中間留分）↑' : 'Vapor (Light & Middle Cuts) ↑'}
        </text>
        <text x="515" y="63" textAnchor="middle" fontSize="9" fill="#0369a1">
          {ja ? '塔内トレイで再分離へ' : 'Rises to distillation trays'}
        </text>

        <rect x="420" y="136" width="190" height="46" rx="6" fill="#f1f5f9" stroke="#475569" strokeWidth="1.5" />
        <text x="515" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
          {ja ? '液体（残油分）↓' : 'Liquid (Residue) ↓'}
        </text>
        <text x="515" y="171" textAnchor="middle" fontSize="9" fill="#475569">
          {ja ? 'スチームで軽質分を追出し' : 'Steam-stripped at bottom'}
        </text>

        <line x1="380" y1="51" x2="416" y2="51" stroke="#0284c7" strokeWidth="1.8" markerEnd="url(#l3-arrow)" />
        <line x1="380" y1="159" x2="416" y2="159" stroke="#475569" strokeWidth="1.8" markerEnd="url(#l3-arrow)" />
      </svg>
    );
  }

  if (conceptId === 'distillation') {
    return (
      <svg
        viewBox="0 0 640 220"
        role="img"
        aria-label={ja ? '蒸留塔と還流の概念図' : 'Distillation trays and reflux schematic'}
        className="h-auto w-full rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
      >
        <defs>
          <marker id="dist-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369a1" />
          </marker>
        </defs>
        <rect x="190" y="20" width="130" height="180" rx="18" fill="#f0f9ff" stroke="#0369a1" strokeWidth="2" />
        {[58, 92, 126, 160].map((y) => (
          <line key={y} x1="202" y1={y} x2="308" y2={y} stroke="#0284c7" strokeWidth="1.6" strokeDasharray="5 3" />
        ))}
        <text x="255" y="45" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0c4a6e">
          {ja ? '低温側（塔頂）' : 'Cooler (Top)'}
        </text>
        <text x="255" y="185" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309">
          {ja ? '高温側（塔底）' : 'Hotter (Bottom)'}
        </text>

        <rect x="24" y="34" width="136" height="44" rx="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
        <text x="92" y="53" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0c4a6e">
          {ja ? '還流（リフラックス）' : 'Cooled Reflux'}
        </text>
        <text x="92" y="68" textAnchor="middle" fontSize="9" fill="#0369a1">
          {ja ? '冷えた液を塔頂へ戻す' : 'Liquid descends trays'}
        </text>
        <line x1="160" y1="56" x2="188" y2="56" stroke="#0284c7" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />

        <rect x="360" y="32" width="250" height="40" rx="6" fill="#ffffff" stroke="#0284c7" strokeWidth="1.4" />
        <text x="485" y="56" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
          {ja ? '塔頂: ガス・ナフサ（低沸点）' : 'Overhead: Gas & Naphtha (Low BP)'}
        </text>
        <line x1="320" y1="52" x2="356" y2="52" stroke="#0369a1" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />

        <rect x="360" y="92" width="250" height="40" rx="6" fill="#ffffff" stroke="#0f766e" strokeWidth="1.4" />
        <text x="485" y="116" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
          {ja ? '側流: 灯油/ジェット・軽油（中沸点）' : 'Side Draws: Kero/Jet & Diesel'}
        </text>
        <line x1="320" y1="112" x2="356" y2="112" stroke="#0f766e" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />

        <rect x="360" y="152" width="250" height="40" rx="6" fill="#ffffff" stroke="#475569" strokeWidth="1.4" />
        <text x="485" y="176" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
          {ja ? '塔底: 常圧残油（高沸点）' : 'Bottoms: Atm. Residue (High BP)'}
        </text>
        <line x1="320" y1="172" x2="356" y2="172" stroke="#475569" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 640 200"
      role="img"
      aria-label={ja ? '水素化精製の概念図' : 'Hydrotreating schematic'}
      className="h-auto w-full rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
    >
      <defs>
        <marker id="hdt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
        </marker>
      </defs>
      <rect x="24" y="42" width="150" height="44" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="1.5" />
      <text x="99" y="61" textAnchor="middle" fontSize="10" fontWeight="700" fill="#78350f">
        {ja ? '直留留分（S化合物含む）' : 'Straight-Run Cut (with S)'}
      </text>
      <text x="99" y="76" textAnchor="middle" fontSize="9" fill="#92400e">
        {ja ? 'ナフサ / 灯油 / 軽油' : 'Naphtha / Kero / Diesel'}
      </text>

      <rect x="24" y="114" width="150" height="44" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
      <text x="99" y="133" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0c4a6e">
        {ja ? '高圧水素 (H2)' : 'Hydrogen (H2)'}
      </text>
      <text x="99" y="148" textAnchor="middle" fontSize="9" fill="#0369a1">
        {ja ? '水素製造・改質装置より' : 'From H2 / Reformer'}
      </text>

      <line x1="174" y1="64" x2="236" y2="92" stroke="#0f766e" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />
      <line x1="174" y1="136" x2="236" y2="108" stroke="#0369a1" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />

      <rect x="240" y="54" width="150" height="92" rx="10" fill="#f0fdfa" stroke="#0f766e" strokeWidth="2" />
      <text x="315" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#115e59">
        {ja ? '触媒反応器' : 'Catalyst Reactor'}
      </text>
      <text x="315" y="110" textAnchor="middle" fontSize="9" fill="#0f766e">
        {ja ? 'S + H2 → H2S に変換' : 'Converts S + H2 → H2S'}
      </text>

      <line x1="390" y1="78" x2="438" y2="58" stroke="#0f766e" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />
      <line x1="390" y1="122" x2="438" y2="142" stroke="#64748b" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />

      <rect x="442" y="34" width="174" height="46" rx="6" fill="#ecfdf5" stroke="#059669" strokeWidth="1.5" />
      <text x="529" y="54" textAnchor="middle" fontSize="10" fontWeight="700" fill="#065f46">
        {ja ? '低硫黄精製油' : 'Clean Hydrotreated Oil'}
      </text>
      <text x="529" y="69" textAnchor="middle" fontSize="9" fill="#047857">
        {ja ? '出荷・調合へ' : 'To Blending / Drying'}
      </text>

      <rect x="442" y="120" width="174" height="46" rx="6" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" />
      <text x="529" y="140" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
        {ja ? 'H2Sガス → SRUへ' : 'H2S Gas → To SRU'}
      </text>
      <text x="529" y="155" textAnchor="middle" fontSize="9" fill="#475569">
        {ja ? '硫黄として回収' : 'Recovered as solid sulfur'}
      </text>
    </svg>
  );
}

export function CanvasStage({
  route,
  lang,
  onChangeLang,
  engineerMode,
  onToggleEngineerMode,
  selectedCrude,
  onSelectCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  yields,
  activeConstraints,
  onToggleConstraint,
  econSpread,
  onChangeEconSpread,
  activeScenarioId,
  onSelectScenario,
  routeStepIndex,
  onChangeRouteStep,
  selectedMapUnitId,
  onSelectMapUnitId,
  selectedChainNodeId,
  onOpenInspector,
  reduceMotion,
  showQcBranch,
  onToggleQcBranch,
  onNavigate,
}: CanvasStageProps) {
  const {
    catalog,
    canUseDevEditor,
    getConceptById,
    getNodeById,
    getProductById,
    getSectionMeta,
    isEditorUnlocked,
    openEditUnitModal,
    openSectionEditor,
  } = useContent();
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [mobileProductId, setMobileProductId] = useState<string>('jet');
  const isWideScreen = useIsWideScreen(900);
  const editorActive = import.meta.env.DEV && canUseDevEditor && isEditorUnlocked;
  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  const affectedNodes = useMemo(() => {
    const ids = new Set<string>();
    for (const cId of activeConstraints) {
      const c = constraints.find((item) => item.id === cId);
      c?.affected_nodes.forEach((n) => ids.add(n));
    }
    if (activeScenarioId) {
      const s = scenarios.find((item) => item.id === activeScenarioId);
      s?.affected_nodes.forEach((n) => ids.add(n));
    }
    return ids;
  }, [activeConstraints, activeScenarioId]);

  const activeScenario = activeScenarioId
    ? scenarios.find((s) => s.id === activeScenarioId)
    : undefined;

  const toolbarElement = (
    <SimulationToolbar
      lang={lang}
      onChangeLang={onChangeLang}
      engineerMode={engineerMode}
      onToggleEngineerMode={onToggleEngineerMode}
      selectedCrude={selectedCrude}
      onSelectCrude={onSelectCrude}
      keroEndPoint={keroEndPoint}
      onChangeKeroEndPoint={onChangeKeroEndPoint}
      yields={yields}
      activeConstraints={activeConstraints}
      onToggleConstraint={onToggleConstraint}
      econSpread={econSpread}
      onChangeEconSpread={onChangeEconSpread}
      activeScenarioId={activeScenarioId}
      onSelectScenario={onSelectScenario}
    />
  );

  if (route.kind === 'home') {
    const heroMeta = getSectionMeta(
      'hero',
      t.site.title,
      ja
        ? '原油が蒸留塔（CDU）や精製・分解装置を経て製品へ変わる流れを、設備シンボルと製品別ルートで体験できます。'
        : 'Explore how crude oil flows through distillation towers, hydrotreaters, and conversion units across the refinery schematic.'
    );
    const mapMeta = getSectionMeta('map', t.layout.canvas_heading);

    const homeBlocks: Record<'hero' | 'map', ReactNode> = {
      hero: heroMeta.visible ? (
        <section
          key="hero"
          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
                {heroMeta.title}
              </h1>
              <TypicalBadge lang={lang} />
              {editorActive && (
                <button
                  type="button"
                  onClick={() => openSectionEditor('sections')}
                  className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                >
                  <PencilLine className="h-3 w-3" aria-hidden="true" />
                  <span>{ja ? '編集' : 'Edit'}</span>
                </button>
              )}
            </div>
            <p className="max-w-3xl text-xs text-slate-600 dark:text-slate-300">
              {heroMeta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/route/jet/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/route/jet/');
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap dark:bg-sky-600 dark:hover:bg-sky-500"
            >
              <span>{ja ? 'ジェット燃料の経路を辿る' : 'Trace Jet Fuel Route'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href="/crude/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/crude/');
              }}
              className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {ja ? '原油比較・運転条件 (Tier 2)' : 'Crude & Controls (Tier 2)'}
            </a>
          </div>
        </section>
      ) : null,
      map: mapMeta.visible ? (
        isWideScreen ? (
          <div key="map" className="space-y-3">
            <RefineryMapSvg
              lang={lang}
              selectedUnitId={selectedMapUnitId ?? undefined}
              affectedNodes={affectedNodes}
              yields={yields}
              keroEndPoint={keroEndPoint}
              reduceMotion={reduceMotion}
              showQcBranch={showQcBranch}
              showTypicalBadge={false}
              onToggleQcBranch={onToggleQcBranch}
              onSelectUnit={(id) => onSelectMapUnitId(id)}
            />
            <ProductRouteRibbon
              lang={lang}
              isMapOrHome
              onNavigate={onNavigate}
              onOpenInspector={onOpenInspector}
            />
          </div>
        ) : (
          <MobileProductStepView
            key="map-mobile"
            lang={lang}
            activeProductId={mobileProductId}
            onSelectProduct={setMobileProductId}
            onNavigate={onNavigate}
          />
        )
      ) : null,
    };

    const homeOrder = catalog.sectionOrder.filter(
      (secId): secId is 'hero' | 'map' => secId === 'hero' || secId === 'map'
    );

    return (
      <div className="space-y-3">
        {homeOrder.map((secId) => homeBlocks[secId])}
        {!mapMeta.visible && isWideScreen && (
          <ProductRouteRibbon
            lang={lang}
            isMapOrHome
            onNavigate={onNavigate}
            onOpenInspector={onOpenInspector}
          />
        )}
      </div>
    );
  }

  if (route.kind === 'map') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {t.nav.map}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              {ja
                ? '設備シンボルをクリックすると詳細ガイドが開きます。図下のバーから7製品の個別経路へ切り替えられます。'
                : 'Click any unit symbol to inspect it in the Guide Drawer, or select a product route below.'}
            </p>
          </div>
        </div>

        {isWideScreen ? (
          <>
            <RefineryMapSvg
              lang={lang}
              selectedUnitId={selectedMapUnitId ?? undefined}
              affectedNodes={affectedNodes}
              yields={yields}
              keroEndPoint={keroEndPoint}
              reduceMotion={reduceMotion}
              showQcBranch={showQcBranch}
              onToggleQcBranch={onToggleQcBranch}
              onSelectUnit={(id) => onSelectMapUnitId(id)}
            />

            <ProductRouteRibbon
              lang={lang}
              isMapOrHome
              onNavigate={onNavigate}
              onOpenInspector={onOpenInspector}
            />
          </>
        ) : (
          <MobileProductStepView
            lang={lang}
            activeProductId={mobileProductId}
            onSelectProduct={setMobileProductId}
            onNavigate={onNavigate}
          />
        )}
      </div>
    );
  }

  if (route.kind === 'chain') {
    return (
      <div className="space-y-5">
        <ValueChainView
          lang={lang}
          selectedNodeId={selectedChainNodeId}
          affectedNodes={affectedNodes}
          onNavigate={onNavigate}
        />
      </div>
    );
  }

  if (route.kind === 'route') {
    const product = getProductById(route.productId);
    if (!product) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

    const safeIdx = Math.max(0, Math.min(product.route.length - 1, routeStepIndex));
    const activeStepUnitId = product.route[safeIdx];
    const activeStepUnit = getNodeById(activeStepUnitId);
    const scenarioAffectsProduct = activeScenario?.affected_products.includes(product.id);

    return (
      <div className="space-y-4">
        {/* Compact Route Title & Active Step Navigator */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`h-3.5 w-3.5 shrink-0 rounded-sm ${PRODUCT_SWATCH[product.color_token]}`}
                aria-hidden="true"
              />
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100">
                {pickText(product.name, lang)}
                {ja ? 'の経路（L1）' : ' Route (L1)'}
              </h1>
              <StatusBadge status={product.status} verifiedOn={product.verified_on} lang={lang} />
              {scenarioAffectsProduct && activeScenario && (
                <span className="inline-flex items-center gap-1 border border-rose-300 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{pickText(activeScenario.title, lang)}</span>
                </span>
              )}
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {t.site.updated_label}: {product.updated}
              </span>
              {editorActive && (
                <button
                  type="button"
                  onClick={() => openSectionEditor('routes', product.id)}
                  className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                >
                  <PencilLine className="h-3 w-3" aria-hidden="true" />
                  <span>{ja ? '経路・工程を編集' : 'Edit Route'}</span>
                </button>
              )}
            </div>
            {product.note && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {pickText(product.note, lang)}
              </p>
            )}
          </div>

          {/* Active Step Bar with Unit Symbol */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
            {activeStepUnit && (
              <UnitIcon
                unitId={activeStepUnit.id}
                symbolId={catalog.unitSymbols[activeStepUnit.id] ?? activeStepUnit.symbolId}
                role={activeStepUnit.role}
                className="h-7 w-10 shrink-0"
              />
            )}
            <div className="min-w-0 pr-2">
              <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                {ja
                  ? `工程 ${safeIdx + 1} / ${product.route.length}（← → キー）`
                  : `Step ${safeIdx + 1} / ${product.route.length} (Keys ← →)`}
              </div>
              <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                {pickText(activeStepUnit?.name, lang) || activeStepUnitId}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => onChangeRouteStep(Math.max(0, safeIdx - 1))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ja ? '前' : 'Prev'}</span>
              </button>
              <button
                type="button"
                disabled={safeIdx === product.route.length - 1}
                onClick={() => onChangeRouteStep(Math.min(product.route.length - 1, safeIdx + 1))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <span>{ja ? '次' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenInspector}
                className="hidden md:inline-flex min-h-[34px] items-center rounded-md bg-sky-700 px-3 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600"
              >
                {ja ? '詳細を見る' : 'Details'}
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width Hero Refinery Map (>= 900px) or Simplified Vertical Step View (< 900px) */}
        {isWideScreen ? (
          <>
            <RefineryMapSvg
              lang={lang}
              highlightRoute={product.route}
              routeColorToken={product.color_token}
              activeStepUnitId={activeStepUnitId}
              affectedNodes={affectedNodes}
              yields={yields}
              keroEndPoint={keroEndPoint}
              reduceMotion={reduceMotion}
              showQcBranch={showQcBranch}
              onToggleQcBranch={onToggleQcBranch}
              onSelectUnit={(unitId) => {
                const idx = product.route.indexOf(unitId);
                if (idx !== -1) {
                  onChangeRouteStep(idx);
                  onOpenInspector();
                } else {
                  onNavigate(`/unit/${unitId}/`);
                }
              }}
            />

            <ProductRouteRibbon
              lang={lang}
              activeProductId={product.id}
              isMapOrHome={false}
              onNavigate={onNavigate}
              onOpenInspector={onOpenInspector}
            />

            {/* Ordered Step Strip */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {ja ? '工程一覧（順序付き）' : 'Ordered Process Steps'}
              </h2>
              <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {product.route.map((unitId, idx) => {
                  const unit = getNodeById(unitId);
                  const isCurrent = idx === safeIdx;
                  return (
                    <li key={`${unitId}-${idx}`} className="min-w-0">
                      <div
                        className={`flex min-h-[48px] min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                          isCurrent
                            ? 'border-sky-700 bg-sky-50 dark:border-sky-500 dark:bg-sky-950/60'
                            : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          aria-current={isCurrent ? 'step' : undefined}
                          onClick={() => onChangeRouteStep(idx)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                        >
                          <span className="font-mono font-bold text-sky-700 tabular-nums dark:text-sky-400">
                            {idx + 1}.
                          </span>
                          {unit && (
                            <UnitIcon
                              unitId={unit.id}
                              symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                              role={unit.role}
                              className="h-5 w-7 shrink-0"
                            />
                          )}
                          <span
                            className={`truncate ${
                              isCurrent
                                ? 'font-semibold text-sky-950 dark:text-sky-100'
                                : 'font-medium text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {pickText(unit?.name, lang) || unitId}
                          </span>
                        </button>
                        <a
                          href={`/unit/${unitId}/`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/unit/${unitId}/`);
                          }}
                          aria-label={ja ? `${pickText(unit?.name, lang)}の個別ページ` : `Open ${pickText(unit?.name, lang)} page`}
                          className="shrink-0 text-[11px] font-medium text-sky-700 hover:underline dark:text-sky-400"
                        >
                          L1
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </>
        ) : (
          <MobileProductStepView
            lang={lang}
            activeProductId={product.id}
            activeStepIndex={safeIdx}
            onSelectStepIndex={onChangeRouteStep}
            onSelectProduct={(pid) => onNavigate(`/route/${pid}/`)}
            onNavigate={onNavigate}
          />
        )}
      </div>
    );
  }

  if (route.kind === 'unit') {
    const unit = getNodeById(route.unitId);
    if (!unit) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <UnitIcon
                unitId={unit.id}
                symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                role={unit.role}
                className="h-10 w-14 shrink-0"
              />
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {pickText(unit.name, lang)}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {unit.layer} · {t.roles[unit.role]} · {t.site.updated_label}:{' '}
                  <span className="font-mono tabular-nums">{unit.updated}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {editorActive && (
                <>
                  <button
                    type="button"
                    onClick={() => openEditUnitModal(unit.id)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                  >
                    <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ja ? 'この装置を編集' : 'Edit Unit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openSectionEditor('unit-sections')}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span>{ja ? 'セクション編集' : 'Edit Sections'}</span>
                  </button>
                </>
              )}
              <StatusBadge status={unit.status} verifiedOn={unit.verified_on} lang={lang} />
              <TypicalBadge lang={lang} />
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(unit.summary, lang)}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {catalog.unitSectionOrder.map((secKey) => {
              const title = pickText(catalog.unitSectionTitles[secKey], lang);
              const val =
                secKey === 'why_needed'
                  ? unit.why_needed
                  : secKey === 'control_points'
                    ? unit.control_points
                    : secKey === 'troubles'
                      ? unit.troubles
                      : secKey === 'economics_constraint'
                        ? unit.economics_constraint
                        : unit.engineer_note;
              if (!val) return null;
              return (
                <div
                  key={secKey}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    {title}
                  </h2>
                  <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                    {pickText(val, lang)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            {unit.id === 'cdu' && (
              <a
                href="/unit/cdu/inside/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/unit/cdu/inside/');
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ja ? 'CDUの内部図（L2）へズーム' : 'Zoom to CDU Inside (L2)'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={onOpenInspector}
              className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BookOpen className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <span>{ja ? '関連原理・記事を見る' : 'Related Principles & Articles'}</span>
            </button>
            <a
              href="/map/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/map/');
              }}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {ja ? '製油所全体図へ戻る' : 'Back to Refinery Map'}
            </a>
          </div>
        </div>

        {unit.layer === 'L1' && (
          <UnitLocationMinimap
            lang={lang}
            currentUnitId={unit.id}
            showQcBranch={showQcBranch}
            onNavigate={onNavigate}
          />
        )}

        <NodeQuizBlock nodeId={unit.id} lang={lang} />

        {isWideScreen && unit.layer === 'L1' && (
          <RefineryMapSvg
            lang={lang}
            selectedUnitId={unit.id}
            affectedNodes={affectedNodes}
            yields={yields}
            keroEndPoint={keroEndPoint}
            reduceMotion={reduceMotion}
            showQcBranch={showQcBranch}
            onToggleQcBranch={onToggleQcBranch}
            onSelectUnit={(id) => onNavigate(`/unit/${id}/`)}
          />
        )}
      </div>
    );
  }

  if (route.kind === 'unit-inside') {
    const unit = getNodeById(route.unitId);
    if (!unit) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <UnitIcon unitId={unit.id} role={unit.role} className="h-9 w-12 shrink-0" />
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {pickText(unit.name, lang)} — {ja ? '装置内部（L2）' : 'Internal Schematic (L2)'}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.site.updated_label}: <span className="font-mono tabular-nums">{unit.updated}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={unit.status} verifiedOn={unit.verified_on} lang={lang} />
            <button
              type="button"
              onClick={onOpenInspector}
              className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BookOpen className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <span>{t.layout.panel_heading}</span>
            </button>
            <a
              href={`/unit/${unit.id}/`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/unit/${unit.id}/`);
              }}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {ja ? '装置ページ（L1）へ戻る' : 'Back to Unit (L1)'}
            </a>
          </div>
        </div>

        {unit.id === 'cdu' ? (
          <CduInsideSvg
            lang={lang}
            selectedCrude={selectedCrude}
            keroEndPoint={keroEndPoint}
            onChangeKeroEndPoint={onChangeKeroEndPoint}
            yields={yields}
            reduceMotion={reduceMotion}
            onNavigate={onNavigate}
          />
        ) : (
          <MissingDataCard
            lang={lang}
            title={`${pickText(unit.name, lang)} — ${t.states.missing_data}`}
            onNavigate={onNavigate}
          />
        )}

        {unit.layer === 'L1' && (
          <UnitLocationMinimap
            lang={lang}
            currentUnitId={unit.id}
            showQcBranch={showQcBranch}
            onNavigate={onNavigate}
          />
        )}
      </div>
    );
  }

  if (route.kind === 'concept') {
    const concept = getConceptById(route.conceptId);
    if (!concept) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

    const relatedUnits = concept.related_nodes
      .map((id) => getNodeById(id))
      .filter((n): n is NonNullable<typeof n> => Boolean(n));
    const relatedArticles = concept.articles
      .map((id) => getArticleById(id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));

    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {concept.layer} {ja ? '原理カード' : 'Principle Card'}
            </span>
            <div className="flex items-center gap-2">
              {editorActive && (
                <button
                  type="button"
                  onClick={() => openSectionEditor('concepts', concept.id)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                >
                  <PencilLine className="h-3 w-3" aria-hidden="true" />
                  <span>{ja ? '原理を編集' : 'Edit Concept'}</span>
                </button>
              )}
              <span className="font-mono tabular-nums">
                {t.site.updated_label}: {concept.updated}
              </span>
            </div>
          </div>

          <h1 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100">
            {pickText(concept.name, lang)}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(concept.summary, lang)}
          </p>

          <div className="mt-4">
            <ConceptDiagramSvg conceptId={concept.id} lang={lang} />
          </div>

          {concept.mechanism && (
            <div className="mt-4 space-y-1">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {ja ? '仕組み（メカニズム）' : 'How It Works'}
              </h2>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {pickText(concept.mechanism, lang)}
              </p>
            </div>
          )}

          {concept.key_point && (
            <div className="mt-4 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
              <strong className="font-semibold">{ja ? '押さえておくポイント: ' : 'Key Takeaway: '}</strong>
              {pickText(concept.key_point, lang)}
            </div>
          )}

          {relatedUnits.length > 0 && (
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {ja ? '関連する装置（L1）' : 'Related Units (L1)'}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {relatedUnits.map((unit) => (
                  <a
                    key={unit.id}
                    href={`/unit/${unit.id}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/unit/${unit.id}/`);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-medium text-sky-700 hover:bg-slate-50 dark:border-slate-700 dark:text-sky-400 dark:hover:bg-slate-800"
                  >
                    <UnitIcon unitId={unit.id} role={unit.role} className="h-5 w-7 shrink-0" />
                    <span>{pickText(unit.name, lang)}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {relatedArticles.length > 0 && (
            <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {ja ? '深掘り記事' : 'Related Articles'}
              </h2>
              <ul className="mt-2 space-y-1.5 text-xs">
                {relatedArticles.map((art) => (
                  <li key={art.id}>
                    {art.status === 'published' && art.url && isSafeExternalUrl(art.url) ? (
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent('article_clicked', { article: art.id })}
                        className="inline-flex items-center gap-1 text-sky-700 hover:underline dark:text-sky-400"
                      >
                        <span>{art.title}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        [{t.article_badges.planned} Day {art.planned_day}] {art.title}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (route.kind === 'crude') {
    return (
      <CrudeCompareView
        lang={lang}
        selectedCrude={selectedCrude}
        keroEndPoint={keroEndPoint}
        reduceMotion={reduceMotion}
        onSelectCrude={onSelectCrude}
        onNavigate={onNavigate}
        simulationToolbar={toolbarElement}
      />
    );
  }

  if (route.kind === 'articles') {
    return (
      <div className="space-y-6">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {t.nav.articles}
            </h1>
            <TierBadge tier={1} lang={lang} />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {ja
              ? '関連解説記事（note）と、各数値データの出典・ライセンス・確認日の一覧です。'
              : 'Reference reading articles and the complete registry of public standards, assays, licenses, and verification dates.'}
          </p>

          <div className="space-y-2">
            {articles.map((article) => (
              <div
                key={article.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      className={`font-semibold ${
                        article.status === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {article.status === 'published'
                        ? t.article_badges.published
                        : `${t.article_badges.planned}（Day ${article.planned_day}）`}
                    </span>
                    {article.nodes.length > 0 && (
                      <span>· {article.nodes.join(', ')}</span>
                    )}
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {article.title}
                  </h2>
                </div>
                {article.status === 'published' && article.url && isSafeExternalUrl(article.url) ? (
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('article_clicked', { article: article.id })}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-slate-50 dark:border-slate-700 dark:text-sky-400 dark:hover:bg-slate-800"
                  >
                    <span>{ja ? 'noteで読む' : 'Read Article'}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.article_badges.planned}（Day {article.planned_day}）
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {ja ? '出典レジストリ（references.yaml）' : 'Reference Registry (references.yaml)'}
          </h2>
          <div className="space-y-2">
            {references.map((ref) => (
              <div
                key={ref.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-slate-300 bg-slate-100 px-2 py-0.5 font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {t.reference_types[ref.type]}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {ref.title}
                    </span>
                  </div>
                  <span className="font-mono text-slate-500 uppercase dark:text-slate-400">
                    {ref.lang}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-400">
                  <span>
                    {ja ? '発行:' : 'Publisher:'} {ref.publisher}
                  </span>
                  <span className="font-mono tabular-nums">
                    {ja ? '確認日:' : 'Checked:'} {ref.checked}
                  </span>
                  {ref.url && isSafeExternalUrl(ref.url) && (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline dark:text-sky-400"
                    >
                      <span>{ref.url}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <div className="mt-1 text-slate-500 dark:text-slate-400">
                  {ja ? 'ライセンス・権利:' : 'License:'} {ref.license}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (route.kind === 'glossary') {
    const q = glossaryQuery.trim().toLowerCase();

    const filteredGlossary = glossary.filter((item) => {
      if (!q) return true;
      return (
        item.term.ja.toLowerCase().includes(q) ||
        (item.term.en?.toLowerCase().includes(q) ?? false) ||
        item.summary.ja.toLowerCase().includes(q) ||
        (item.summary.en?.toLowerCase().includes(q) ?? false)
      );
    });

    const matchedUnits = q
      ? catalog.nodes.filter(
          (n) =>
            n.name.ja.toLowerCase().includes(q) ||
            (n.name.en?.toLowerCase().includes(q) ?? false) ||
            n.summary.ja.toLowerCase().includes(q) ||
            n.id.toLowerCase().includes(q)
        )
      : [];

    const matchedProducts = q
      ? catalog.products.filter(
          (p) =>
            p.name.ja.toLowerCase().includes(q) ||
            (p.name.en?.toLowerCase().includes(q) ?? false)
        )
      : [];

    const matchedConcepts = q
      ? catalog.concepts.filter(
          (c) =>
            c.name.ja.toLowerCase().includes(q) ||
            (c.name.en?.toLowerCase().includes(q) ?? false)
        )
      : [];

    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.nav.glossary}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {ja
              ? '石油精製の基本用語と、サイト内の装置・製品・原理ページを横断検索できます。'
              : 'Search refining terminology, units, product routes, and principle cards.'}
          </p>
        </div>

        <div role="search" className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={glossaryQuery}
            onChange={(e) => setGlossaryQuery(e.target.value)}
            aria-label={ja ? '用語・装置・製品を検索' : 'Search terms, units, and products'}
            placeholder={
              ja ? 'キーワード検索（例: 蒸留、CDU、硫黄、ジェット、API）' : 'Search (e.g. distillation, CDU, sulfur, jet, API)'
            }
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        {q && (matchedProducts.length > 0 || matchedUnits.length > 0 || matchedConcepts.length > 0) && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 dark:border-sky-900 dark:bg-sky-950/30">
            <h2 className="text-xs font-semibold text-sky-900 dark:text-sky-200">
              {ja ? 'サイト内ページの一致' : 'Matching Pages'}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {matchedProducts.map((p) => (
                <a
                  key={p.id}
                  href={`/route/${p.id}/`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/route/${p.id}/`);
                  }}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-sky-300 bg-white px-3 text-xs font-medium text-sky-800 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300"
                >
                  {t.breadcrumbs.product}: {pickText(p.name, lang)}
                </a>
              ))}
              {matchedUnits.map((u) => {
                const href = u.layer === 'L0' ? getChainNodeHref(u.id) : `/unit/${u.id}/`;
                return (
                  <a
                    key={u.id}
                    href={href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(href);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <UnitIcon
                      unitId={u.id}
                      symbolId={catalog.unitSymbols[u.id] ?? u.symbolId}
                      role={u.role}
                      className="h-4 w-6 shrink-0"
                    />
                    <span>{u.layer}: {pickText(u.name, lang)}</span>
                  </a>
                );
              })}
              {matchedConcepts.map((c) => (
                <a
                  key={c.id}
                  href={`/concept/${c.id}/`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/concept/${c.id}/`);
                  }}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-teal-300 bg-white px-3 text-xs font-medium text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-300"
                >
                  L3: {pickText(c.name, lang)}
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          {filteredGlossary.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {ja ? '一致する用語がありませんでした。' : 'No matching glossary entries found.'}
            </p>
          ) : (
            filteredGlossary.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {pickText(item.term, lang)}
                  </h2>
                  {item.term.en && lang === 'ja' && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {item.term.en}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {pickText(item.summary, lang)}
                </p>
                {item.related_nodes.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {item.related_nodes.map((nodeId) => {
                      const n = getNodeById(nodeId);
                      const href = n?.layer === 'L0' ? getChainNodeHref(nodeId) : `/unit/${nodeId}/`;
                      return (
                        <a
                          key={nodeId}
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(href);
                          }}
                          className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                        >
                          → {pickText(n?.name, lang) || nodeId}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return <MissingDataCard lang={lang} onNavigate={onNavigate} />;
}
