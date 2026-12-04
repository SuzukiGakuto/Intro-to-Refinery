import { ArrowRight, BookOpen, Droplets, Layers, Map as MapIcon, Wrench } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang, pickText } from '../../data';
import type { Lang } from '../../types/data';
import { UnitIcon } from '../UnitSymbolSvg';
import { PRODUCT_SWATCH } from '../views/viewShared';

interface LearningEntryPointsProps {
  lang: Lang;
  onNavigate: (path: string) => void;
}

const FEATURED_PRODUCT_IDS = [
  'gasoline',
  'jet',
  'kero',
  'diesel',
  'naphtha-petchem',
  'lube',
  'asphalt',
];

const FEATURED_UNIT_IDS = [
  'cdu',
  'vdu',
  'kero-hdt',
  'naphtha-hdt',
  'diesel-hdt',
  'reformer',
  'fcc',
  'blender',
];

export function LearningEntryPoints({ lang, onNavigate }: LearningEntryPointsProps) {
  const { catalog } = useContent();
  const h = i18nByLang[lang].ui.home;

  const productById = new Map(catalog.products.map((p) => [p.id, p]));
  const orderedProducts = FEATURED_PRODUCT_IDS.map((id) => productById.get(id)).filter(
    (p): p is NonNullable<typeof p> => Boolean(p)
  );
  for (const p of catalog.products) {
    if (!FEATURED_PRODUCT_IDS.includes(p.id)) orderedProducts.push(p);
  }

  const unitById = new Map(catalog.nodes.filter((n) => n.layer === 'L1').map((n) => [n.id, n]));
  const featuredUnits = FEATURED_UNIT_IDS.map((id) => unitById.get(id)).filter(
    (n): n is NonNullable<typeof n> => Boolean(n)
  );

  const conceptLinks = [
    ...catalog.concepts.map((c) => ({
      id: c.id,
      title: pickText(c.name, lang),
      summary: pickText(c.summary, lang),
      tag: h.tag_principle,
      href: `/concept/${c.id}/`,
    })),
    {
      id: 'crude-assay',
      title: h.term_crude_assay_title,
      summary: h.term_crude_assay_desc,
      tag: h.tag_crude,
      href: '/crude/',
    },
    {
      id: 'cut-point',
      title: h.term_cut_point_title,
      summary: h.term_cut_point_desc,
      tag: h.tag_inside,
      href: '/unit/cdu/inside/',
    },
    {
      id: 'reflux',
      title: h.term_reflux_title,
      summary: h.term_reflux_desc,
      tag: h.tag_glossary,
      href: '/glossary/',
    },
  ];

  return (
    <section aria-labelledby="entry-points-heading" className="space-y-4">
      <div className="space-y-1">
        <h2
          id="entry-points-heading"
          className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100"
        >
          {h.entry_heading}
        </h2>
        <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {h.entry_lead}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* A. 製品から学ぶ */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  {h.entry_a_num}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {h.entry_a_title}
                </h3>
              </div>
              <Droplets className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {h.entry_a_desc}
            </p>

            <ul className="grid gap-2 sm:grid-cols-2">
              {orderedProducts.map((product) => {
                const href = `/route/${product.id}/`;
                return (
                  <li key={product.id}>
                    <a
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(href);
                      }}
                      className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/75 px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-sky-600 hover:bg-sky-50/60 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:bg-sky-950/40"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-xs ${PRODUCT_SWATCH[product.color_token]}`}
                          aria-hidden="true"
                        />
                        <span className="truncate font-semibold">{pickText(product.name, lang)}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {lang === 'ja' ? `${product.route.length}工程` : `${product.route.length} steps`}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <a
              href="/route/jet/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/route/jet/');
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
            >
              <span>{h.entry_a_all_link}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </article>

        {/* B. 装置から学ぶ */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  {h.entry_b_num}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {h.entry_b_title}
                </h3>
              </div>
              <Wrench className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {h.entry_b_desc}
            </p>

            <ul className="grid gap-2 sm:grid-cols-2">
              {featuredUnits.map((unit) => {
                const href = `/unit/${unit.id}/`;
                return (
                  <li key={unit.id}>
                    <a
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(href);
                      }}
                      className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/75 px-3 py-2 text-xs text-slate-800 transition-colors hover:border-sky-600 hover:bg-sky-50/60 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:bg-sky-950/40"
                    >
                      <UnitIcon
                        unitId={unit.id}
                        symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
                        role={unit.role}
                        className="h-5 w-7 shrink-0"
                      />
                      <span className="min-w-0 truncate font-semibold">
                        {pickText(unit.name, lang)}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <a
              href="/map/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/map/');
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
            >
              <span>{h.entry_b_all_link}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </article>

        {/* C. 製油所全体を見る */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  {h.entry_c_num}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {h.entry_c_title}
                </h3>
              </div>
              <MapIcon className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {h.entry_c_desc}
            </p>

            <div className="space-y-2">
              <a
                href="/map/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/map/');
                }}
                className="flex min-h-[48px] items-center justify-between gap-3 rounded-lg border border-sky-700/30 bg-sky-50/75 px-3.5 py-2.5 text-sm font-bold text-sky-950 transition-colors hover:bg-sky-100/80 dark:border-sky-600/40 dark:bg-sky-950/50 dark:text-sky-100 dark:hover:bg-sky-900/60"
              >
                <span>{h.entry_c_cta_map}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden="true" />
              </a>

              <div className="grid gap-2 sm:grid-cols-2">
                <a
                  href="/chain/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/chain/');
                  }}
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/75 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-600 hover:bg-sky-50/60 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-sky-500"
                >
                  <span className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                    <span>{h.entry_c_cta_chain}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                </a>

                <a
                  href="/crude/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/crude/');
                  }}
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/75 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-600 hover:bg-sky-50/60 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-sky-500"
                >
                  <span>{h.entry_c_cta_crude}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </article>

        {/* D. 用語・原理を学ぶ */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  {h.entry_d_num}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {h.entry_d_title}
                </h3>
              </div>
              <BookOpen className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {h.entry_d_desc}
            </p>

            <ul className="grid gap-2 sm:grid-cols-2">
              {conceptLinks.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.href);
                    }}
                    className="flex min-h-[44px] flex-col justify-center rounded-lg border border-slate-200 bg-slate-50/75 px-3 py-2 transition-colors hover:border-teal-600 hover:bg-teal-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-teal-500 dark:hover:bg-teal-950/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-medium text-teal-700 dark:text-teal-400">
                        {item.tag}
                      </span>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <a
              href="/glossary/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/glossary/');
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
            >
              <span>{h.entry_d_glossary_link}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </article>
      </div>
    </section>
  );
}
