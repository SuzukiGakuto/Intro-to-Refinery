import { useEffect, useState } from 'react';
import { getQuizzesForNode, pickText } from '../data';
import type { Lang } from '../types/data';

/**
 * F-14: Optional per-node confirmation quiz with NO score or ranking display.
 */
export function NodeQuizBlock({ nodeId, lang }: { nodeId: string; lang: Lang }) {
  const nodeQuizzes = getQuizzesForNode(nodeId);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const ja = lang === 'ja';

  useEffect(() => {
    setSelectedOption(null);
  }, [nodeId]);

  if (nodeQuizzes.length === 0) return null;
  const quiz = nodeQuizzes[0];
  const chosen = quiz.options.find((o) => o.id === selectedOption);

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950">
      <div className="font-semibold text-slate-900 dark:text-slate-100">
        {ja ? '理解度チェック（任意・スコアなし）' : 'Concept Check (Optional, ungraded)'}
      </div>
      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
        {pickText(quiz.question, lang)}
      </p>

      <div className="space-y-1.5">
        {quiz.options.map((opt) => {
          const picked = selectedOption === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={picked}
              onClick={() => setSelectedOption(opt.id)}
              className={`flex min-h-[40px] w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                picked
                  ? opt.correct
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                    : 'border-amber-600 bg-amber-50 text-amber-950 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-100'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <span>{pickText(opt.text, lang)}</span>
              {picked && (
                <span className="ml-2 shrink-0 font-semibold">
                  {opt.correct ? (ja ? '○ 正解' : 'Correct') : ja ? '△ もう一度' : 'Try again'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {chosen && (
        <p className="rounded-lg border border-slate-200 bg-white p-2.5 leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          {pickText(quiz.explanation, lang)}
        </p>
      )}
    </div>
  );
}
