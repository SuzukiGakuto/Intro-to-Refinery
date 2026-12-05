import { getReferenceById, i18nByLang, knobs } from '../data';
import { buildCrudeProvenanceDisplay } from '../domain/engineering/classification';
import type { CrudeItem, Lang } from '../types/data';
import type { FractionYieldResult } from '../utils/model';
import { buildCduTowerCutGeometry } from '../utils/sankeyModel';
import { DataProvenanceBlock } from './DataProvenanceBlock';
import { CduControlsHeader } from './cdu/CduControlsHeader';
import { CduFeedTrainLayer } from './cdu/CduFeedTrainLayer';
import { CduTowerLayer } from './cdu/CduTowerLayer';

interface CduInsideSvgProps {
  lang: Lang;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  yields: FractionYieldResult;
  onNavigate: (path: string) => void;
}

export function CduInsideSvg({
  lang,
  selectedCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  yields,
  onNavigate,
}: CduInsideSvgProps) {
  const c = i18nByLang[lang].ui.cdu;
  const knob = knobs[0];
  const cutGeo = buildCduTowerCutGeometry(keroEndPoint, knob);

  return (
    <div className="space-y-4">
      <CduControlsHeader
        lang={lang}
        knob={knob}
        selectedCrude={selectedCrude}
        keroEndPoint={keroEndPoint}
        onChangeKeroEndPoint={onChangeKeroEndPoint}
        yields={yields}
      />

      {/* Main L2 CDU Internal Tower Schematic */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {c.diagram_heading}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-sky-500" aria-hidden="true" />
              {c.legend_vapor}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-indigo-600" aria-hidden="true" />
              {c.legend_reflux}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-sm bg-teal-600" aria-hidden="true" />
              {c.legend_sidedraw}
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 1010 420"
          role="img"
          aria-label={c.svg_aria_label}
          data-testid="cdu-inside-svg"
          className="mx-auto h-auto w-full min-w-[740px] max-w-[1060px]"
        >
          <defs>
            <marker
              id="cdu-arrow"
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
            <marker
              id="cdu-arrow-teal"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerUnits="userSpaceOnUse"
              markerWidth="9"
              markerHeight="9"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
            </marker>
            <marker
              id="cdu-arrow-amber"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerUnits="userSpaceOnUse"
              markerWidth="9"
              markerHeight="9"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309" />
            </marker>
          </defs>

          <CduFeedTrainLayer
            lang={lang}
            crudeName={selectedCrude.name}
            residueWt={yields.residueWt}
          />
          <CduTowerLayer
            lang={lang}
            cutGeo={cutGeo}
            yields={yields}
            onNavigate={onNavigate}
          />
        </svg>
      </div>

      {/* Section 4.4 / C2 Heat Source Distinction */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          {c.heat_source_title}
        </strong>{' '}
        {c.heat_source_body}
      </div>

      {/* Phase 3A Model Provenance */}
      {(() => {
        const prov = buildCrudeProvenanceDisplay(
          selectedCrude,
          getReferenceById(selectedCrude.source)
        );
        return (
          <DataProvenanceBlock
            lang={lang}
            tier={knob.tier}
            evidenceClassification={knob.evidence_classification ?? prov.evidenceClassification}
            modelClassification={knob.model_classification ?? prov.modelClassification}
            sourceId={knob.source}
            checkedDate={knob.checked}
            sourceVerified={prov.sourceVerified}
            measurementMethod={prov.measurementMethod}
            measurementBasis={knob.measurement_basis ?? prov.measurementBasis}
            referenceCondition={prov.referenceCondition}
            assumptions={knob.cut_note}
            compact
          />
        );
      })()}
    </div>
  );
}
