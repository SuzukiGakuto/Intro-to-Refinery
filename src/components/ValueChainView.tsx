import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import type { Lang } from '../types/data';
import { TypicalBadge } from './MetaBadges';
import { UnitIcon, UnitSymbolGroup } from './UnitSymbolSvg';

interface ValueChainViewProps {
  lang: Lang;
  affectedNodes?: Set<string>;
  onNavigate: (path: string) => void;
}

export function ValueChainView({ lang, affectedNodes, onNavigate }: ValueChainViewProps) {
  const { catalog } = useContent();
  const ja = lang === 'ja';
  const l0Nodes = catalog.nodes.filter((n) => n.layer === 'L0');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {i18nByLang[lang].nav.chain}（L0）
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {ja
              ? '上流（探鉱・生産）から中流（輸送・備蓄）、下流（製油所・出荷・需要家）までの全体の流れです。'
              : 'End-to-end petroleum value chain from upstream exploration through midstream transport to downstream refining and demand.'}
          </p>
        </div>
        <TypicalBadge lang={lang} />
      </div>

      {/* L0 Horizontal Flow SVG with Equipment Silhouettes */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <svg
          viewBox="0 0 1120 265"
          role="img"
          aria-label={ja ? '石油産業バリューチェン図' : 'Petroleum value chain diagram'}
          className="h-auto w-full min-w-[780px]"
        >
          <defs>
            <marker id="vc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369a1" />
            </marker>
          </defs>

          {/* Upstream / Midstream / Downstream band labels */}
          <text x="128" y="24" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
            {ja ? '上流 (Upstream)' : 'Upstream'}
          </text>
          <text x="468" y="24" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
            {ja ? '中流 (Midstream)' : 'Midstream'}
          </text>
          <text x="860" y="24" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0369a1">
            {ja ? '下流 (Downstream)' : 'Downstream'}
          </text>

          {/* Curved Stream Connections */}
          <path d="M 122 136 L 148 136" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
          <path d="M 254 120 C 272 120, 272 86, 290 86" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
          <path d="M 254 152 C 272 152, 272 184, 290 184" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
          <path d="M 412 86 C 430 86, 430 120, 448 120" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
          <path d="M 412 184 C 430 184, 430 152, 448 152" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
          <path d="M 570 136 L 604 136" fill="none" stroke="#0369a1" strokeWidth="2.5" markerEnd="url(#vc-arrow)" />
          <path d="M 744 120 C 762 120, 762 86, 780 86" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
          <path d="M 744 152 C 762 152, 762 184, 780 184" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
          <path d="M 902 184 L 936 184" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />

          {[
            { id: 'up-explore', x: 16, y: 100, w: 106 },
            { id: 'up-produce', x: 148, y: 100, w: 106 },
            { id: 'mid-pipeline', x: 290, y: 50, w: 122 },
            { id: 'mid-tanker', x: 290, y: 148, w: 122 },
            { id: 'mid-storage', x: 448, y: 100, w: 122 },
            { id: 'down-refinery', x: 604, y: 94, w: 140 },
            { id: 'down-petchem', x: 780, y: 50, w: 122 },
            { id: 'down-distribution', x: 780, y: 148, w: 122 },
            { id: 'down-demand', x: 936, y: 148, w: 164 },
          ].map((box) => {
            const node = l0Nodes.find((n) => n.id === box.id);
            if (!node) return null;
            const isRefinery = box.id === 'down-refinery';
            const isAffected = affectedNodes?.has(box.id);
            const label = pickText(node.name, lang);
            const short = label.length > (ja ? 10 : 16) ? `${label.slice(0, ja ? 10 : 16)}…` : label;
            const boxH = isRefinery ? 84 : 72;

            return (
              <a
                key={box.id}
                href={isRefinery ? '/map/' : `/unit/${box.id}/`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(isRefinery ? '/map/' : `/unit/${box.id}/`);
                }}
                aria-label={label}
                className="cursor-pointer"
              >
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={boxH}
                  rx={8}
                  fill={isRefinery ? '#e0f2fe' : '#ffffff'}
                  stroke={isAffected ? '#dc2626' : isRefinery ? '#0284c7' : '#64748b'}
                  strokeWidth={isRefinery || isAffected ? 2.2 : 1.5}
                />
                <UnitSymbolGroup
                  unitId={box.id}
                  role={node.role}
                  cx={box.x + box.w / 2}
                  y={box.y + 6}
                />
                <text
                  x={box.x + box.w / 2}
                  y={box.y + (isRefinery ? 56 : 51)}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isRefinery ? '700' : '600'}
                  fill="#0f172a"
                >
                  {short}
                </text>
                <text
                  x={box.x + box.w / 2}
                  y={box.y + (isRefinery ? 71 : 64)}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="#475569"
                >
                  {isRefinery ? (ja ? '主対象（クリックでL1）' : 'Core (Open L1)') : node.category}
                </text>
              </a>
            );
          })}
        </svg>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {l0Nodes.map((node, index) => (
          <a
            key={node.id}
            href={node.id === 'down-refinery' ? '/map/' : `/unit/${node.id}/`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(node.id === 'down-refinery' ? '/map/' : `/unit/${node.id}/`);
            }}
            className={`block rounded-xl border p-4 transition-colors ${
              node.id === 'down-refinery'
                ? 'border-sky-600 bg-sky-50/70 hover:bg-sky-50 dark:border-sky-500 dark:bg-sky-950/30'
                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {String(index + 1).padStart(2, '0')} · {node.category}
              </span>
              <UnitIcon unitId={node.id} role={node.role} className="h-6 w-9 shrink-0" />
            </div>
            <h2 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              {pickText(node.name, lang)}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {pickText(node.summary, lang)}
            </p>
          </a>
        ))}
      </div>
    </div>
  );
}
