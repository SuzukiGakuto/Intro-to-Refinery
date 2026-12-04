import { useContent } from '../../context/ContentContext';
import { i18nByLang, pickText } from '../../data';
import type { Lang, NodeItem } from '../../types/data';
import { getUnitProcessSection } from '../../utils/refineryGraph';
import { UnitIcon } from '../UnitSymbolSvg';

interface MapStatusBarProps {
  lang: Lang;
  hoveredNode?: NodeItem;
  defaultDescription: string;
}

export function MapStatusBar({ lang, hoveredNode, defaultDescription }: MapStatusBarProps) {
  const { catalog } = useContent();
  const mx = i18nByLang[lang].ui.map_explorer;

  return (
    <div
      aria-live="polite"
      className="mt-3 flex min-h-[38px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
    >
      {hoveredNode ? (
        <div className="flex flex-wrap items-center gap-2">
          <UnitIcon
            unitId={hoveredNode.id}
            symbolId={catalog.unitSymbols[hoveredNode.id] ?? hoveredNode.symbolId}
            role={hoveredNode.role}
            className="h-6 w-9 shrink-0"
          />
          <span>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {pickText(hoveredNode.name, lang)}
            </strong>
            {' · '}
            <span className="text-slate-500 dark:text-slate-400">
              {pickText(getUnitProcessSection(hoveredNode.id, hoveredNode.role).label, lang)}
            </span>
            {' — '}
            {pickText(hoveredNode.summary, lang)}
          </span>
        </div>
      ) : (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
          <span>{defaultDescription}</span>
          <span className="hidden text-[11px] sm:inline">{mx.hover_select_hint}</span>
        </div>
      )}
    </div>
  );
}
