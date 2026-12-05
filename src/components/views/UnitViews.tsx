import { BookOpen, PencilLine, ZoomIn } from 'lucide-react';
import { useContent } from '../../context/ContentContext';
import { i18nByLang, knobs, pickText } from '../../data';
import type { CrudeItem, Lang } from '../../types/data';
import type { FractionYieldResult } from '../../utils/model';
import { CduInsideSvg } from '../CduInsideSvg';
import { DataProvenanceBlock } from '../DataProvenanceBlock';
import { StatusBadge, TypicalBadge } from '../MetaBadges';
import { NodeQuizBlock } from '../NodeQuizBlock';
import { RefineryMapSvg } from '../RefineryMapSvg';
import { UnitLocationMinimap } from '../UnitLocationMinimap';
import { UnitIcon } from '../UnitSymbolSvg';
import { MissingDataCard } from './viewShared';

interface UnitDetailViewProps {
  unitId: string;
  lang: Lang;
  isWideScreen: boolean;
  affectedNodes: Set<string>;
  yields: FractionYieldResult;
  keroEndPoint: number;
  showQcBranch: boolean;
  onToggleQcBranch: () => void;
  onOpenInspector: () => void;
  onNavigate: (path: string) => void;
}

export function UnitDetailView({
  unitId,
  lang,
  isWideScreen,
  affectedNodes,
  yields,
  keroEndPoint,
  showQcBranch,
  onToggleQcBranch,
  onOpenInspector,
  onNavigate,
}: UnitDetailViewProps) {
  const {
    catalog,
    canUseDevEditor,
    getNodeById,
    isEditorUnlocked,
    openEditUnitModal,
    openSectionEditor,
  } = useContent();
  const editorActive = import.meta.env.DEV && canUseDevEditor && isEditorUnlocked;
  const t = i18nByLang[lang];
  const v = t.ui.views;

  const unit = getNodeById(unitId);
  if (!unit) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UnitIcon
              unitId={unit.id}
              symbolId={catalog.unitSymbols[unit.id] ?? unit.symbolId}
              role={unit.role}
              className="h-10 w-14 shrink-0"
            />
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {pickText(unit.name, lang)}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {unit.layer} · {t.roles[unit.role]} · {t.site.updated_label}:{' '}
                <span className="font-mono tabular-nums">{unit.updated}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {editorActive && (
              <>
                <button
                  type="button"
                  onClick={() => openEditUnitModal(unit.id)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                >
                  <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{v.edit_unit}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openSectionEditor('unit-sections')}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>{v.edit_sections}</span>
                </button>
              </>
            )}
            <StatusBadge status={unit.status} verifiedOn={unit.verified_on} lang={lang} />
            <TypicalBadge lang={lang} />
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {pickText(unit.summary, lang)}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.unitSectionOrder.map((secKey) => {
            const title = pickText(catalog.unitSectionTitles[secKey], lang);
            const val =
              secKey === 'why_needed'
                ? unit.why_needed
                : secKey === 'control_points'
                  ? unit.control_points
                  : secKey === 'troubles'
                    ? unit.troubles
                    : secKey === 'economics_constraint'
                      ? unit.economics_constraint
                      : unit.engineer_note;
            if (!val) return null;
            return (
              <div
                key={secKey}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                  {title}
                </h2>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                  {pickText(val, lang)}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          {unit.id === 'cdu' && (
            <a
              href="/unit/cdu/inside/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/unit/cdu/inside/');
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{v.zoom_cdu_inside}</span>
            </a>
          )}
          <button
            type="button"
            onClick={onOpenInspector}
            className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>{v.related_principles_articles}</span>
          </button>
          <a
            href="/map/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/map/');
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {v.back_to_map}
          </a>
        </div>

        {unit.id === 'cdu' && knobs[0] && (
          <div className="mt-4">
            <DataProvenanceBlock
              lang={lang}
              tier={knobs[0].tier}
              evidenceClassification={knobs[0].evidence_classification ?? 'educational_estimate'}
              modelClassification={knobs[0].model_classification ?? 'simplified_engineering_calculation'}
              sourceId={knobs[0].source}
              checkedDate={knobs[0].checked}
              sourceVerified={unit.status === 'verified'}
              measurementMethod="Conceptual TBP cut interpolation"
              measurementBasis={knobs[0].measurement_basis}
              assumptions={knobs[0].cut_note}
              compact
            />
          </div>
        )}
      </div>

      {unit.layer === 'L1' && (
        <UnitLocationMinimap
          lang={lang}
          currentUnitId={unit.id}
          showQcBranch={showQcBranch}
          onNavigate={onNavigate}
        />
      )}

      <NodeQuizBlock nodeId={unit.id} lang={lang} />

      {isWideScreen && unit.layer === 'L1' && (
        <RefineryMapSvg
          lang={lang}
          selectedUnitId={unit.id}
          affectedNodes={affectedNodes}
          yields={yields}
          keroEndPoint={keroEndPoint}
          showQcBranch={showQcBranch}
          onToggleQcBranch={onToggleQcBranch}
          onSelectUnit={(id) => onNavigate(`/unit/${id}/`)}
        />
      )}
    </div>
  );
}

interface UnitInsideViewProps {
  unitId: string;
  lang: Lang;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  yields: FractionYieldResult;
  showQcBranch: boolean;
  onOpenInspector: () => void;
  onNavigate: (path: string) => void;
}

export function UnitInsideView({
  unitId,
  lang,
  selectedCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  yields,
  showQcBranch,
  onOpenInspector,
  onNavigate,
}: UnitInsideViewProps) {
  const { getNodeById } = useContent();
  const t = i18nByLang[lang];
  const v = t.ui.views;

  const unit = getNodeById(unitId);
  if (!unit) return <MissingDataCard lang={lang} onNavigate={onNavigate} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <UnitIcon unitId={unit.id} role={unit.role} className="h-9 w-12 shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {pickText(unit.name, lang)} — {v.unit_inside_suffix}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.site.updated_label}: <span className="font-mono tabular-nums">{unit.updated}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={unit.status} verifiedOn={unit.verified_on} lang={lang} />
          <button
            type="button"
            onClick={onOpenInspector}
            className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>{t.layout.panel_heading}</span>
          </button>
          <a
            href={`/unit/${unit.id}/`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/unit/${unit.id}/`);
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {v.back_to_unit_l1}
          </a>
        </div>
      </div>

      {unit.id === 'cdu' ? (
        <CduInsideSvg
          lang={lang}
          selectedCrude={selectedCrude}
          keroEndPoint={keroEndPoint}
          onChangeKeroEndPoint={onChangeKeroEndPoint}
          yields={yields}
          onNavigate={onNavigate}
        />
      ) : (
        <MissingDataCard
          lang={lang}
          title={`${pickText(unit.name, lang)} — ${t.states.missing_data}`}
          onNavigate={onNavigate}
        />
      )}

      {unit.layer === 'L1' && (
        <UnitLocationMinimap
          lang={lang}
          currentUnitId={unit.id}
          showQcBranch={showQcBranch}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}
