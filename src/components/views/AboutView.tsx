import { BookOpen, Info, ShieldCheck, TriangleAlert } from 'lucide-react';
import { i18nByLang, pickText } from '../../data';
import {
  EVIDENCE_CLASSIFICATIONS,
  MODEL_CLASSIFICATIONS,
} from '../../domain/engineering/classification';
import type { Lang } from '../../types/data';
import {
  EvidenceClassificationBadge,
  ModelClassificationBadge,
} from '../DataProvenanceBlock';
import {
  StatusBadge,
  TierBadge,
  UnverifiedSourceBadge,
} from '../MetaBadges';

export function AboutView({
  lang,
  onNavigate,
}: {
  lang: Lang;
  onNavigate: (path: string) => void;
}) {
  const t = i18nByLang[lang];
  const a = t.ui.about;

  const storageRows = [
    { key: 'lang', item: a.storage_item_lang, value: a.storage_val_lang },
    { key: 'engineerMode', item: a.storage_item_engineer, value: a.storage_val_engineer },
    { key: 'prefs.largeText', item: a.storage_item_large_text, value: a.storage_val_large_text },
    { key: 'prefs.darkMode', item: a.storage_item_dark_mode, value: a.storage_val_dark_mode },
    { key: 'panelDocked', item: a.storage_item_panel_docked, value: a.storage_val_panel_docked },
    { key: 'panelWidth', item: a.storage_item_panel_width, value: a.storage_val_panel_width },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {a.title}
            </h1>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {a.intro}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/50">
          <div className="flex items-start gap-2.5">
            <TriangleAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-800 dark:text-amber-300"
              aria-hidden="true"
            />
            <div className="space-y-1 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
              <h2 className="font-bold">{a.disclaimer_title}</h2>
              <p>{a.disclaimer_body}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {a.badges_heading}
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {a.tier_title}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <TierBadge tier={1} lang={lang} />
              <TierBadge tier={2} lang={lang} />
              <TierBadge tier={3} lang={lang} />
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <li>{a.tier1_desc}</li>
              <li>{a.tier2_desc}</li>
              <li>{a.tier3_desc}</li>
            </ul>
          </div>

          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {a.status_title}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge status="verified" verifiedOn="2026-11-28" lang={lang} />
              <StatusBadge status="draft" lang={lang} />
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <li>{a.verified_desc}</li>
              <li>{a.draft_desc}</li>
            </ul>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {a.unverified_title}
              </h3>
              <UnverifiedSourceBadge lang={lang} />
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {a.unverified_desc}
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {a.heuristic_title}
              </h3>
              <span className="border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                {t.educational_rule_badge}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {a.heuristic_desc}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {a.evidence_taxonomy_title}
            </h3>
            <ul className="space-y-2 text-xs">
              {Object.values(EVIDENCE_CLASSIFICATIONS).map((meta) => (
                <li key={meta.id} className="space-y-1">
                  <EvidenceClassificationBadge classification={meta.id} lang={lang} />
                  <p className="text-slate-700 dark:text-slate-300">
                    {pickText(meta.description, lang)}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {a.model_taxonomy_title}
            </h3>
            <ul className="space-y-2 text-xs">
              {Object.values(MODEL_CLASSIFICATIONS).map((meta) => (
                <li key={meta.id} className="space-y-1">
                  <ModelClassificationBadge modelClassification={meta.id} lang={lang} />
                  <p className="text-slate-700 dark:text-slate-300">
                    {pickText(meta.description, lang)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {a.privacy_heading}
          </h2>
        </div>

        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {a.privacy_no_collection}
        </p>
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {a.storage_intro}
        </p>

        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 dark:bg-slate-950 dark:text-slate-300">
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="px-3 py-2 font-semibold">{a.storage_col_key}</th>
                <th className="px-3 py-2 font-semibold">{a.storage_col_item}</th>
                <th className="px-3 py-2 font-semibold">{a.storage_col_values}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {storageRows.map((row) => (
                <tr key={row.key}>
                  <td className="px-3 py-2 font-mono text-slate-900 dark:text-slate-100">
                    {row.key}
                  </td>
                  <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                    {row.item}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {a.sources_heading}
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {a.sources_body}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href="/articles/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/articles/');
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            {a.open_articles_btn}
          </a>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {a.back_home_btn}
          </a>
        </div>
      </section>
    </div>
  );
}
