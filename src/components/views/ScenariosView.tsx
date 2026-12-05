import { ArrowLeftRight, Compass, GitBranch, Layers, Sliders } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { constraints, economics, formatText, i18nByLang, pickText, scenarios } from '../../data';
import type { Lang } from '../../types/data';
import { evaluateEconomicsDirection } from '../../utils/model';
import { DEFAULT_L0_NODE_IDS, getChainNodeHref } from '../../utils/router';
import { DataProvenanceBlock } from '../DataProvenanceBlock';
import { SourceButton, TierBadge } from '../MetaBadges';

interface ScenariosViewProps {
  lang: Lang;
  activeConstraints: string[];
  onToggleConstraint: (id: string) => void;
  econSpread: number;
  onChangeEconSpread: (val: number) => void;
  activeScenarioId: string | null;
  onSelectScenario: (id: string | null) => void;
  affectedNodes: Set<string>;
  onNavigate: (path: string) => void;
}

export function ScenariosView({
  lang,
  activeConstraints,
  onToggleConstraint,
  econSpread,
  onChangeEconSpread,
  activeScenarioId,
  onSelectScenario,
  affectedNodes,
  onNavigate,
}: ScenariosViewProps) {
  const { getNodeById, getProductById } = useContent();
  const t = i18nByLang[lang];
  const tb = t.ui.toolbar;
  const v = t.ui.views;

  const econDir = evaluateEconomicsDirection(econSpread, economics);
  const econDirLabel =
    econDir === 'jet'
      ? tb.econ_dir_jet
      : econDir === 'diesel'
        ? tb.econ_dir_diesel
        : tb.econ_dir_neutral;

  const activeScenario = activeScenarioId
    ? scenarios.find((s) => s.id === activeScenarioId)
    : undefined;

  const resolveNodeLink = (nodeId: string) => {
    const node = getNodeById(nodeId);
    const isL0 = node?.layer === 'L0' || DEFAULT_L0_NODE_IDS.has(nodeId);
    const href = isL0 ? getChainNodeHref(nodeId) : `/unit/${encodeURIComponent(nodeId)}/`;
    const label = node ? pickText(node.name, lang) : nodeId;
    return { href, label };
  };

  const renderNodeChips = (nodeIds: string[]) => (
    <div className="flex flex-wrap gap-1.5">
      {nodeIds.map((nodeId) => {
        const { href, label } = resolveNodeLink(nodeId);
        return (
          <a
            key={nodeId}
            href={href}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(href);
            }}
            className="inline-flex min-h-[28px] items-center rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-sky-800 hover:border-sky-600 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:border-sky-500 dark:hover:bg-sky-950/60"
          >
            {label}
          </a>
        );
      })}
    </div>
  );

  const affectedNodeList = Array.from(affectedNodes);
  const signedSpread = econSpread > 0 ? `+${econSpread}` : `${econSpread}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          {t.nav.scenarios}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {v.scenarios_intro}
        </p>
      </div>

      {/* Live Impact Summary Strip */}
      <section
        aria-label={v.scenarios_impact_heading}
        className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {v.scenarios_impact_heading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/map/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/map/');
              }}
              className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {v.scenarios_open_map}
            </a>
            <a
              href="/chain/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/chain/');
              }}
              className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {v.scenarios_open_chain}
            </a>
          </div>
        </div>

        {affectedNodeList.length > 0 || activeScenario ? (
          <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
            {affectedNodeList.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  {v.scenarios_affected_units}
                </div>
                {renderNodeChips(affectedNodeList)}
              </div>
            )}

            {activeScenario && activeScenario.affected_products.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  {v.scenarios_affected_products}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeScenario.affected_products.map((productId) => {
                    const product = getProductById(productId);
                    const href = `/route/${encodeURIComponent(productId)}/`;
                    return (
                      <a
                        key={productId}
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(href);
                        }}
                        className="inline-flex min-h-[28px] items-center rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                      >
                        {product ? pickText(product.name, lang) : productId}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            {v.scenarios_impact_none}
          </p>
        )}
      </section>

      {/* F-09 Constraints Section */}
      <section
        aria-labelledby="heading-constraints"
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-rose-700 dark:text-rose-400" aria-hidden="true" />
          <h2 id="heading-constraints" className="text-base font-bold text-slate-900 dark:text-slate-100">
            {tb.tab_constraints}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {constraints.map((c) => {
            const active = activeConstraints.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleConstraint(c.id)}
                className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-rose-600 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-100'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {pickText(c.label, lang)}
              </button>
            );
          })}
        </div>

        {activeConstraints.length > 0 ? (
          <div className="space-y-2.5">
            {constraints
              .filter((c) => activeConstraints.includes(c.id))
              .map((c) => (
                <div
                  key={c.id}
                  className="space-y-2 rounded-lg border border-rose-200 bg-rose-50/40 p-3 text-xs dark:border-rose-900 dark:bg-rose-950/30"
                >
                  <div className="font-semibold text-rose-900 dark:text-rose-200">
                    {pickText(c.message, lang)}
                  </div>
                  <div className="text-slate-700 dark:text-slate-300">
                    {c.chain_steps[lang].join(' → ')}
                  </div>
                  {c.affected_nodes.length > 0 && renderNodeChips(c.affected_nodes)}
                </div>
              ))}
          </div>
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {tb.constraints_empty_hint}
          </p>
        )}
      </section>

      {/* F-10 Economics Section */}
      <section
        aria-labelledby="heading-economics"
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <h2 id="heading-economics" className="text-base font-bold text-slate-900 dark:text-slate-100">
              {tb.tab_economics}
            </h2>
          </div>
          <span className="flex items-center gap-1.5">
            <TierBadge tier={economics.tier} lang={lang} />
            <SourceButton sourceId={economics.source} checked={economics.checked} lang={lang} />
          </span>
        </div>

        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950">
          <label htmlFor="econ-spread-slider" className="block font-semibold text-slate-900 dark:text-slate-100">
            {pickText(economics.title, lang)}
          </label>

          <input
            id="econ-spread-slider"
            type="range"
            min={economics.slider.min}
            max={economics.slider.max}
            step={economics.slider.step}
            value={econSpread}
            onChange={(e) => onChangeEconSpread(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-sky-700"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-slate-800 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <ArrowLeftRight className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <span>{econDirLabel}</span>
            </span>
            <span className="font-mono tabular-nums">
              {signedSpread} {pickText(economics.slider.unit, lang)}
            </span>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            {formatText(v.scenarios_econ_thresholds_tpl, {
              jet: economics.thresholds.jet_bias_above,
              diesel: economics.thresholds.diesel_bias_below,
              val: signedSpread,
            })}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {pickText(economics.disclaimer, lang)}
          </p>
        </div>

        <DataProvenanceBlock
          lang={lang}
          tier={economics.tier}
          evidenceClassification={economics.evidence_classification ?? 'qualitative_trend'}
          modelClassification={economics.model_classification ?? 'illustrative_conceptual_model'}
          sourceId={economics.source}
          checkedDate={economics.checked}
          sourceVerified
          measurementBasis={pickText(economics.slider.unit, lang)}
          assumptions={economics.disclaimer}
          compact
        />
      </section>

      {/* F-13 Scenarios Section */}
      <section
        aria-labelledby="heading-scenarios"
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <h2 id="heading-scenarios" className="text-base font-bold text-slate-900 dark:text-slate-100">
            {tb.tab_scenarios}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={activeScenarioId === null}
            onClick={() => onSelectScenario(null)}
            className={`min-h-[40px] rounded-lg border px-3 text-xs font-medium transition-colors ${
              activeScenarioId === null
                ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-600 dark:bg-sky-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {tb.normal_state}
          </button>
          {scenarios.map((s) => {
            const active = activeScenarioId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectScenario(active ? null : s.id)}
                className={`min-h-[40px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                  active
                    ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {pickText(s.title, lang)}
              </button>
            );
          })}
        </div>

        {activeScenario ? (
          <div className="space-y-2.5 rounded-lg border border-sky-200 bg-sky-50/50 p-3.5 text-xs dark:border-sky-900 dark:bg-sky-950/30">
            <p className="leading-relaxed text-slate-800 dark:text-slate-200">
              {pickText(activeScenario.summary, lang)}
            </p>
            {activeScenario.affected_nodes.length > 0 && renderNodeChips(activeScenario.affected_nodes)}
          </div>
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {v.scenarios_normal_hint}
          </p>
        )}
      </section>
    </div>
  );
}
