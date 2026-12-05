import { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, GraduationCap } from 'lucide-react';
import { articles, i18nByLang, pickText } from '../../data';
import type { Lang, LocalizedText } from '../../types/data';
import { isSafeExternalUrl } from '../../utils/router';

interface CduLearningGuideDeckProps {
  lang: Lang;
  onNavigate: (path: string) => void;
}

const LEARNING_STEPS: Array<{
  title: LocalizedText;
  body: LocalizedText;
  takeaway: LocalizedText;
  links: Array<{ label: LocalizedText; href: string }>;
}> = [
  {
    title: {
      ja: '1. 「沸点帯（Boiling Range）」とは何か',
      en: '1. What Boiling Range Means',
    },
    body: {
      ja: '原油は1つの物質ではなく、メタンやプロパン（低温で気化）から重質油（数百℃でも液体のまま）まで、何百種類もの炭化水素の集合体です。水（100℃）のように1点の温度で沸騰せず、温度範囲ごとに次々と蒸発していきます。',
      en: 'Crude oil is a mixture of hundreds of hydrocarbons rather than a single compound. Unlike pure water boiling at 100°C, crude vaporizes progressively across a wide boiling temperature range.',
    },
    takeaway: {
      ja: '原油の価値や採れる製品の割合は「どの温度帯にどれだけの量（wt%）が含まれるか」で決まります。',
      en: 'Each crude’s fraction yield depends on how much mass sits within each boiling temperature band.',
    },
    links: [
      { label: { ja: '蒸留の原理カード', en: 'Distillation Concept' }, href: '/concept/distillation/' },
      { label: { ja: '用語集を見る', en: 'Refinery Glossary' }, href: '/glossary/' },
    ],
  },
  {
    title: {
      ja: '2. なぜCDUに入る前に原油を加熱するのか',
      en: '2. Why Crude Is Heated Before Entering the CDU',
    },
    body: {
      ja: '受入・脱塩を終えた原油は、予熱熱交換器で熱を回収したあと加熱炉で350℃前後まで温められ、気液が混ざった状態で蒸留塔のフラッシュゾーンに入ります。熱を加えることで軽い〜中間の油が蒸気になり、塔内を上昇できるようになります。',
      en: 'After desalting and preheating, crude is heated near 350°C in a fired heater before entering the CDU flash zone as a vapor-liquid mix so lighter components can vaporize and rise.',
    },
    takeaway: {
      ja: 'ただし熱分解（コーク生成）を防ぐため常圧では約370℃付近が加熱上限となり、それより重い油はVDU（減圧）へ送られます。',
      en: 'To avoid thermal cracking and coking, atmospheric heating stops around ~370°C; heavier residue goes to the VDU.',
    },
    links: [
      { label: { ja: 'フラッシュ蒸発の原理', en: 'Flashing Concept' }, href: '/concept/flashing/' },
      { label: { ja: 'CDU内部図解（L2）', en: 'CDU Inside View (L2)' }, href: '/unit/cdu/inside/' },
    ],
  },
  {
    title: {
      ja: '3. CDUは塔内の温度勾配で留分を分ける',
      en: '3. How the CDU Separates Fractions by Boiling Range',
    },
    body: {
      ja: 'CDUの塔内は上に行くほど温度が低く、下ほど高温です。上昇する蒸気と、塔頂から戻される冷たい液（還流：リフラックス）が棚段上で向流接触し、軽い成分は上段へ、重い成分は中・下段へ凝縮してサイドストリームとして抜き出されます。',
      en: 'Inside the CDU, temperatures fall toward the top. Rising vapors meet descending cooled reflux on trays, letting lighter cuts climb to overhead while middle cuts condense at side draws.',
    },
    takeaway: {
      ja: '1本の塔から上から順に「ガス・ナフサ → 灯油 → 軽油 → 常圧残油」と連続で取り分けます。',
      en: 'One continuous tower separates Gas/Naphtha at the top, Kero and Diesel at side draws, and Residue at the bottom.',
    },
    links: [
      { label: { ja: '常圧蒸留装置（CDU）詳細', en: 'CDU Unit Page' }, href: '/unit/cdu/' },
      { label: { ja: 'CDU内部図解（L2）', en: 'CDU Inside View (L2)' }, href: '/unit/cdu/inside/' },
    ],
  },
  {
    title: {
      ja: '4. 「カット点（Cut Point）」とは何か',
      en: '4. What a Cut Point Is',
    },
    body: {
      ja: 'カット点とは、たとえば「175℃までをナフサ、175〜240℃を灯油・ジェット、240〜370℃を軽油とする」のように、隣り合う留分を切り分ける沸点境界です。実際の塔では抜出温度・リフラックス・パンプアラウンド等で制御します。',
      en: 'A cut point is the target boiling boundary dividing adjacent fractions—for example 175°C between naphtha and kerosene, or 240°C between kerosene and diesel.',
    },
    takeaway: {
      ja: '本画面のカット温度スライダーは、このTBP換算カット境界を動かしたときの配分変化を可視化しています。',
      en: 'The cut-point controls let you experiment with moving those TBP-equivalent boiling boundaries.',
    },
    links: [{ label: { ja: '用語集を見る', en: 'Glossary' }, href: '/glossary/' }],
  },
  {
    title: {
      ja: '5. カット点を動かすと隣の留分に何が起きるか',
      en: '5. Why Cut Points Always Trade Off With Adjacent Fractions',
    },
    body: {
      ja: '原油の総量は100 wt%で決まっているため、灯油の上限を240℃から260℃へ上げると灯油留分は増えますが、そのぶんすぐ重い隣りの軽油留分が同じ量だけ減ります。しかも重い側が入ることで、灯油の氷点や軽油の引火点傾向も変化します。',
      en: 'Because crude mass sums to 100 wt%, raising the kerosene cut point expands kerosene strictly at the expense of diesel—and pulls heavier molecules into kerosene that affect freeze point and sulfur trends.',
    },
    takeaway: {
      ja: '「ある留分を増やす操作」は、常に「隣接留分の減少」と「性状トレードオフ」を伴います。',
      en: 'Gaining yield in one cut always reduces its neighbor and shifts cut quality.',
    },
    links: [
      { label: { ja: 'ジェット燃料ルート', en: 'Jet Fuel Route' }, href: '/route/jet/' },
      { label: { ja: '軽油ルート', en: 'Diesel Route' }, href: '/route/diesel/' },
    ],
  },
  {
    title: {
      ja: '6. なぜCDUの留分は「純粋な単一化合物」ではないのか',
      en: '6. Why CDU Cuts Are Mixtures, Not Pure Compounds',
    },
    body: {
      ja: '実装置の棚段分離には限界があり（重なり＝オーバーラップ）、また同じ沸点帯にも鎖状・環状・芳香族・硫黄化合物などが混在します。そのためCDUで分けた直後の油は完成品ではなく、後段の水素化精製（HDT）や改質・ブレンドで製品に仕上げます。',
      en: 'Real trays have finite separation sharpness (boiling overlap), and each boiling window contains paraffins, naphthenes, aromatics, and sulfur species—so straight-run cuts must go to hydrotreating, conversion, and blending.',
    },
    takeaway: {
      ja: '蒸留は「完成品づくり」の終点ではなく、後段プロセス（精製・改質・調合）へ渡す下分け工程です。',
      en: 'Distillation prepares intermediate feedstocks for downstream treating, conversion, and final blending.',
    },
    links: [{ label: { ja: '減圧蒸留装置（VDU）', en: 'VDU Unit Page' }, href: '/unit/vdu/' }],
  },
];

export function CduLearningGuideDeck({ lang, onNavigate }: CduLearningGuideDeckProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const ce = i18nByLang[lang].ui.crude_explorer;
  const step = LEARNING_STEPS[stepIdx];
  const noteArticles = articles.filter((a) => a.status === 'published' && a.url && isSafeExternalUrl(a.url)).slice(0, 2);

  return (
    <section
      data-testid="cdu-learning-guide"
      className="space-y-4 rounded-xl border border-sky-200 bg-sky-50/50 p-4 dark:border-sky-900 dark:bg-sky-950/30"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {ce.learn_heading}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{ce.learn_lead}</p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold text-sky-800 tabular-nums dark:text-sky-300">
          {stepIdx + 1} / {LEARNING_STEPS.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {LEARNING_STEPS.map((s, idx) => {
          const active = idx === stepIdx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-current={active ? 'step' : undefined}
              className={`min-h-[32px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-sky-700 bg-sky-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {idx + 1}. {pickText(s.title, lang).replace(/^\d+\.\s*/, '')}
            </button>
          );
        })}
      </div>

      <article className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {pickText(step.title, lang)}
        </h3>
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {pickText(step.body, lang)}
        </p>
        <p className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs font-medium text-sky-950 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-100">
          {pickText(step.takeaway, lang)}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              {ce.learn_related_links}:
            </span>
            {step.links.map((lk) => (
              <button
                key={lk.href}
                type="button"
                onClick={() => onNavigate(lk.href)}
                className="inline-flex min-h-[30px] items-center rounded border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-sky-700 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-950 dark:text-sky-400"
              >
                {pickText(lk.label, lang)} →
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{i18nByLang[lang].ui.panel.prev}</span>
            </button>
            <button
              type="button"
              disabled={stepIdx === LEARNING_STEPS.length - 1}
              onClick={() => setStepIdx((i) => Math.min(LEARNING_STEPS.length - 1, i + 1))}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-sky-700 bg-sky-700 px-2.5 text-xs font-medium text-white disabled:opacity-40"
            >
              <span>{i18nByLang[lang].ui.panel.next}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>

      {noteArticles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <BookOpen className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          {noteArticles.map((art) => (
            <a
              key={art.id}
              href={art.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-700 hover:underline dark:text-sky-400"
            >
              <span>{art.title}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
