import { useEffect, useRef } from 'react';
import { Lock, Unlock, X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { i18nByLang } from '../data';
import type { Lang } from '../types/data';

export interface AccessibilityPrefs {
  largeText: boolean;
  reduceMotion: boolean;
  darkMode: boolean;
}

interface SettingsModalProps {
  open: boolean;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  engineerMode: boolean;
  onToggleEngineerMode: () => void;
  prefs: AccessibilityPrefs;
  onChange: (next: AccessibilityPrefs) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  lang,
  onChangeLang,
  engineerMode,
  onToggleEngineerMode,
  prefs,
  onChange,
  onClose,
}: SettingsModalProps) {
  const { isEditorUnlocked, openAuthModal, lockEditor } = useContent();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const ja = lang === 'ja';
  const t = i18nByLang[lang];

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-dialog-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 id="settings-dialog-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.nav.settings}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={ja ? '設定を閉じる' : 'Close settings'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {/* Language switcher (F-16) */}
          <div className="flex min-h-[44px] items-center justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <div>
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                {ja ? '表示言語 / Language' : 'Language / 表示言語'}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {ja ? '日本語と英語を切り替えます' : 'Switch between Japanese and English'}
              </span>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                aria-pressed={lang === 'ja'}
                onClick={() => onChangeLang('ja')}
                className={`min-h-[36px] rounded px-2.5 text-xs font-semibold ${
                  lang === 'ja'
                    ? 'bg-sky-700 text-white'
                    : 'border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                日本語
              </button>
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => onChangeLang('en')}
                className={`min-h-[36px] rounded px-2.5 text-xs font-semibold ${
                  lang === 'en'
                    ? 'bg-sky-700 text-white'
                    : 'border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {/* Engineer mode (F-15) */}
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <div>
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                {ja ? 'エンジニアモード' : 'Engineer Mode'}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {ja ? '詳細な管理項目・運転監視視点を表示' : 'Show detailed monitoring & engineering notes'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={engineerMode}
              onChange={onToggleEngineerMode}
              className="h-5 w-5 accent-sky-700"
            />
          </label>

          {/* Text size (F-17) */}
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <div>
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                {ja ? '文字サイズを大きくする' : 'Larger Text Size'}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {ja ? '全体の文字サイズを拡大します' : 'Scale up base typography'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={prefs.largeText}
              onChange={(e) => onChange({ ...prefs, largeText: e.target.checked })}
              className="h-5 w-5 accent-sky-700"
            />
          </label>

          {/* Reduce motion (F-17) */}
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <div>
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                {ja ? '動きを減らす' : 'Reduce Motion'}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {ja ? '流れの粒子アニメ等を停止します' : 'Pause animated flow particles & transitions'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={prefs.reduceMotion}
              onChange={(e) => onChange({ ...prefs, reduceMotion: e.target.checked })}
              className="h-5 w-5 accent-sky-700"
            />
          </label>

          {/* Dark mode (F-17) */}
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <div>
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                {ja ? 'ダークモード' : 'Dark Mode'}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {ja ? '暗色ベースの画面表示に切り替えます' : 'Switch to dark slate palette'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={prefs.darkMode}
              onChange={(e) => onChange({ ...prefs, darkMode: e.target.checked })}
              className="h-5 w-5 accent-sky-700"
            />
          </label>

          {/* Password-protected Editor Mode */}
          <div className="flex min-h-[44px] items-center justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
            <div>
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                {ja ? '編集モード（パスワード保護）' : 'Editor Mode (Password)'}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {isEditorUnlocked
                  ? ja
                    ? '現在ロック解除済みです'
                    : 'Currently unlocked'
                  : ja
                    ? '装置・説明文・セクションを編集します'
                    : 'Add units, edit descriptions & sections'}
              </span>
            </div>
            {isEditorUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  lockEditor();
                  onClose();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ja ? 'ロックする' : 'Lock'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openAuthModal();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Unlock className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                <span>{ja ? '編集を開く' : 'Unlock'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            {ja ? '閉じる' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
