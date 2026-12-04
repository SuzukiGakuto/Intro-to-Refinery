import { ExternalLink, X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { getArticleById, i18nByLang, pickText } from '../data';
import type { Lang } from '../types/data';
import { trackEvent } from '../utils/model';
import { getChainNodeHref, isSafeExternalUrl } from '../utils/router';
import { StatusBadge, TypicalBadge } from './MetaBadges';
import { NodeQuizBlock } from './NodeQuizBlock';
import { UnitIcon, UnitSymbolGroup } from './UnitSymbolSvg';

interface ValueChainViewProps {
  lang: Lang;
  selectedNodeId?: string | null;
  affectedNodes?: Set<string>;
  onNavigate: (path: string) => void;
}

export function ValueChainView({
  lang,
  selectedNodeId,
  affectedNodes,
  onNavigate,
}: ValueChainViewProps) {
  const { catalog } = useContent();
  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const l0Nodes = catalog.nodes.filter((n) => n.layer === 'L0');
  const selectedNode =
    selectedNodeId && selectedNodeId !== 'down-refinery'
      ? l0Nodes.find((n) => n.id === selectedNodeId)
      : undefined;

  const selectedArticles = selectedNode
    ? (selectedNode.articles ?? [])
        .map((id) => getArticleById(id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.nav.chain}（L0）
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {ja
              ? '上流（探鉱・生産）から中流（輸送・備蓄）、下流（製油所・出荷・需要家）までの全体の流れです。要素をクリックするとこの画面内に解説が表示されます。'
              : 'End-to-end petroleum value chain from upstream exploration to downstream refining and demand. Click any block to inspect its details inline.'}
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
            <marker
              id="vc-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerUnits="userSpaceOnUse"
              markerWidth="9"
              markerHeight="9"
              orient="auto-start-reverse"
            >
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
          <path d="M 570 136 L 604 136" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#vc-arrow)" />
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
            const isSelected = selectedNode?.id === box.id;
            const isAffected = affectedNodes?.has(box.id);
            const label = pickText(node.name, lang);
            const short = label.length > (ja ? 10 : 16) ? `${label.slice(0, ja ? 10 : 16)}…` : label;
            const boxH = isRefinery ? 84 : 72;
            const href = getChainNodeHref(box.id);

            return (
              <a
                key={box.id}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(href);
                }}
                aria-label={label}
                aria-current={isSelected ? 'location' : undefined}
                className="cursor-pointer"
              >
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={boxH}
                  rx={8}
                  fill={isSelected ? '#e0f2fe' : isRefinery ? '#e0f2fe' : '#ffffff'}
                  stroke={
                    isAffected
                      ? '#dc2626'
                      : isSelected
                        ? '#0369a1'
                        : isRefinery
                          ? '#0284c7'
                          : '#64748b'
                  }
                  strokeWidth={isSelected || isRefinery || isAffected ? 2.4 : 1.5}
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
                  fontWeight={isSelected || isRefinery ? '700' : '600'}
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

      {/* Inline L0 Detail Panel on /chain/?node={id} */}
      {selectedNode && (
        <section
          aria-label={pickText(selectedNode.name, lang)}
          className="space-y-4 rounded-xl border-2 border-sky-600 bg-white p-5 dark:border-sky-500 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <UnitIcon
                unitId={selectedNode.id}
                symbolId={catalog.unitSymbols[selectedNode.id] ?? selectedNode.symbolId}
                role={selectedNode.role}
                className="h-10 w-14 shrink-0"
              />
              <div>
                <div className="text-xs font-medium text-sky-800 dark:text-sky-300">
                  {selectedNode.layer} · {selectedNode.category} · {t.site.updated_label}:{' '}
                  <span className="font-mono tabular-nums">{selectedNode.updated}</span>
                </div>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                  {pickText(selectedNode.name, lang)}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selectedNode.status} verifiedOn={selectedNode.verified_on} lang={lang} />
              <TypicalBadge lang={lang} />
              <a
                href="/chain/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/chain/');
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ja ? '詳細を閉じる' : 'Close Detail'}</span>
              </a>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {pickText(selectedNode.summary, lang)}
          </p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {selectedNode.why_needed && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {ja ? 'なぜ必要か' : 'Why It Matters'}
                </h3>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                  {pickText(selectedNode.why_needed, lang)}
                </p>
              </div>
            )}
            {selectedNode.control_points && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {ja ? '管理・注目ポイント' : 'Key Control Points'}
                </h3>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                  {pickText(selectedNode.control_points, lang)}
                </p>
              </div>
            )}
            {selectedNode.troubles && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {ja ? '代表的なトラブル・変動要因' : 'Common Disruptions'}
                </h3>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                  {pickText(selectedNode.troubles, lang)}
                </p>
              </div>
            )}
            {selectedNode.economics_constraint && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {ja ? '経済性・制約' : 'Economics & Constraints'}
                </h3>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                  {pickText(selectedNode.economics_constraint, lang)}
                </p>
              </div>
            )}
          </div>

          {selectedArticles.length > 0 && (
            <div className="border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                {ja ? '深掘り記事:' : 'Related Articles:'}{' '}
              </span>
              {selectedArticles.map((art) =>
                art.status === 'published' && art.url && isSafeExternalUrl(art.url) ? (
                  <a
                    key={art.id}
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('article_clicked', { article: art.id })}
                    className="mr-3 inline-flex items-center gap-1 text-sky-700 hover:underline dark:text-sky-400"
                  >
                    <span>{art.title}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : (
                  <span key={art.id} className="mr-3 text-slate-500 dark:text-slate-400">
                    [{t.article_badges.planned} Day {art.planned_day}] {art.title}
                  </span>
                )
              )}
            </div>
          )}

          <NodeQuizBlock nodeId={selectedNode.id} lang={lang} />
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {l0Nodes.map((node, index) => {
          const href = getChainNodeHref(node.id);
          const isSelected = selectedNode?.id === node.id;
          return (
            <a
              key={node.id}
              href={href}
              aria-current={isSelected ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(href);
              }}
              className={`block rounded-xl border p-4 transition-colors ${
                isSelected
                  ? 'border-sky-700 bg-sky-50 dark:border-sky-400 dark:bg-sky-950/50'
                  : node.id === 'down-refinery'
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
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {pickText(node.name, lang)}
                </h2>
                <StatusBadge status={node.status} verifiedOn={node.verified_on} lang={lang} />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {pickText(node.summary, lang)}
              </p>
            </a>
          );
        })}
      </div>
    </div>
  );
}
