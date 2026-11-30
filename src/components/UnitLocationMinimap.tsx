import { Compass, MapPin } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import type { Lang } from '../types/data';
import {
  cellToPosition,
  getUnitBoxMap,
  MAP_NODE_H,
  MAP_NODE_W,
  MAP_VIEW_H,
  MAP_VIEW_W,
} from '../utils/editorContent';
import { routeMapEdges } from '../utils/mapRouting';
import { StatusBadge } from './MetaBadges';

interface UnitLocationMinimapProps {
  lang: Lang;
  currentUnitId: string;
  showQcBranch?: boolean;
  onNavigate: (path: string) => void;
}

export function UnitLocationMinimap({
  lang,
  currentUnitId,
  showQcBranch = true,
  onNavigate,
}: UnitLocationMinimapProps) {
  const { catalog, getNodeById } = useContent();
  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  const l1Nodes = catalog.nodes.filter((n) => n.layer === 'L1');
  const l1Edges = catalog.edges.filter((e) => e.layer === 'L1');
  const currentUnit = getNodeById(currentUnitId);
  if (!currentUnit) return null;

  const unitBoxMap = getUnitBoxMap(l1Nodes, catalog.unitPositions);
  const visibleNodeIds = new Set(
    l1Nodes
      .filter((n) => showQcBranch || n.id !== 'qc-release')
      .map((n) => n.id)
  );
  const routedEdges = routeMapEdges(l1Edges, unitBoxMap, visibleNodeIds);

  const upstreamIds = new Set<string>();
  const downstreamIds = new Set<string>();
  for (const edge of l1Edges) {
    if (!visibleNodeIds.has(edge.from) || !visibleNodeIds.has(edge.to)) continue;
    if (edge.to === currentUnitId) upstreamIds.add(edge.from);
    if (edge.from === currentUnitId) downstreamIds.add(edge.to);
  }

  const upstreamUnits = Array.from(upstreamIds)
    .map((id) => getNodeById(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));
  const downstreamUnits = Array.from(downstreamIds)
    .map((id) => getNodeById(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  const currentCell = unitBoxMap[currentUnitId];
  const currentPos = currentCell ? cellToPosition(currentCell) : null;

  return (
    <aside
      aria-label={ja ? '製油所内の現在地ミニマップ' : 'Refinery Location Minimap'}
      data-testid="unit-location-minimap"
      className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Compass className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ja ? '全体図での現在地（ミニマップ）' : 'Current Location in Refinery Map'}
          </h2>
          <span className="inline-flex items-center gap-1 border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            <span>{ja ? '現在地:' : 'Here:'} {pickText(currentUnit.name, lang)}</span>
          </span>
          <StatusBadge status={currentUnit.status} verifiedOn={currentUnit.verified_on} lang={lang} />
        </div>

        <a
          href="/map/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/map/');
          }}
          className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
        >
          {ja ? '全体図（L0/L1）を開く →' : 'Open Full Map →'}
        </a>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
        {/* Compact SVG Minimap */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-950/70">
            <svg
              viewBox={`0 0 ${MAP_VIEW_W} ${MAP_VIEW_H}`}
              role="img"
              aria-label={
                ja
                  ? `${pickText(currentUnit.name, lang)} の製油所内位置ミニマップ`
                  : `Refinery minimap showing ${pickText(currentUnit.name, lang)}`
              }
              className="h-auto w-full"
            >
              {/* Edges */}
              {l1Edges.map((edge) => {
                if (!visibleNodeIds.has(edge.from) || !visibleNodeIds.has(edge.to)) return null;
                const routed = routedEdges.get(edge.id);
                if (!routed) return null;
                const isConnected = edge.from === currentUnitId || edge.to === currentUnitId;
                return (
                  <path
                    key={edge.id}
                    d={routed.pathD}
                    fill="none"
                    stroke={isConnected ? '#0284c7' : '#cbd5e1'}
                    strokeWidth={isConnected ? 4.5 : 2}
                    strokeOpacity={isConnected ? 0.95 : 0.65}
                  />
                );
              })}

              {/* Unit boxes */}
              {l1Nodes.map((node) => {
                if (!visibleNodeIds.has(node.id)) return null;
                const cell = unitBoxMap[node.id];
                if (!cell) return null;
                const pos = cellToPosition(cell);
                const isCurrent = node.id === currentUnitId;
                const isNeighbor = upstreamIds.has(node.id) || downstreamIds.has(node.id);
                const label = pickText(node.name, lang);
                const shortLabel = label.length > 9 ? `${label.slice(0, 9)}…` : label;

                return (
                  <a
                    key={node.id}
                    href={`/unit/${node.id}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/unit/${node.id}/`);
                    }}
                    aria-label={`${label} (${isCurrent ? (ja ? '現在地' : 'Current') : t.roles[node.role]})`}
                  >
                    <rect
                      x={pos.x}
                      y={pos.y}
                      width={MAP_NODE_W}
                      height={MAP_NODE_H}
                      rx={10}
                      fill={isCurrent ? '#0284c7' : isNeighbor ? '#e0f2fe' : '#ffffff'}
                      stroke={isCurrent ? '#0c4a6e' : isNeighbor ? '#0284c7' : '#94a3b8'}
                      strokeWidth={isCurrent ? 4 : isNeighbor ? 2.5 : 1.5}
                    />
                    <text
                      x={pos.x + MAP_NODE_W / 2}
                      y={pos.y + MAP_NODE_H / 2 + 5}
                      textAnchor="middle"
                      fontSize={isCurrent ? 16 : 13.5}
                      fontWeight={isCurrent ? 800 : 600}
                      fill={isCurrent ? '#ffffff' : isNeighbor ? '#0c4a6e' : '#475569'}
                    >
                      {shortLabel}
                    </text>
                  </a>
                );
              })}

              {/* Clear radar ring on current location */}
              {currentPos && (
                <rect
                  x={currentPos.x - 8}
                  y={currentPos.y - 8}
                  width={MAP_NODE_W + 16}
                  height={MAP_NODE_H + 16}
                  rx={14}
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth={3.5}
                  strokeDasharray="10 6"
                  pointerEvents="none"
                />
              )}
            </svg>
          </div>
        </div>

        {/* Upstream / Downstream Quick Jump Neighbors */}
        <div className="space-y-3 text-xs lg:col-span-5">
          <div>
            <div className="mb-1.5 font-semibold text-slate-700 dark:text-slate-300">
              {ja ? '上流からの流れ（入力元）' : 'Upstream Inputs'}
            </div>
            {upstreamUnits.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {upstreamUnits.map((u) => (
                  <a
                    key={u.id}
                    href={`/unit/${u.id}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/unit/${u.id}/`);
                    }}
                    className="inline-flex min-h-[32px] items-center rounded-md border border-slate-300 bg-slate-50 px-2.5 font-medium text-sky-700 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
                  >
                    ← {pickText(u.name, lang)}
                  </a>
                ))}
              </div>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                {ja ? '最上流（原油受入側）' : 'Entry point'}
              </span>
            )}
          </div>

          <div>
            <div className="mb-1.5 font-semibold text-slate-700 dark:text-slate-300">
              {ja ? '下流への流れ（出力先）' : 'Downstream Targets'}
            </div>
            {downstreamUnits.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {downstreamUnits.map((u) => (
                  <a
                    key={u.id}
                    href={`/unit/${u.id}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/unit/${u.id}/`);
                    }}
                    className="inline-flex min-h-[32px] items-center rounded-md border border-slate-300 bg-slate-50 px-2.5 font-medium text-sky-700 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
                  >
                    {pickText(u.name, lang)} →
                  </a>
                ))}
              </div>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                {ja ? '最下流（出荷・用役側）' : 'Terminal / utility endpoint'}
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
