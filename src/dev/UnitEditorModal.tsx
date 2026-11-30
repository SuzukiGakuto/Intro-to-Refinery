/**
 * Dev-only unit editor modal (intentionally kept unsplit inside src/dev/).
 * Production builds exclude src/dev/ via import.meta.env.DEV and Vite stripDevEditorModules().
 */
import { useEffect, useMemo, useState } from 'react';
import { Crosshair, GripVertical, Save, Trash2, X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang, pickText } from '../data';
import type { GridCell, Lang, LayerId, NodeItem, RoleId } from '../types/data';
import {
  AVAILABLE_EQUIPMENT_SYMBOLS,
  cellKey,
  cellToPosition,
  deleteUnitOverride,
  findNearestFreeCell,
  getUnitBoxMap,
  MAP_COLUMN_STAGES,
  MAP_GRID_COLS,
  MAP_GRID_ROWS,
  moveUnitToCell,
  positionToCell,
  slugifyUnitId,
  upsertUnitOverride,
} from './editorContent';
import { UnitIcon } from '../components/UnitSymbolSvg';

const ALL_ROLES: RoleId[] = [
  'separate',
  'treat',
  'convert',
  'blend',
  'logistics',
  'utility',
];

export function UnitEditorModal({ lang }: { lang: Lang }) {
  const {
    catalog,
    overrides,
    saveOverrides,
    saving,
    unitEditor,
    closeUnitEditor,
    startMapPositionPick,
  } = useContent();

  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  const isEdit = unitEditor.mode === 'edit' && Boolean(unitEditor.unitId);
  const existingUnit = isEdit
    ? catalog.nodes.find((n) => n.id === unitEditor.unitId)
    : undefined;

  const [unitIdInput, setUnitIdInput] = useState('');
  const [layer, setLayer] = useState<LayerId>('L1');
  const [role, setRole] = useState<RoleId>('convert');
  const [optional, setOptional] = useState(false);
  const [symbolId, setSymbolId] = useState('hydrocracker');
  const [nameJa, setNameJa] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [summaryJa, setSummaryJa] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [whyJa, setWhyJa] = useState('');
  const [whyEn, setWhyEn] = useState('');
  const [controlJa, setControlJa] = useState('');
  const [controlEn, setControlEn] = useState('');
  const [troublesJa, setTroublesJa] = useState('');
  const [troublesEn, setTroublesEn] = useState('');
  const [econJa, setEconJa] = useState('');
  const [econEn, setEconEn] = useState('');
  const [engineerJa, setEngineerJa] = useState('');
  const [engineerEn, setEngineerEn] = useState('');
  const [inputsText, setInputsText] = useState('');
  const [outputsText, setOutputsText] = useState('');
  const [selectedCell, setSelectedCell] = useState<GridCell>({ col: 5, row: 1 });
  const [dragHoverCell, setDragHoverCell] = useState<GridCell | null>(null);
  const [upstreamId, setUpstreamId] = useState('');
  const [downstreamId, setDownstreamId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const l1Units = useMemo(
    () => catalog.nodes.filter((n) => n.layer === 'L1'),
    [catalog.nodes]
  );

  const unitBoxMap = useMemo(
    () => getUnitBoxMap(l1Units, catalog.unitPositions),
    [l1Units, catalog.unitPositions]
  );

  const occupiedByOtherMap = useMemo(() => {
    const map = new Map<string, NodeItem>();
    for (const node of l1Units) {
      if (isEdit && existingUnit && node.id === existingUnit.id) continue;
      const cell = unitBoxMap[node.id];
      if (cell) {
        map.set(cellKey(cell), node);
      }
    }
    return map;
  }, [l1Units, unitBoxMap, isEdit, existingUnit]);

  // Initialize form whenever modal opens for a unit or create mode
  useEffect(() => {
    if (!unitEditor.open) return;
    setFormError(null);
    setConfirmDelete(false);
    setDragHoverCell(null);

    if (unitEditor.draftCell) {
      setSelectedCell(unitEditor.draftCell);
      return;
    }
    if (unitEditor.draftPosition) {
      setSelectedCell(positionToCell(unitEditor.draftPosition));
      return;
    }

    if (isEdit && existingUnit) {
      setUnitIdInput(existingUnit.id);
      setLayer(existingUnit.layer);
      setRole(existingUnit.role);
      setOptional(existingUnit.optional);
      setSymbolId(
        catalog.unitSymbols[existingUnit.id] ?? existingUnit.symbolId ?? existingUnit.id
      );
      setNameJa(existingUnit.name.ja);
      setNameEn(existingUnit.name.en ?? '');
      setSummaryJa(existingUnit.summary.ja);
      setSummaryEn(existingUnit.summary.en ?? '');
      setWhyJa(existingUnit.why_needed?.ja ?? '');
      setWhyEn(existingUnit.why_needed?.en ?? '');
      setControlJa(existingUnit.control_points?.ja ?? '');
      setControlEn(existingUnit.control_points?.en ?? '');
      setTroublesJa(existingUnit.troubles?.ja ?? '');
      setTroublesEn(existingUnit.troubles?.en ?? '');
      setEconJa(existingUnit.economics_constraint?.ja ?? '');
      setEconEn(existingUnit.economics_constraint?.en ?? '');
      setEngineerJa(existingUnit.engineer_note?.ja ?? '');
      setEngineerEn(existingUnit.engineer_note?.en ?? '');
      setInputsText((existingUnit.inputs ?? []).join(', '));
      setOutputsText((existingUnit.outputs ?? []).join(', '));
      setSelectedCell(unitBoxMap[existingUnit.id] ?? { col: 4, row: 2 });
      const customUp = overrides.addedEdges.find((e) => e.to === existingUnit.id);
      const customDown = overrides.addedEdges.find((e) => e.from === existingUnit.id);
      setUpstreamId(customUp?.from ?? '');
      setDownstreamId(customDown?.to ?? '');
    } else {
      setUnitIdInput('');
      setLayer('L1');
      setRole('convert');
      setOptional(false);
      setSymbolId('hydrocracker');
      setNameJa('');
      setNameEn('');
      setSummaryJa('');
      setSummaryEn('');
      setWhyJa('');
      setWhyEn('');
      setControlJa('');
      setControlEn('');
      setTroublesJa('');
      setTroublesEn('');
      setEconJa('');
      setEconEn('');
      setEngineerJa('');
      setEngineerEn('');
      setInputsText('');
      setOutputsText('');
      const occupiedKeys = new Set(Object.values(unitBoxMap).map(cellKey));
      setSelectedCell(findNearestFreeCell(occupiedKeys, { col: 5, row: 1 }));
      setUpstreamId('fcc');
      setDownstreamId('blender');
    }
  }, [
    unitEditor.open,
    unitEditor.mode,
    unitEditor.unitId,
    unitEditor.draftCell,
    unitEditor.draftPosition,
    isEdit,
    existingUnit,
    unitBoxMap,
    catalog.unitSymbols,
    overrides.addedEdges,
  ]);

  useEffect(() => {
    if (!unitEditor.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeUnitEditor();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [unitEditor.open, closeUnitEditor]);

  if (!unitEditor.open) return null;

  const handleSelectOrDropCell = (cell: GridCell) => {
    const occupant = occupiedByOtherMap.get(cellKey(cell));
    // When creating a new unit, keep existing units undisturbed by preferring empty boxes
    if (!isEdit && occupant) {
      return;
    }
    setSelectedCell(cell);
    setDragHoverCell(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nameJa.trim() && !nameEn.trim()) {
      setFormError(ja ? '装置名を入力してください。' : 'Please provide a unit name.');
      return;
    }
    if (!summaryJa.trim() && !summaryEn.trim()) {
      setFormError(ja ? '1行概要（説明）を入力してください。' : 'Please provide a summary description.');
      return;
    }

    const existingIds = new Set(catalog.nodes.map((n) => n.id));
    const finalId = isEdit && existingUnit
      ? existingUnit.id
      : slugifyUnitId(unitIdInput || nameEn || nameJa, existingIds);

    const splitStreams = (val: string) =>
      val
        .split(/[,、]/)
        .map((s) => s.trim())
        .filter(Boolean);

    const resolvedPosition = layer === 'L1' ? cellToPosition(selectedCell) : undefined;

    const nextUnit: NodeItem = {
      ...(existingUnit ?? {}),
      id: finalId,
      layer,
      role,
      optional,
      name: {
        ja: nameJa.trim() || nameEn.trim(),
        ...(nameEn.trim() ? { en: nameEn.trim() } : {}),
      },
      summary: {
        ja: summaryJa.trim() || summaryEn.trim(),
        ...(summaryEn.trim() ? { en: summaryEn.trim() } : {}),
      },
      why_needed: whyJa.trim() || whyEn.trim()
        ? { ja: whyJa.trim() || whyEn.trim(), ...(whyEn.trim() ? { en: whyEn.trim() } : {}) }
        : undefined,
      control_points: controlJa.trim() || controlEn.trim()
        ? { ja: controlJa.trim() || controlEn.trim(), ...(controlEn.trim() ? { en: controlEn.trim() } : {}) }
        : undefined,
      troubles: troublesJa.trim() || troublesEn.trim()
        ? { ja: troublesJa.trim() || troublesEn.trim(), ...(troublesEn.trim() ? { en: troublesEn.trim() } : {}) }
        : undefined,
      economics_constraint: econJa.trim() || econEn.trim()
        ? { ja: econJa.trim() || econEn.trim(), ...(econEn.trim() ? { en: econEn.trim() } : {}) }
        : undefined,
      engineer_note: engineerJa.trim() || engineerEn.trim()
        ? { ja: engineerJa.trim() || engineerEn.trim(), ...(engineerEn.trim() ? { en: engineerEn.trim() } : {}) }
        : undefined,
      inputs: splitStreams(inputsText),
      outputs: splitStreams(outputsText),
      symbolId,
      position: resolvedPosition,
      updated: new Date().toISOString().slice(0, 10),
    };

    // If editing an existing unit and dropped on an occupied box, swap cleanly
    let baseOverrides = overrides;
    if (isEdit && existingUnit && layer === 'L1') {
      baseOverrides = moveUnitToCell(
        overrides,
        existingUnit.id,
        selectedCell,
        l1Units,
        catalog.unitPositions
      );
    }

    const nextOverrides = upsertUnitOverride(baseOverrides, nextUnit, {
      isNew: !isEdit,
      position: resolvedPosition,
      symbolId,
      upstreamIds: upstreamId ? [upstreamId] : [],
      downstreamIds: downstreamId ? [downstreamId] : [],
    });

    const ok = await saveOverrides(nextOverrides);
    if (ok) {
      closeUnitEditor();
    }
  };

  const handleDelete = async () => {
    if (!isEdit || !existingUnit) return;
    const nextOverrides = deleteUnitOverride(overrides, existingUnit.id);
    const ok = await saveOverrides(nextOverrides);
    if (ok) {
      closeUnitEditor();
    }
  };

  const stageLabel = pickText(MAP_COLUMN_STAGES[selectedCell.col], lang);
  const displayTitle = nameJa.trim() || nameEn.trim() || (ja ? '新しい装置' : 'New Unit');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeUnitEditor();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unit-editor-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <UnitIcon unitId={unitIdInput || symbolId} symbolId={symbolId} role={role} className="h-7 w-10" />
            <h2
              id="unit-editor-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isEdit
                ? ja
                  ? `装置を編集: ${pickText(existingUnit?.name, lang)}`
                  : `Edit Unit: ${pickText(existingUnit?.name, lang)}`
                : ja
                  ? '新しい装置を追加'
                  : 'Add New Process Unit'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeUnitEditor}
            aria-label={ja ? '装置エディタを閉じる' : 'Close unit editor'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Basic metadata */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="unit-name-ja" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {ja ? '装置名（日本語）*' : 'Unit Name (Japanese) *'}
              </label>
              <input
                id="unit-name-ja"
                type="text"
                value={nameJa}
                onChange={(e) => setNameJa(e.target.value)}
                placeholder={ja ? '例: アルキレーション装置' : 'e.g. アルキレーション装置'}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="unit-name-en" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {ja ? '装置名（英語）' : 'Unit Name (English)'}
              </label>
              <input
                id="unit-name-en"
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Alkylation Unit"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="unit-id-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {ja ? '装置ID（URLスラッグ・英数字）' : 'Unit ID (URL Slug)'}
              </label>
              <input
                id="unit-id-input"
                type="text"
                disabled={isEdit}
                value={unitIdInput}
                onChange={(e) => setUnitIdInput(e.target.value)}
                placeholder={ja ? '空欄で自動生成（例: alkylation）' : 'Auto-generated if blank'}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="unit-role-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '役割グループ' : 'Process Role'}
                </label>
                <select
                  id="unit-role-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as RoleId)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {t.roles[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-1.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={optional}
                    onChange={(e) => setOptional(e.target.checked)}
                    className="h-4 w-4 accent-sky-700"
                  />
                  <span>{ja ? '任意構成（点線枠）' : 'Optional Unit'}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Equipment Symbol Picker */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {ja ? '設備シンボル（アイコン形状）' : 'Equipment Symbol'}
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {AVAILABLE_EQUIPMENT_SYMBOLS.map((sym) => {
                const selected = symbolId === sym.id;
                return (
                  <button
                    key={sym.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSymbolId(sym.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors ${
                      selected
                        ? 'border-sky-700 bg-sky-50 font-semibold text-sky-950 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                    }`}
                  >
                    <UnitIcon unitId={sym.id} symbolId={sym.id} role={role} className="h-6 w-8 shrink-0" />
                    <span className="truncate text-[11px]">{pickText(sym.label, lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive 7x6 Drag & Drop Box Grid Placement (No X/Y Coordinates) */}
          {layer === 'L1' && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3 dark:border-slate-800 dark:bg-slate-950/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {ja
                      ? 'ボックス配置（ドラッグ＆ドロップまたは枠をクリック）'
                      : 'Box Grid Placement (Drag & Drop or Click Any Slot)'}
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                    {ja
                      ? `選択中: 列 ${selectedCell.col + 1}（${stageLabel}）・行 ${selectedCell.row + 1}`
                      : `Selected Box: Col ${selectedCell.col + 1} (${stageLabel}) · Row ${selectedCell.row + 1}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Draggable unit token to drag onto any box below */}
                  <div
                    draggable
                    data-testid="modal-draggable-unit"
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', 'place-unit-box');
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    className="inline-flex min-h-[32px] cursor-grab items-center gap-1.5 rounded-md border border-sky-700 bg-sky-700 px-2.5 text-xs font-semibold text-white active:cursor-grabbing dark:border-sky-500 dark:bg-sky-600"
                  >
                    <GripVertical className="h-3.5 w-3.5 opacity-85" aria-hidden="true" />
                    <span className="max-w-[140px] truncate">{displayTitle}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => startMapPositionPick(isEdit ? existingUnit?.id ?? null : null)}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-sky-300 bg-white px-2.5 text-xs font-semibold text-sky-800 hover:bg-sky-50 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-300"
                  >
                    <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ja ? '全体図上でボックスを選択' : 'Pick on Full Diagram'}</span>
                  </button>
                </div>
              </div>

              {/* 7 Columns x 6 Rows Interactive Box Grid */}
              <div className="overflow-x-auto">
                <div
                  role="grid"
                  aria-label={ja ? 'プロセス配置ボックスグリッド' : 'Process Unit Placement Box Grid'}
                  className="min-w-[660px] space-y-1"
                >
                  {/* Column Stage Headers */}
                  <div className="grid grid-cols-7 gap-1.5 px-0.5">
                    {MAP_COLUMN_STAGES.map((stage, col) => (
                      <div
                        key={`modal-col-${col}`}
                        className="truncate text-center text-[10px] font-bold text-slate-600 dark:text-slate-400"
                      >
                        {`${col + 1}. ${pickText(stage, lang)}`}
                      </div>
                    ))}
                  </div>

                  {/* 6 Rows of Boxes */}
                  {Array.from({ length: MAP_GRID_ROWS }).map((_, row) => (
                    <div key={`modal-row-${row}`} role="row" className="grid grid-cols-7 gap-1.5">
                      {Array.from({ length: MAP_GRID_COLS }).map((__, col) => {
                        const cell = { col, row };
                        const key = cellKey(cell);
                        const isSelected = selectedCell.col === col && selectedCell.row === row;
                        const occupant = occupiedByOtherMap.get(key);
                        const isHovered = dragHoverCell?.col === col && dragHoverCell?.row === row;
                        const blockedNew = !isEdit && Boolean(occupant);

                        return (
                          <div
                            key={key}
                            role="gridcell"
                            data-modal-cell={key}
                            data-col={col}
                            data-row={row}
                            onDragOver={(e) => {
                              if (blockedNew) return;
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                              setDragHoverCell(cell);
                            }}
                            onDragLeave={() => {
                              setDragHoverCell((prev) =>
                                prev && prev.col === col && prev.row === row ? null : prev
                              );
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              handleSelectOrDropCell(cell);
                            }}
                          >
                            {isSelected ? (
                              <div
                                draggable
                                data-testid="modal-selected-box"
                                onDragStart={(e) => {
                                  e.dataTransfer.setData('text/plain', 'place-unit-box');
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                                className="flex h-11 cursor-grab items-center justify-center gap-1 rounded-md border-2 border-sky-700 bg-sky-100 px-1.5 text-center shadow-xs active:cursor-grabbing dark:border-sky-400 dark:bg-sky-900/70"
                              >
                                <GripVertical className="h-3 w-3 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden="true" />
                                <span className="truncate text-[10px] font-bold text-sky-950 dark:text-sky-50">
                                  {displayTitle}
                                </span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={blockedNew}
                                onClick={() => handleSelectOrDropCell(cell)}
                                aria-label={
                                  occupant
                                    ? `${col + 1}-${row + 1}: ${pickText(occupant.name, lang)}`
                                    : `${ja ? '空きボックス' : 'Empty box'} ${col + 1}-${row + 1}`
                                }
                                className={`flex h-11 w-full items-center justify-center rounded-md border px-1 text-center text-[10px] transition-colors ${
                                  isHovered
                                    ? 'border-2 border-sky-600 bg-sky-50 font-semibold text-sky-900 dark:bg-sky-950/60 dark:text-sky-100'
                                    : occupant
                                      ? isEdit
                                        ? 'border-slate-300 bg-white text-slate-700 hover:border-amber-500 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                                        : 'cursor-not-allowed border-slate-200 bg-slate-100/80 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400'
                                      : 'border-dashed border-slate-300 bg-white/80 text-slate-400 hover:border-sky-600 hover:bg-sky-50/70 hover:text-sky-800 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-sky-500 dark:hover:text-sky-200'
                                }`}
                              >
                                <span className="truncate">
                                  {occupant
                                    ? pickText(occupant.name, lang)
                                    : `+ ${col + 1}-${row + 1}`}
                                </span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Upstream / Downstream Connection Selectors */}
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <div>
                  <label htmlFor="unit-upstream" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {ja ? '上流からの接続元' : 'Upstream Source'}
                  </label>
                  <select
                    id="unit-upstream"
                    value={upstreamId}
                    onChange={(e) => setUpstreamId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">{ja ? 'なし / 既定維持' : 'None / Default'}</option>
                    {l1Units
                      .filter((n) => n.id !== existingUnit?.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {pickText(n.name, lang)}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="unit-downstream" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {ja ? '下流への接続先' : 'Downstream Target'}
                  </label>
                  <select
                    id="unit-downstream"
                    value={downstreamId}
                    onChange={(e) => setDownstreamId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">{ja ? 'なし / 既定維持' : 'None / Default'}</option>
                    {l1Units
                      .filter((n) => n.id !== existingUnit?.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {pickText(n.name, lang)}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Summary & Description Fields */}
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-summary-ja" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '1行概要（日本語）*' : 'Summary (Japanese) *'}
                </label>
                <input
                  id="unit-summary-ja"
                  type="text"
                  value={summaryJa}
                  onChange={(e) => setSummaryJa(e.target.value)}
                  placeholder={ja ? '例: 分解ガスから高オクタン価ガソリン基材を合成する装置' : 'One-line summary'}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="unit-summary-en" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '1行概要（英語）' : 'Summary (English)'}
                </label>
                <input
                  id="unit-summary-en"
                  type="text"
                  value={summaryEn}
                  onChange={(e) => setSummaryEn(e.target.value)}
                  placeholder="One-line English summary"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-inputs" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '入力ストリーム（カンマ区切り）' : 'Inputs (comma-separated)'}
                </label>
                <input
                  id="unit-inputs"
                  type="text"
                  value={inputsText}
                  onChange={(e) => setInputsText(e.target.value)}
                  placeholder="例: イソブタン, オレフィン"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="unit-outputs" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '出力ストリーム（カンマ区切り）' : 'Outputs (comma-separated)'}
                </label>
                <input
                  id="unit-outputs"
                  type="text"
                  value={outputsText}
                  onChange={(e) => setOutputsText(e.target.value)}
                  placeholder="例: アルキレート（高オクタン基材）"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-why-ja" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? 'なぜ必要か（日本語）' : 'Why Needed (JA)'}
                </label>
                <textarea
                  id="unit-why-ja"
                  rows={2}
                  value={whyJa}
                  onChange={(e) => setWhyJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="unit-why-en" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? 'なぜ必要か（英語）' : 'Why Needed (EN)'}
                </label>
                <textarea
                  id="unit-why-en"
                  rows={2}
                  value={whyEn}
                  onChange={(e) => setWhyEn(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-control-ja" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '規格・管理ポイント（日本語）' : 'Control Points (JA)'}
                </label>
                <textarea
                  id="unit-control-ja"
                  rows={2}
                  value={controlJa}
                  onChange={(e) => setControlJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="unit-troubles-ja" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '起きうるトラブル（日本語）' : 'Potential Troubles (JA)'}
                </label>
                <textarea
                  id="unit-troubles-ja"
                  rows={2}
                  value={troublesJa}
                  onChange={(e) => setTroublesJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="unit-econ-ja" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? '経済性・制約（日本語）' : 'Economics & Constraints (JA)'}
                </label>
                <textarea
                  id="unit-econ-ja"
                  rows={2}
                  value={econJa}
                  onChange={(e) => setEconJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="unit-eng-ja" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {ja ? 'エンジニア向け注記（日本語）' : 'Engineer Note (JA)'}
                </label>
                <textarea
                  id="unit-eng-ja"
                  rows={2}
                  value={engineerJa}
                  onChange={(e) => setEngineerJa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div>
              {isEdit && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-300 px-3 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ja ? 'この装置を削除' : 'Delete Unit'}</span>
                </button>
              )}
              {isEdit && confirmDelete && (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs font-semibold text-rose-800 dark:text-rose-200">
                    {ja ? '本当に削除しますか？' : 'Confirm deletion?'}
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    className="rounded bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    {ja ? '削除する' : 'Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    {ja ? '戻る' : 'Cancel'}
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeUnitEditor}
                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {ja ? 'キャンセル' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {saving
                    ? ja
                      ? '保存中...'
                      : 'Saving...'
                    : ja
                      ? '変更を保存'
                      : 'Save Changes'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
