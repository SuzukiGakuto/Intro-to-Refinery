import type { I18nStrings, ProductColorToken } from '../types/data';

export type TourStepKey = 'step_1' | 'step_2' | 'step_3' | 'step_4' | 'step_5' | 'step_6';

export interface GuidedTourStepConfig {
  id: TourStepKey;
  stepNumber: number;
  highlightUnits: string[];
  focusUnitId: string;
  colorToken: ProductColorToken;
  relatedConcepts?: string[];
  relatedUnitIds: string[];
}

export const GUIDED_TOUR_STEPS: GuidedTourStepConfig[] = [
  {
    id: 'step_1',
    stepNumber: 1,
    highlightUnits: ['crude-tank', 'desalter', 'cdu', 'kero-hdt', 'fcc', 'blender', 'product-tank'],
    focusUnitId: 'cdu',
    colorToken: 'teal',
    relatedUnitIds: ['crude-tank', 'cdu', 'kero-hdt', 'blender'],
  },
  {
    id: 'step_2',
    stepNumber: 2,
    highlightUnits: ['crude-tank', 'desalter'],
    focusUnitId: 'desalter',
    colorToken: 'slate',
    relatedUnitIds: ['crude-tank', 'desalter'],
  },
  {
    id: 'step_3',
    stepNumber: 3,
    highlightUnits: ['desalter', 'cdu'],
    focusUnitId: 'cdu',
    colorToken: 'sky',
    relatedConcepts: ['distillation', 'flashing'],
    relatedUnitIds: ['cdu'],
  },
  {
    id: 'step_4',
    stepNumber: 4,
    highlightUnits: ['vdu', 'naphtha-hdt', 'kero-hdt', 'diesel-hdt', 'reformer', 'fcc'],
    focusUnitId: 'kero-hdt',
    colorToken: 'teal',
    relatedConcepts: ['hydrotreating'],
    relatedUnitIds: ['vdu', 'kero-hdt', 'fcc', 'reformer'],
  },
  {
    id: 'step_5',
    stepNumber: 5,
    highlightUnits: ['blender', 'additive', 'product-tank', 'qc-release', 'loading'],
    focusUnitId: 'blender',
    colorToken: 'amber',
    relatedUnitIds: ['blender', 'additive', 'product-tank', 'loading'],
  },
  {
    id: 'step_6',
    stepNumber: 6,
    highlightUnits: ['crude-tank', 'desalter', 'cdu', 'vdu', 'kero-hdt', 'reformer', 'blender', 'product-tank', 'loading'],
    focusUnitId: 'cdu',
    colorToken: 'teal',
    relatedUnitIds: ['cdu', 'vdu', 'kero-hdt', 'blender'],
  },
];

export const TOTAL_TOUR_STEPS = GUIDED_TOUR_STEPS.length;

export interface GuidedTourStepCopy {
  navLabel: string;
  headline: string;
  body: string;
  points: [string, string, string];
  takeaway: string;
}

export function getTourStepCopy(
  homeCopy: I18nStrings['ui']['home'],
  stepKey: TourStepKey
): GuidedTourStepCopy {
  switch (stepKey) {
    case 'step_1':
      return {
        navLabel: homeCopy.step_1_nav,
        headline: homeCopy.step_1_headline,
        body: homeCopy.step_1_body,
        points: [homeCopy.step_1_p1, homeCopy.step_1_p2, homeCopy.step_1_p3],
        takeaway: homeCopy.step_1_takeaway,
      };
    case 'step_2':
      return {
        navLabel: homeCopy.step_2_nav,
        headline: homeCopy.step_2_headline,
        body: homeCopy.step_2_body,
        points: [homeCopy.step_2_p1, homeCopy.step_2_p2, homeCopy.step_2_p3],
        takeaway: homeCopy.step_2_takeaway,
      };
    case 'step_3':
      return {
        navLabel: homeCopy.step_3_nav,
        headline: homeCopy.step_3_headline,
        body: homeCopy.step_3_body,
        points: [homeCopy.step_3_p1, homeCopy.step_3_p2, homeCopy.step_3_p3],
        takeaway: homeCopy.step_3_takeaway,
      };
    case 'step_4':
      return {
        navLabel: homeCopy.step_4_nav,
        headline: homeCopy.step_4_headline,
        body: homeCopy.step_4_body,
        points: [homeCopy.step_4_p1, homeCopy.step_4_p2, homeCopy.step_4_p3],
        takeaway: homeCopy.step_4_takeaway,
      };
    case 'step_5':
      return {
        navLabel: homeCopy.step_5_nav,
        headline: homeCopy.step_5_headline,
        body: homeCopy.step_5_body,
        points: [homeCopy.step_5_p1, homeCopy.step_5_p2, homeCopy.step_5_p3],
        takeaway: homeCopy.step_5_takeaway,
      };
    case 'step_6':
      return {
        navLabel: homeCopy.step_6_nav,
        headline: homeCopy.step_6_headline,
        body: homeCopy.step_6_body,
        points: [homeCopy.step_6_p1, homeCopy.step_6_p2, homeCopy.step_6_p3],
        takeaway: homeCopy.step_6_takeaway,
      };
  }
}

export function clampTourIndex(index: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(TOTAL_TOUR_STEPS - 1, Math.round(index)));
}

export function getTourProgressPercent(stepIndex: number): number {
  const safe = clampTourIndex(stepIndex);
  return Math.round(((safe + 1) / TOTAL_TOUR_STEPS) * 100);
}

export function parseInitialTourState(search: string): { active: boolean; stepIndex: number } {
  if (!search) return { active: false, stepIndex: 0 };
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const tourParam = params.get('tour');
  if (!tourParam) return { active: false, stepIndex: 0 };
  if (tourParam === '1' || tourParam === 'true' || tourParam === 'start') {
    return { active: true, stepIndex: 0 };
  }
  const numeric = Number.parseInt(tourParam.replace(/^step-/, ''), 10);
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= TOTAL_TOUR_STEPS) {
    return { active: true, stepIndex: numeric - 1 };
  }
  return { active: true, stepIndex: 0 };
}
