import { Search } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { glossary, i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import { getChainNodeHref } from '../../utils/router';
import { UnitIcon } from '../UnitSymbolSvg';

export function GlossaryView({
  lang,
  query,
  onChangeQuery,
  onNavigate,
}: {
  lang: Lang;
  query: string;
  onChangeQuery: (q: string) => void;
  onNavigate: (path: string) => void;
}) {
  const { catalog, getNodeById } = useContent();
  const t = i18nByLang[lang];
  const v = t.ui.views;
  const q = query.trim().toLowerCase();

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
          {v.glossary_intro}
        </p>
      </div>

      <div role="search" className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          aria-label={v.glossary_search_aria}
          placeholder={v.glossary_search_placeholder}
          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-700 focus:ring-2 focus:ring-sky-600/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      {q && (matchedProducts.length > 0 || matchedUnits.length > 0 || matchedConcepts.length > 0) && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 dark:border-sky-900 dark:bg-sky-950/30">
          <h2 className="text-xs font-semibold text-sky-900 dark:text-sky-200">
            {v.glossary_matching_pages}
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
            {v.glossary_no_match}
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
