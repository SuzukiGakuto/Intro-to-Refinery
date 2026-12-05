import { AlertTriangle, Info } from 'lucide-react';
import { i18nByLang, pickText } from '../../data';
import type { CrudeAssayReadiness } from '../../domain/engineering/crude';
import type { Lang, LocalizedText, ModelClassification } from '../../types/data';
import { ModelClassificationBadge } from '../DataProvenanceBlock';

interface AssumptionsLimitationsCardProps {
  lang: Lang;
  modelClassification: ModelClassification;
  assumptions: LocalizedText[];
  readiness?: CrudeAssayReadiness;
}

const UNMODELED_FACTORS: LocalizedText[] = [
  {
    ja: '塔内圧力およびフラッシュゾーン温度の運転変動',
    en: 'Column pressure and flash-zone temperature variations',
  },
  {
    ja: '塔頂〜塔底の温度分布およびパンプアラウンド熱回収量',
    en: 'Tower temperature profile and pumparound heat removal duty',
  },
  {
    ja: '還流比（リフラックス比）・ストリッピングスチーム量・理論段数/段効率',
    en: 'Reflux ratio, stripping steam rate, and stage/tray separation efficiency',
  },
  {
    ja: '気液平衡（VLE）に基づく留分オーバーラップや製品規格（引火点・氷点・95％留出温度）の合否判定',
    en: 'Vapor-liquid equilibrium (VLE) tail overlap or product spec compliance (ASTM D86, flash, freeze point)',
  },
  {
    ja: '原料油種の混合（ブレンディング）、設備ボトルネックや二次装置構成の違い',
    en: 'Crude blending, hydraulic bottlenecks, and downstream conversion unit configuration',
  },
];

export function AssumptionsLimitationsCard({
  lang,
  modelClassification,
  assumptions,
  readiness,
}: AssumptionsLimitationsCardProps) {
  const ce = i18nByLang[lang].ui.crude_explorer;

  return (
    <section
      data-testid="model-assumptions-block"
      className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-950"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ce.assumptions_heading}
          </h3>
        </div>
        <ModelClassificationBadge modelClassification={modelClassification} lang={lang} />
      </div>

      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
        {ce.assumptions_lead}
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {i18nByLang[lang].ui.provenance.assumptions_label}
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {assumptions.map((item, idx) => (
              <li key={idx}>{pickText(item, lang)}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {ce.unmodeled_heading}
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {UNMODELED_FACTORS.map((item, idx) => (
              <li key={idx}>{pickText(item, lang)}</li>
            ))}
          </ul>
        </div>
      </div>

      {readiness && readiness.missingForPhase3B.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{ce.readiness_incomplete_heading}</span>
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed">
            {readiness.missingForPhase3B.map((item, idx) => (
              <li key={idx}>{pickText(item, lang)}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
