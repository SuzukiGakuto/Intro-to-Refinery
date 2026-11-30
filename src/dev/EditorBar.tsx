/**
 * Dev-only editor toolbar component (intentionally kept unsplit inside src/dev/).
 * Production builds exclude src/dev/ via import.meta.env.DEV and Vite stripDevEditorModules().
 */
import { useState } from 'react';
import {
  Check,
  Crosshair,
  Download,
  Layers,
  PencilLine,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useContent } from '../context/ContentContext';
import type { Lang } from '../types/data';

export function EditorBar({ lang }: { lang: Lang }) {
  const {
    canUseDevEditor,
    isEditorUnlocked,
    hasCustomOverrides,
    saving,
    saveError,
    openAddUnitModal,
    openSectionEditor,
    resetOverrides,
    lockEditor,
    exportYamlBundle,
    pickingMapPosition,
    cancelMapPositionPick,
  } = useContent();

  const [confirmReset, setConfirmReset] = useState(false);
  const [exportedFeedback, setExportedFeedback] = useState(false);
  const ja = lang === 'ja';

  if (!canUseDevEditor || !isEditorUnlocked) return null;

  const handleExportYaml = () => {
    const yamlText = exportYamlBundle();
    const blob = new Blob([yamlText], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `refinery-data-export-${new Date().toISOString().slice(0, 10)}.yaml`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportedFeedback(true);
    window.setTimeout(() => setExportedFeedback(false), 2500);
  };

  return (
    <div
      role="region"
      aria-label={ja ? '開発用編集ツールバー' : 'Dev Editor Toolbar'}
      className="mx-auto mt-3 max-w-[1440px] px-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-2.5 dark:border-amber-800 dark:bg-amber-950/40">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-950 dark:text-amber-100">
            <PencilLine className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <span>{ja ? '開発用エディタ有効 (localhost)' : 'Dev Editor Active (localhost)'}</span>
          </span>
          <span className="text-xs text-amber-900/80 dark:text-amber-200/80">
            {pickingMapPosition
              ? ja
                ? 'プロセス図上の配置したいボックス枠をクリックしてください'
                : 'Click any grid box on the process diagram to place this unit'
              : ja
                ? '図上の装置はドラッグ移動可。変更後は「YAMLをエクスポート」して data/*.yaml に反映してください'
                : 'Drag units between boxes; export YAML to commit edits into data/*.yaml'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pickingMapPosition ? (
            <button
              type="button"
              onClick={cancelMapPositionPick}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-100"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ja ? '配置選択をキャンセル' : 'Cancel Map Pick'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={openAddUnitModal}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-sky-700 px-3 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ja ? '装置を追加' : 'Add Unit'}</span>
              </button>

              <button
                type="button"
                onClick={() => openSectionEditor('sections')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Layers className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                <span>{ja ? 'セクション編集' : 'Edit Sections'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportYaml}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                {exportedFeedback ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                )}
                <span>
                  {exportedFeedback
                    ? ja
                      ? 'YAMLを保存しました'
                      : 'YAML Downloaded'
                    : ja
                      ? 'YAMLをエクスポート'
                      : 'Export YAML'}
                </span>
              </button>

              {hasCustomOverrides && !confirmReset && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 text-xs font-medium text-rose-800 hover:bg-rose-50 whitespace-nowrap disabled:opacity-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200 dark:hover:bg-rose-950/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ja ? '変更をリセット' : 'Reset Edits'}</span>
                </button>
              )}

              {confirmReset && (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 dark:border-rose-800 dark:bg-rose-950/50">
                  <span className="text-xs font-semibold text-rose-900 dark:text-rose-100">
                    {ja ? '初期状態に戻しますか？' : 'Reset all edits?'}
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      await resetOverrides();
                      setConfirmReset(false);
                    }}
                    className="rounded bg-rose-700 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    {ja ? '確定' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {ja ? '戻る' : 'Cancel'}
                  </button>
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={lockEditor}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ja ? '編集を終了' : 'Close Editor'}</span>
          </button>
        </div>
      </div>

      {saveError && (
        <p
          role="alert"
          className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {saveError}
        </p>
      )}
    </div>
  );
}
