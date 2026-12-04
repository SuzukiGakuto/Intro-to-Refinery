import { i18nByLang } from '../../data';
import type { Lang } from '../../types/data';

interface MapLegendProps {
  lang: Lang;
  activeStreamColor: string;
  hasActiveProduct: boolean;
}

export function MapLegend({
  lang,
  activeStreamColor,
  hasActiveProduct,
}: MapLegendProps) {
  const mx = i18nByLang[lang].ui.map_explorer;
  const lineColor = hasActiveProduct ? activeStreamColor : '#0284c7';

  return (
    <div
      role="region"
      aria-label={mx.legend_heading}
      data-testid="map-legend"
      className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/90 px-3 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="font-bold text-slate-900 dark:text-slate-100">
          {mx.legend_heading}:
        </span>

        {/* Primary flow */}
        <span className="inline-flex items-center gap-2">
          <svg width="28" height="10" aria-hidden="true">
            <line x1="2" y1="5" x2="21" y2="5" stroke={lineColor} strokeWidth="2.5" />
            <path d="M 19 2 L 26 5 L 19 8 z" fill={lineColor} />
          </svg>
          <span>{mx.legend_primary_flow}</span>
        </span>

        {/* Branch / converging flow */}
        <span className="inline-flex items-center gap-2">
          <svg width="28" height="10" aria-hidden="true">
            <line
              x1="2"
              y1="5"
              x2="21"
              y2="5"
              stroke={lineColor}
              strokeWidth="2.2"
              strokeDasharray="6 2.5"
            />
            <path d="M 19 2 L 26 5 L 19 8 z" fill={lineColor} />
          </svg>
          <span>{mx.legend_branch_flow}</span>
        </span>

        {/* Optional / config-dependent */}
        <span className="inline-flex items-center gap-2">
          <svg width="28" height="10" aria-hidden="true">
            <rect
              x="2"
              y="1.5"
              width="24"
              height="7"
              rx="2"
              fill="none"
              stroke="#64748b"
              strokeWidth="1.4"
              strokeDasharray="3.5 2.5"
            />
          </svg>
          <span>{mx.legend_optional_flow}</span>
        </span>

        {/* Supporting utility */}
        <span className="inline-flex items-center gap-2">
          <svg width="28" height="10" aria-hidden="true">
            <line
              x1="2"
              y1="5"
              x2="21"
              y2="5"
              stroke="#0e7490"
              strokeWidth="2.2"
              strokeDasharray="2 2.5"
            />
            <path d="M 19 2 L 26 5 L 19 8 z" fill="#0e7490" />
          </svg>
          <span>{mx.legend_utility_flow}</span>
        </span>

        {/* Constraint affected */}
        <span className="inline-flex items-center gap-2">
          <svg width="20" height="12" aria-hidden="true">
            <rect
              x="2"
              y="2"
              width="16"
              height="8"
              rx="2"
              fill="none"
              stroke="#dc2626"
              strokeWidth="1.8"
              strokeDasharray="3.5 2"
            />
          </svg>
          <span>{mx.legend_affected_unit}</span>
        </span>
      </div>

      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        {mx.legend_recycle_note}
      </p>
    </div>
  );
}
