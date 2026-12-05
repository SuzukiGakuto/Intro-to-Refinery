import { AlertTriangle, HelpCircle } from 'lucide-react';
import { crudes, getReferenceById, i18nByLang, pickText, rules } from '../../data';
import { buildCrudeProvenanceDisplay } from '../../domain/engineering/classification';
import {
  assessCrudeAssayReadiness,
  assessCrudeCharacteristics,
  type CrudeGravityBand,
  type CrudeSulfurBand,
} from '../../domain/engineering/crude';
import type { CrudeItem, Lang } from '../../types/data';
import { DataProvenanceBlock } from '../DataProvenanceBlock';
import { SourceButton, TierBadge, UnverifiedSourceBadge } from '../MetaBadges';

interface CrudeAssayExplorerProps {
  lang: Lang;
  selectedCrude: CrudeItem;
  onSelectCrude: (id: string) => void;
}

function gravityBandLabel(band: CrudeGravityBand, lang: Lang): string {
  const ja = lang === 'ja';
  switch (band) {
    case 'light':
      return ja ? '軽質（API ≥ 38）' : 'Light (API ≥ 38)';
    case 'medium':
      return ja ? '中質（API 31.1–38）' : 'Medium (API 31.1–38)';
    case 'heavy':
      return ja ? '重質（API < 31.1）' : 'Heavy (API < 31.1)';
    default:
      return i18nByLang[lang].ui.provenance.unknown_value;
  }
}

function sulfurBandLabel(band: CrudeSulfurBand, lang: Lang): string {
  const ja = lang === 'ja';
  switch (band) {
    case 'sweet':
      return ja ? 'スイート（S ≤ 0.50 mass%）' : 'Sweet (S ≤ 0.50 mass%)';
    case 'intermediate':
      return ja ? '中間硫黄（0.50 < S ≤ 1.50 mass%）' : 'Intermediate (0.50 < S ≤ 1.50 mass%)';
    case 'sour':
      return ja ? 'サワー（S > 1.50 mass%）' : 'Sour (S > 1.50 mass%)';
    default:
      return i18nByLang[lang].ui.provenance.unknown_value;
  }
}

export function CrudeAssayExplorer({
  lang,
  selectedCrude,
  onSelectCrude,
}: CrudeAssayExplorerProps) {
  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const ce = t.ui.crude_explorer;
  const provUi = t.ui.provenance;

  const readiness = assessCrudeAssayReadiness(selectedCrude);
  const summary = assessCrudeCharacteristics(selectedCrude, rules);
  const provenance = buildCrudeProvenanceDisplay(
    selectedCrude,
    getReferenceById(selectedCrude.source)
  );

  const propertyCells = [
    {
      label: ce.prop_api,
      value: selectedCrude.api !== null ? `${selectedCrude.api.toFixed(1)} °API` : null,
      sub: `${selectedCrude.api_basis ?? '°API (60°F/60°F)'} · ${gravityBandLabel(summary.gravityBand, lang)}`,
      verified: selectedCrude.provenance?.source_verified ?? false,
    },
    {
      label: ce.prop_sulfur,
      value:
        selectedCrude.sulfur_wt !== null
          ? `${selectedCrude.sulfur_wt.toFixed(2)} ${selectedCrude.sulfur_basis ?? 'mass%'}`
          : null,
      sub: `${sulfurBandLabel(summary.sulfurBand, lang)}${
        summary.hdtLoad ? ` · ${t.hdt_load[summary.hdtLoad]}` : ''
      }`,
      verified: selectedCrude.provenance?.source_verified ?? false,
    },
    {
      label: ce.prop_density,
      value:
        selectedCrude.density_kg_m3?.value != null
          ? `${selectedCrude.density_kg_m3.value} ${selectedCrude.density_kg_m3.unit}`
          : null,
      sub: selectedCrude.density_kg_m3?.method ?? (ja ? '原典アッセイ未取得' : 'Pending primary assay'),
      verified: false,
    },
    {
      label: ce.prop_viscosity,
      value:
        selectedCrude.viscosity?.value != null
          ? `${selectedCrude.viscosity.value} ${selectedCrude.viscosity.unit}`
          : null,
      sub:
        selectedCrude.viscosity?.temperature_c != null
          ? `${selectedCrude.viscosity.temperature_c}°C · ${selectedCrude.viscosity.method ?? ''}`
          : ja
            ? '原典アッセイ未取得'
            : 'Pending primary assay',
      verified: false,
    },
    {
      label: ce.prop_tan,
      value:
        selectedCrude.tan_mg_koh_g?.value != null
          ? `${selectedCrude.tan_mg_koh_g.value} ${selectedCrude.tan_mg_koh_g.unit}`
          : null,
      sub: selectedCrude.tan_mg_koh_g?.method ?? (ja ? '腐食評価用・未取得' : 'Corrosion metric · pending'),
      verified: false,
    },
    {
      label: ce.prop_method,
      value: `${readiness.distillationMethod} (${readiness.yieldBasis})`,
      sub: readiness.pressureBasis,
      verified: readiness.isVerifiedPrimaryAssay,
    },
  ];

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {ce.assay_heading}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {ce.assay_lead}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {crudes.map((c) => {
              const active = c.id === selectedCrude.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectCrude(c.id)}
                  className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <DataProvenanceBlock
          lang={lang}
          title={selectedCrude.name_ja ? `${selectedCrude.name} · ${selectedCrude.name_ja}` : selectedCrude.name}
          tier={provenance.tier}
          evidenceClassification={provenance.evidenceClassification}
          modelClassification={provenance.modelClassification}
          sourceId={provenance.sourceId}
          checkedDate={provenance.checkedDate}
          sourceVerified={provenance.sourceVerified}
          grade={selectedCrude.origin ? pickText(selectedCrude.origin, lang) : undefined}
          measurementMethod={provenance.measurementMethod}
          measurementBasis={provenance.measurementBasis}
          referenceCondition={provenance.referenceCondition}
          assumptions={provenance.assumptions}
          compact
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              {ce.bulk_props_heading}
            </h3>
            <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <TierBadge tier={selectedCrude.tier} lang={lang} />
              {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
              <SourceButton sourceId={selectedCrude.source} checked={selectedCrude.checked} lang={lang} />
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {propertyCells.map((cell) => {
              const isUnknown = cell.value === null;
              return (
                <div
                  key={cell.label}
                  className={`rounded-lg border p-3 ${
                    isUnknown
                      ? 'border-dashed border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-950/60'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>{cell.label}</span>
                    {isUnknown ? (
                      <HelpCircle className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    ) : (
                      !cell.verified && (
                        <AlertTriangle
                          className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                          aria-hidden="true"
                        />
                      )
                    )}
                  </div>
                  <div
                    className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                      isUnknown
                        ? 'text-slate-500 dark:text-slate-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {cell.value ?? provUi.unknown_value}
                  </div>
                  <div className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                    {cell.sub}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ce.light_vs_heavy_title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {ce.light_vs_heavy_body}
          </p>
          <div className="mt-3 border-t border-slate-200 pt-2 font-mono text-[11px] text-slate-700 tabular-nums dark:border-slate-800 dark:text-slate-300">
            {selectedCrude.name}:{' '}
            {summary.lightDistillateWt !== null ? `<175°C ${summary.lightDistillateWt} wt%` : provUi.unknown_value}
            {' · '}
            {summary.residueWtAt370 !== null ? `>370°C ${summary.residueWtAt370} wt%` : provUi.unknown_value}
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ce.sweet_vs_sour_title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {ce.sweet_vs_sour_body}
          </p>
          <div className="mt-3 border-t border-slate-200 pt-2 font-mono text-[11px] text-slate-700 tabular-nums dark:border-slate-800 dark:text-slate-300">
            {selectedCrude.name}: {selectedCrude.sulfur_wt ?? provUi.unknown_value} mass% ·{' '}
            {sulfurBandLabel(summary.sulfurBand, lang)}
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ce.variability_title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {ce.variability_body}
          </p>
        </article>
      </section>
    </div>
  );
}
