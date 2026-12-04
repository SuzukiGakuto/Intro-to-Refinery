import type { RefObject } from 'react';
import { ArrowRight, Compass, RotateCcw } from 'lucide-react';
import { i18nByLang } from '../../data';
import type { Lang } from '../../types/data';
import { HomeHeroVisual } from './HomeHeroVisual';

interface HomeHeroProps {
  lang: Lang;
  tourCompleted: boolean;
  hasVisitedTour: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onStartTour: () => void;
  onRestartTour: () => void;
  onNavigate: (path: string) => void;
}

export function HomeHero({
  lang,
  tourCompleted,
  hasVisitedTour,
  triggerRef,
  onStartTour,
  onRestartTour,
  onNavigate,
}: HomeHeroProps) {
  const h = i18nByLang[lang].ui.home;

  const primaryCtaLabel = tourCompleted
    ? h.cta_restart_tour
    : hasVisitedTour
      ? h.cta_resume_tour
      : h.cta_start_tour;

  return (
    <section
      aria-labelledby="hero-headline"
      className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 px-5 py-6 text-slate-50 shadow-sm sm:px-8 sm:py-9"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-[size:32px_32px]"
      />
      <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-8">
        <div className="space-y-4 lg:col-span-6">
          <div className="inline-flex items-center gap-2 border-l-2 border-teal-400 pl-2.5 font-mono text-[11px] font-semibold tracking-wider text-teal-300 uppercase">
            <span>{h.hero_eyebrow}</span>
          </div>

          <h1
            id="hero-headline"
            className="text-2xl font-bold leading-snug tracking-tight text-white text-balance sm:text-3xl lg:text-[2.125rem] lg:leading-[1.28]"
          >
            {h.hero_headline}
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {h.hero_description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              ref={triggerRef}
              type="button"
              onClick={tourCompleted ? onRestartTour : onStartTour}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-teal-300 focus-visible:outline-white"
            >
              {tourCompleted ? (
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{primaryCtaLabel}</span>
            </button>

            <a
              href="/map/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/map/');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-600 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800"
            >
              <span>{h.cta_open_map}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <HomeHeroVisual lang={lang} />
        </div>
      </div>
    </section>
  );
}
