import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import type { Lang } from '../types/data';

export function EditorAuthModal({ lang }: { lang: Lang }) {
  const {
    authModalOpen,
    closeAuthModal,
    authSource,
    authLoading,
    setupEditorPassword,
    loginEditor,
  } = useContent();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ja = lang === 'ja';

  useEffect(() => {
    if (!authModalOpen) {
      setPassword('');
      setConfirmPassword('');
      setError(null);
      setShowPassword(false);
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const isSetup = authSource === 'unclaimed';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSetup) {
      if (password.length < 6) {
        setError(
          ja
            ? 'パスワードは6文字以上で入力してください。'
            : 'Password must be at least 6 characters.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError(
          ja ? '確認用パスワードが一致しません。' : 'Passwords do not match.'
        );
        return;
      }
      setSubmitting(true);
      const res = await setupEditorPassword(password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? (ja ? '設定に失敗しました。' : 'Setup failed.'));
      }
      return;
    }

    if (!password) {
      setError(ja ? 'パスワードを入力してください。' : 'Please enter the editor password.');
      return;
    }

    setSubmitting(true);
    const res = await loginEditor(password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? (ja ? '認証に失敗しました。' : 'Authentication failed.'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-auth-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {isSetup ? (
              <ShieldCheck className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            )}
            <h2
              id="editor-auth-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isSetup
                ? ja
                  ? '編集モードの初期パスワード設定'
                  : 'Set Initial Editor Password'
                : ja
                  ? '編集モードのロック解除'
                  : 'Unlock Editor Mode'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label={ja ? '認証ダイアログを閉じる' : 'Close dialog'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {isSetup
            ? ja
              ? '編集パスワードがまだ設定されていません。最初に設定したパスワードがサーバー側に安全にハッシュ保存され、以降の編集ロック解除に必要になります。'
              : 'No editor password is configured yet. Create an initial password to secure Editor Mode on the server.'
            : ja
              ? '装置や説明文・セクション構成をインタラクティブに編集するには、編集パスワードを入力してください。'
              : 'Enter the editor password to add units, edit descriptions, and customize page sections.'}
        </p>

        {authLoading ? (
          <p className="mt-4 text-xs text-slate-500">{ja ? '確認中...' : 'Checking status...'}</p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="editor-password-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {isSetup
                  ? ja
                    ? '新しい編集パスワード（6文字以上）'
                    : 'New Editor Password (min 6 chars)'
                  : ja
                    ? '編集パスワード'
                    : 'Editor Password'}
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={inputRef}
                  id="editor-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  placeholder={ja ? 'パスワードを入力' : 'Enter password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? ja
                        ? 'パスワードを隠す'
                        : 'Hide password'
                      : ja
                        ? 'パスワードを表示'
                        : 'Show password'
                  }
                  className="absolute inset-y-0 right-1.5 inline-flex items-center px-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isSetup && (
              <div>
                <label
                  htmlFor="editor-password-confirm"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {ja ? 'パスワード（確認用）' : 'Confirm Password'}
                </label>
                <input
                  id="editor-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  placeholder={ja ? '同じパスワードを再入力' : 'Re-enter password'}
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeAuthModal}
                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {ja ? 'キャンセル' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {submitting
                    ? ja
                      ? '処理中...'
                      : 'Working...'
                    : isSetup
                      ? ja
                        ? 'パスワードを設定して開始'
                        : 'Set Password & Unlock'
                      : ja
                        ? 'ロック解除'
                        : 'Unlock Editor'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
