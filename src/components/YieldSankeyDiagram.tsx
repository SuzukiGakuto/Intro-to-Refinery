import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang, knobs, pickText } from '../data';
import type { CrudeItem, Lang } from '../types/data';
import type { FractionYieldResult } from '../utils/model';
import { buildYieldSankeyLayout, type SankeyFractionId } from '../utils/sankeyModel';
import { ModelClassificationBadge } from './DataProvenanceBlock';
import { SourceButton, StatusBadge, TierBadge, UnverifiedSourceBadge } from './MetaBadges';

interface YieldSankeyDiagramProps {
  lang: Lang;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  yields: FractionYieldResult;
  onNavigate: (path: string) => void;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function YieldSankeyDiagram({
  lang,
  selectedCrude,
  keroEndPoint,
  yields,
  onNavigate,
}: YieldSankeyDiagramProps) {
  const { getNodeById } = useContent();
  const containerRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const [hoveredBandId, setHoveredBandId] = useState<SankeyFractionId | null>(null);

  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 0) {
        setMeasuredWidth((prev) => (prev === w ? prev : w));
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const effectiveWidth = measuredWidth ?? 760;
  const prevWidthRef = useRef(effectiveWidth);
  const isResizing = prevWidthRef.current !== effectiveWidth;

  useIsomorphicLayoutEffect(() => {
    prevWidthRef.current = effectiveWidth;
  }, [effectiveWidth]);

  const ja = lang === 'ja';
  const knob = knobs[0];
  const cduNode = getNodeById('cdu');
  const layout = buildYieldSankeyLayout(selectedCrude, yields, keroEndPoint, knob, effectiveWidth);
  const hoveredBand = hoveredBandId
    ? layout.bands.find((b) => b.id === hoveredBandId)
    : undefined;

  const ribbonTransition = isResizing
    ? { duration: 0 }
    : { duration: 0.36, ease: [0.16, 1, 0.3, 1] as const };
  const residueCut = selectedCrude.provenance?.residue_cut_c ?? knob.atm_end_c;
  const labelOffset = layout.showSideFeed ? 10 : 8;
  const minTargetHeight = layout.showSideFeed ? 6 : 8;

  return (
    <section
      aria-label={ja ? '留分別歩留まりサンキー図' : 'Distillation Yield Sankey Diagram'}
      data-testid="yield-sankey"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ja
              ? '歩留まりサンキー図（CDU 留分分配・wt%）'
              : 'CDU Yield Allocation Sankey (wt%)'}
          </h2>
          <TierBadge tier={selectedCrude.tier} lang={lang} />
          <ModelClassificationBadge
            modelClassification={
              selectedCrude.provenance?.source_verified && selectedCrude.tier === 1
                ? 'simplified_engineering_calculation'
                : 'illustrative_conceptual_model'
            }
            lang={lang}
          />
          {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
          <StatusBadge status={cduNode?.status} verifiedOn={cduNode?.verified_on} lang={lang} />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            {selectedCrude.name} · {keroEndPoint}°C {ja ? 'カット' : 'cut'}
          </span>
          <SourceButton sourceId={selectedCrude.source} checked={selectedCrude.checked} lang={lang} />
          <SourceButton sourceId={knob.source} checked={knob.checked} lang={lang} />
        </div>
      </div>

      <div ref={containerRef} className="w-full">
        {!layout.showSideFeed && (
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {selectedCrude.name}
              </span>
              <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                {`100.0 wt% (${ja ? '原油投入' : 'Feed'})`}
              </span>
            </div>
            <span className="text-[11px] text-slate-600 dark:text-slate-400">
              {`API ${selectedCrude.api ?? '—'} · S ${selectedCrude.sulfur_wt ?? '—'} mass% · ${
                ja ? `残油 >${residueCut}℃` : `Residue >${residueCut}°C`
              }`}
            </span>
          </div>
        )}

        <svg
          viewBox={`0 0 ${layout.viewBoxWidth} ${layout.viewBoxHeight}`}
          role="img"
          aria-label={
            ja
              ? `${selectedCrude.name} の留分別歩留まりサンキー図（灯油終点 ${keroEndPoint}℃）`
              : `Yield Sankey diagram for ${selectedCrude.name} at ${keroEndPoint}°C kerosene cut`
          }
          data-testid="yield-sankey-svg"
          className="mx-auto block h-auto w-full max-w-[960px]"
        >
          <rect
            x={layout.sourceX}
            y={layout.sourceTopY}
            width={layout.sourceWidth}
            height={layout.sourceBottomY - layout.sourceTopY}
            rx={4}
            fill="#0f172a"
          />

          {layout.showSideFeed && (
            <>
              <text
                x={layout.sourceX - 10}
                y={layout.viewBoxHeight / 2 - 18}
                textAnchor="end"
                fontSize="12"
                fontWeight="700"
                className="fill-slate-900 dark:fill-slate-100"
              >
                {selectedCrude.name}
              </text>
              <text
                x={layout.sourceX - 10}
                y={layout.viewBoxHeight / 2 - 2}
                textAnchor="end"
                fontSize="10"
                className="fill-slate-600 dark:fill-slate-400"
              >
                {`API ${selectedCrude.api ?? '—'} · S ${selectedCrude.sulfur_wt ?? '—'} mass%`}
              </text>
              <text
                x={layout.sourceX - 10}
                y={layout.viewBoxHeight / 2 + 15}
                textAnchor="end"
                fontSize="11"
                fontWeight="700"
                fill="#0369a1"
              >
                {`100.0 wt% (${ja ? '原油投入' : 'Feed'})`}
              </text>
              <text
                x={layout.sourceX - 12}
                y={layout.viewBoxHeight / 2 + 31}
                textAnchor="end"
                fontSize="10"
                className="fill-slate-500 dark:fill-slate-400"
              >
                {ja
                  ? `残油基準: >${residueCut}℃ (wt%)`
                  : `Residue >${residueCut}°C (wt%)`}
              </text>
            </>
          )}

          {layout.bands.map((band) => {
            const isHovered = hoveredBandId === band.id;
            const dimmed = hoveredBandId !== null && !isHovered;
            const labelX = layout.targetX + layout.targetWidth + labelOffset;

            return (
              <g key={band.id}>
                <m.rect
                  x={layout.sourceX + 2}
                  width={layout.sourceWidth - 4}
                  rx={2}
                  fill={band.fill}
                  initial={false}
                  animate={{
                    y: band.leftY0,
                    height: Math.max(2, band.leftY1 - band.leftY0),
                    opacity: dimmed ? 0.35 : 0.92,
                  }}
                  transition={ribbonTransition}
                />

                <m.path
                  d={band.pathD}
                  fill={band.fill}
                  stroke={band.stroke}
                  strokeWidth={isHovered ? 1.5 : 0.6}
                  initial={false}
                  animate={{
                    d: band.pathD,
                    fillOpacity: isHovered ? 0.56 : dimmed ? 0.14 : 0.36,
                    strokeOpacity: isHovered ? 0.95 : dimmed ? 0.25 : 0.65,
                  }}
                  transition={ribbonTransition}
                  onMouseEnter={() => setHoveredBandId(band.id)}
                  onMouseLeave={() => setHoveredBandId(null)}
                  className="cursor-pointer"
                />

                <m.rect
                  x={layout.targetX}
                  width={layout.targetWidth}
                  rx={4}
                  fill={band.fill}
                  initial={false}
                  animate={{
                    y: band.rightY0,
                    height: Math.max(minTargetHeight, band.rightY1 - band.rightY0),
                    opacity: dimmed ? 0.4 : 1,
                  }}
                  transition={ribbonTransition}
                  onMouseEnter={() => setHoveredBandId(band.id)}
                  onMouseLeave={() => setHoveredBandId(null)}
                />

                <a
                  href={band.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(band.href);
                  }}
                  onMouseEnter={() => setHoveredBandId(band.id)}
                  onMouseLeave={() => setHoveredBandId(null)}
                  onFocus={() => setHoveredBandId(band.id)}
                  onBlur={() => setHoveredBandId(null)}
                  aria-label={`${pickText(band.label, lang)} ${band.weightWt} wt% — ${pickText(band.downstreamLabel, lang)}`}
                  className="cursor-pointer focus:outline-none"
                >
                  <text
                    x={labelX}
                    y={band.midYRight - 2}
                    fontSize="11.5"
                    fontWeight="700"
                    className="fill-slate-900 dark:fill-slate-100"
                  >
                    {`${pickText(band.label, lang)} `}
                    <tspan fill={band.textColor} fontFamily="monospace">
                      {band.weightWt.toFixed(1)}%
                    </tspan>
                  </text>
                  <text
                    x={labelX}
                    y={band.midYRight + 11}
                    fontSize="9.5"
                    className="fill-slate-600 dark:fill-slate-400"
                  >
                    {`${band.cutRangeLabel} → ${pickText(band.downstreamLabel, lang)}`}
                  </text>
                </a>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive readout / downstream quick strip */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950">
        {hoveredBand ? (
          <div className="flex flex-wrap items-center gap-2 text-slate-800 dark:text-slate-200">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: hoveredBand.fill }}
              aria-hidden="true"
            />
            <strong>{pickText(hoveredBand.label, lang)}</strong>
            <span className="font-mono font-bold tabular-nums">
              {hoveredBand.weightWt.toFixed(1)} wt%
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              ({hoveredBand.cutRangeLabel})
            </span>
            <a
              href={hoveredBand.href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(hoveredBand.href);
              }}
              className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline dark:text-sky-400"
            >
              <span>{pickText(hoveredBand.downstreamLabel, lang)}</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <span className="text-slate-600 dark:text-slate-400">
            {ja
              ? `合計 ${layout.totalWt.toFixed(1)} wt%（端数丸め含む）。上の油種選択・灯油カットスライダーを動かすと帯が再配分され、右側の装置名からL1詳細へ移動できます。`
              : `Total ${layout.totalWt.toFixed(1)} wt% (rounded). Adjust crude selection or cut slider above to reallocate streams; click a downstream unit to inspect L1.`}
          </span>
        )}
        <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
          {i18nByLang[lang].tiers.tier2}
        </span>
      </div>
    </section>
  );
}
