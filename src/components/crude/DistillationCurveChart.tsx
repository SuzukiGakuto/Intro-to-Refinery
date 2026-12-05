import { useState } from 'react';
import { i18nByLang } from '../../data';
import type { CutBoundarySet, CurveSamplePoint } from '../../domain/engineering/distillationExplorer';
import type { Lang } from '../../types/data';

interface DistillationCurveChartProps {
  lang: Lang;
  crudeName: string;
  basis: 'wt%' | 'vol%';
  distillationMethod: string;
  curvePoints: CurveSamplePoint[];
  boundaries: CutBoundarySet;
  boundaryMarkers: Array<{
    id: 'gas' | 'naphtha' | 'kero' | 'diesel';
    label: string;
    tempC: number;
    cumYield: number;
  }>;
  compareCurve?: {
    name: string;
    points: CurveSamplePoint[];
  } | null;
}

const VB_W = 760;
const VB_H = 270;
const PAD = { top: 20, right: 24, bottom: 42, left: 56 };
const PLOT_W = VB_W - PAD.left - PAD.right;
const PLOT_H = VB_H - PAD.top - PAD.bottom;
const MIN_TEMP = 0;
const MAX_TEMP = 400;

function xForTemp(t: number): number {
  const ratio = Math.max(0, Math.min(1, (t - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)));
  return PAD.left + ratio * PLOT_W;
}

function yForCum(y: number): number {
  const ratio = Math.max(0, Math.min(1, y / 100));
  return PAD.top + (1 - ratio) * PLOT_H;
}

function buildPolyline(points: CurveSamplePoint[]): string {
  return points.map((p) => `${xForTemp(p.tempC).toFixed(1)},${yForCum(p.cumYield).toFixed(1)}`).join(' ');
}

export function DistillationCurveChart({
  lang,
  crudeName,
  basis,
  distillationMethod,
  curvePoints,
  boundaries,
  boundaryMarkers,
  compareCurve = null,
}: DistillationCurveChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const ja = lang === 'ja';
  const ce = i18nByLang[lang].ui.crude_explorer;

  const ariaLabel = ce.chart_aria_tpl
    .replace('{crude}', crudeName)
    .replace('{basis}', basis);
  const yAxisLabel = ce.chart_y_label_tpl.replace('{basis}', basis);

  const bands = [
    { id: 'gas', from: 0, to: boundaries.gasEndC, fill: 'rgba(100,116,139,0.10)', label: ja ? 'ガス' : 'Gas' },
    { id: 'naphtha', from: boundaries.gasEndC, to: boundaries.naphthaEndC, fill: 'rgba(2,132,199,0.08)', label: ja ? 'ナフサ' : 'Naphtha' },
    { id: 'kero', from: boundaries.naphthaEndC, to: boundaries.keroEndC, fill: 'rgba(13,148,136,0.08)', label: ja ? '灯油' : 'Kero' },
    { id: 'diesel', from: boundaries.keroEndC, to: boundaries.dieselEndC, fill: 'rgba(217,119,6,0.08)', label: ja ? '軽油' : 'Diesel' },
    { id: 'resid', from: boundaries.dieselEndC, to: MAX_TEMP, fill: 'rgba(120,113,108,0.12)', label: ja ? '残油帯' : 'Resid' },
  ];

  const xTicks = [20, 100, 175, 240, 300, 370, 400];
  const yTicks = [0, 20, 40, 60, 80, 100];
  const polyA = buildPolyline(curvePoints);
  const polyB = compareCurve ? buildPolyline(compareCurve.points) : null;
  const activePoint = hoveredIdx !== null ? curvePoints[hoveredIdx] : null;

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-900 dark:text-slate-100">
          {crudeName} · {distillationMethod} ({basis})
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-600" />
            <span>{crudeName}</span>
          </span>
          {compareCurve && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t-2 border-dashed border-amber-600" />
              <span>{compareCurve.name}</span>
            </span>
          )}
          <span className="font-mono text-slate-500 dark:text-slate-400">
            {activePoint
              ? `${activePoint.tempC}°C → ${activePoint.cumYield.toFixed(1)} ${basis}`
              : ce.chart_knots_legend}
          </span>
        </div>
      </div>

      <svg
        data-testid="distillation-curve-svg"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        role="img"
        aria-label={ariaLabel}
        className="mx-auto h-auto max-h-[340px] w-full max-w-[960px] select-none"
      >
        {/* Fraction boiling bands */}
        {bands.map((b) => {
          const x1 = xForTemp(b.from);
          const x2 = xForTemp(b.to);
          const w = Math.max(0, x2 - x1);
          return (
            <g key={b.id}>
              <rect x={x1} y={PAD.top} width={w} height={PLOT_H} fill={b.fill} />
              {w >= 34 && (
                <text
                  x={x1 + w / 2}
                  y={PAD.top + 14}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  className="fill-slate-600 dark:fill-slate-400"
                >
                  {b.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Grid lines */}
        {yTicks.map((yt) => (
          <g key={`y-${yt}`}>
            <line
              x1={PAD.left}
              x2={VB_W - PAD.right}
              y1={yForCum(yt)}
              y2={yForCum(yt)}
              stroke="currentColor"
              strokeWidth="0.7"
              className="text-slate-200 dark:text-slate-800"
            />
            <text
              x={PAD.left - 8}
              y={yForCum(yt) + 3.5}
              textAnchor="end"
              fontSize="10"
              className="fill-slate-500 font-mono dark:fill-slate-400"
            >
              {yt}%
            </text>
          </g>
        ))}

        {xTicks.map((xt) => (
          <g key={`x-${xt}`}>
            <line
              x1={xForTemp(xt)}
              x2={xForTemp(xt)}
              y1={PAD.top}
              y2={PAD.top + PLOT_H}
              stroke="currentColor"
              strokeWidth="0.6"
              strokeDasharray="2 3"
              className="text-slate-200 dark:text-slate-800"
            />
            <text
              x={xForTemp(xt)}
              y={PAD.top + PLOT_H + 16}
              textAnchor="middle"
              fontSize="10"
              className="fill-slate-500 font-mono dark:fill-slate-400"
            >
              {xt}°C
            </text>
          </g>
        ))}

        {/* Axes */}
        <line x1={PAD.left} x2={VB_W - PAD.right} y1={PAD.top + PLOT_H} y2={PAD.top + PLOT_H} stroke="currentColor" strokeWidth="1.2" className="text-slate-400 dark:text-slate-600" />
        <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={PAD.top + PLOT_H} stroke="currentColor" strokeWidth="1.2" className="text-slate-400 dark:text-slate-600" />

        {/* Boundary vertical guides */}
        {boundaryMarkers
          .filter((m) => m.id !== 'gas')
          .map((m) => {
            const mx = xForTemp(m.tempC);
            const color =
              m.id === 'naphtha' ? '#0284c7' : m.id === 'kero' ? '#0d9488' : '#d97706';
            return (
              <line
                key={`guide-${m.id}`}
                x1={mx}
                x2={mx}
                y1={PAD.top + 18}
                y2={PAD.top + PLOT_H}
                stroke={color}
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
            );
          })}

        {/* Compare curve overlay (only when compatible) */}
        {polyB && (
          <polyline
            fill="none"
            stroke="#d97706"
            strokeWidth="2.4"
            strokeDasharray="6 4"
            points={polyB}
          />
        )}

        {/* Primary TBP curve */}
        <polyline fill="none" stroke="#0284c7" strokeWidth="2.8" points={polyA} />

        {/* Measured / defined knot circles */}
        {curvePoints.map((pt, idx) => (
          <circle
            key={`${pt.tempC}-${idx}`}
            cx={xForTemp(pt.tempC)}
            cy={yForCum(pt.cumYield)}
            r={hoveredIdx === idx ? 5.5 : 3.8}
            fill="#0284c7"
            stroke="#ffffff"
            strokeWidth="1.5"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <title>{`${pt.tempC}°C: ${pt.cumYield.toFixed(1)} ${basis}`}</title>
          </circle>
        ))}

        {/* Boundary dots and aligned non-overlapping labels */}
        {(() => {
          const visible = boundaryMarkers.filter((m) => m.id !== 'gas');
          let prevX = -Infinity;
          let prevLane = 0;
          return visible.map((m) => {
            const mx = xForTemp(m.tempC);
            const my = yForCum(m.cumYield);
            const color =
              m.id === 'naphtha' ? '#0284c7' : m.id === 'kero' ? '#0d9488' : '#d97706';
            const lane = mx - prevX < 88 ? (prevLane + 1) % 2 : 0;
            prevX = mx;
            prevLane = lane;
            let labelY = PAD.top + 30 + lane * 13;
            if (Math.abs(my - labelY) < 15) {
              labelY = my + 16;
            }
            const labelX = Math.max(PAD.left + 42, Math.min(VB_W - PAD.right - 42, mx));
            return (
              <g key={m.id}>
                <circle cx={mx} cy={my} r="4.5" fill={color} stroke="#ffffff" strokeWidth="1.5" />
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="3"
                  paintOrder="stroke"
                  className="font-mono dark:stroke-slate-900"
                >
                  {m.tempC}°C ({m.cumYield.toFixed(1)}%)
                </text>
              </g>
            );
          });
        })()}

        {/* Axis labels */}
        <text
          x={PAD.left + PLOT_W / 2}
          y={VB_H - 8}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          className="fill-slate-700 dark:fill-slate-300"
        >
          {ce.chart_x_label}
        </text>
        <text
          x={16}
          y={PAD.top + PLOT_H / 2}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          transform={`rotate(-90 16 ${PAD.top + PLOT_H / 2})`}
          className="fill-slate-700 dark:fill-slate-300"
        >
          {yAxisLabel}
        </text>
      </svg>
    </div>
  );
}
