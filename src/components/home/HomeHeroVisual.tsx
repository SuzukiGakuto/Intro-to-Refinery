import { ArrowRight } from 'lucide-react';
import { i18nByLang } from '../../data';
import type { Lang, RoleId } from '../../types/data';
import { TypicalBadge } from '../MetaBadges';
import { UnitIcon } from '../UnitSymbolSvg';

interface StageItem {
  label: string;
  units: Array<{ id: string; role: RoleId; code: string }>;
  accentClass: string;
}

export function HomeHeroVisual({ lang }: { lang: Lang }) {
  const h = i18nByLang[lang].ui.home;

  const stages: StageItem[] = [
    {
      label: h.stage_receive,
      units: [
        { id: 'crude-tank', role: 'logistics', code: lang === 'ja' ? 'タンク' : 'Tank' },
        { id: 'desalter', role: 'separate', code: lang === 'ja' ? '脱塩' : 'Desalt' },
      ],
      accentClass: 'border-slate-600/80 bg-slate-900/90',
    },
    {
      label: h.stage_separate,
      units: [
        { id: 'cdu', role: 'separate', code: 'CDU' },
        { id: 'vdu', role: 'separate', code: 'VDU' },
      ],
      accentClass: 'border-sky-500/50 bg-sky-950/50',
    },
    {
      label: h.stage_upgrade,
      units: [
        { id: 'kero-hdt', role: 'treat', code: 'HDT' },
        { id: 'fcc', role: 'convert', code: 'FCC' },
      ],
      accentClass: 'border-teal-500/50 bg-teal-950/45',
    },
    {
      label: h.stage_blend,
      units: [
        { id: 'blender', role: 'blend', code: lang === 'ja' ? '調合' : 'Blend' },
        { id: 'product-tank', role: 'logistics', code: lang === 'ja' ? '出荷' : 'Release' },
      ],
      accentClass: 'border-amber-500/50 bg-amber-950/35',
    },
  ];

  const fractions = [
    {
      label: lang === 'ja' ? 'ガス・LPG' : 'Gas / LPG',
      dot: 'bg-sky-400',
    },
    {
      label: lang === 'ja' ? 'ガソリン' : 'Gasoline',
      dot: 'bg-rose-400',
    },
    {
      label: lang === 'ja' ? 'ジェット・灯油' : 'Jet / Kero',
      dot: 'bg-teal-400',
    },
    {
      label: lang === 'ja' ? '軽油' : 'Diesel',
      dot: 'bg-emerald-400',
    },
    {
      label: lang === 'ja' ? '残油・アスファルト' : 'Residue',
      dot: 'bg-slate-400',
    },
  ];

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-950/90 p-4 text-slate-100">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <span className="font-mono text-[11px] font-semibold tracking-wide text-teal-300">
          {h.plate_title}
        </span>
        <TypicalBadge lang={lang} darkSurface />
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stages.map((stage, idx) => (
          <div key={stage.label} className="relative flex flex-col">
            <div className={`flex-1 rounded-lg border p-2.5 ${stage.accentClass}`}>
              <div className="mb-2 text-[11px] font-semibold leading-tight text-slate-200">
                {stage.label}
              </div>
              <div className="flex items-center justify-around gap-1 rounded-md bg-white/95 px-1.5 py-2 dark:bg-slate-900">
                {stage.units.map((u) => (
                  <div key={u.id} className="flex flex-col items-center gap-0.5">
                    <UnitIcon unitId={u.id} role={u.role} className="h-6 w-9" />
                    <span className="font-mono text-[9.5px] font-semibold text-slate-700 dark:text-slate-300">
                      {u.code}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {idx < stages.length - 1 && (
              <span
                aria-hidden="true"
                className="pointer-events-none hidden sm:flex absolute -right-2.5 top-1/2 z-10 h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-teal-300"
              >
                <ArrowRight className="h-3 w-3" />
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/75 px-3 py-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>{h.cut_strip_label}</span>
          <span className="font-mono text-[10px] text-slate-400">20°C → 370°C+</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {fractions.map((frac) => (
            <div
              key={frac.label}
              className="inline-flex items-center gap-1.5 rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-[11px] text-slate-200"
            >
              <span className={`h-2 w-2 shrink-0 rounded-xs ${frac.dot}`} aria-hidden="true" />
              <span>{frac.label}</span>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
        {h.plate_caption}
      </p>
    </div>
  );
}
