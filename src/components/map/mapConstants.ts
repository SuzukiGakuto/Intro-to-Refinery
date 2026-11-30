import type { GridCell, Lang, ProductColorToken, RoleId } from '../../types/data';
import type { FractionYieldResult } from '../../utils/model';

export const SCHEMATIC_SHORT_LABELS: Record<string, { ja: string; en: string }> = {
  'kero-hdt': { ja: '灯油・Jet水素化精製', en: 'Kero / Jet HDT' },
  'residue-conv': { ja: '残油処理(コーカー等)', en: 'Residue Upgrading' },
  'lube-base': { ja: '潤滑油基油製造', en: 'Lube Base Oil' },
  dryer: { ja: '乾燥設備(コアレッサー)', en: 'Dryer / Coalescer' },
  additive: { ja: '添加剤注入', en: 'Additive Injection' },
  'gas-plant': { ja: 'ガス回収・アミン処理', en: 'Gas / Amine Plant' },
  loading: { ja: '出荷設備(船・ローリー)', en: 'Marine & Truck Loading' },
  utilities: { ja: '用役(蒸気・電力・フレア)', en: 'Utilities & Flare' },
};

export const MAX_SCHEMATIC_LABEL_CHARS: Record<Lang, number> = {
  ja: 13,
  en: 19,
};

export const ROLE_COLORS: Record<RoleId, { stroke: string; fill: string; legendUnit: string }> = {
  separate: { stroke: '#0369a1', fill: '#f0f9ff', legendUnit: 'cdu' },
  treat: { stroke: '#0f766e', fill: '#f0fdfa', legendUnit: 'kero-hdt' },
  convert: { stroke: '#b45309', fill: '#fffbeb', legendUnit: 'fcc' },
  blend: { stroke: '#4338ca', fill: '#eef2ff', legendUnit: 'blender' },
  logistics: { stroke: '#475569', fill: '#f8fafc', legendUnit: 'crude-tank' },
  utility: { stroke: '#64748b', fill: '#f1f5f9', legendUnit: 'utilities' },
};

export const ROUTE_ACCENT_HEX: Record<ProductColorToken, string> = {
  teal: '#0d9488',
  amber: '#d97706',
  rose: '#e11d48',
  emerald: '#059669',
  slate: '#475569',
  indigo: '#4f46e5',
  sky: '#0284c7',
};

export const ALL_ROLES: RoleId[] = [
  'separate',
  'treat',
  'convert',
  'blend',
  'logistics',
  'utility',
];

export const BACKBONE_FLOW_EDGES = new Set([
  'e-tank-desalt',
  'e-desalt-cdu',
  'e-cdu-kero',
  'e-cdu-diesel',
  'e-cdu-naphtha',
  'e-cdu-vdu',
]);

export function getStreamThickness(from: string, to: string, yields: FractionYieldResult): number {
  if (from === 'cdu' && to === 'kero-hdt') {
    return Math.max(2.2, Math.min(6, yields.keroJetWt / 3.8));
  }
  if (from === 'cdu' && to === 'diesel-hdt') {
    return Math.max(2.2, Math.min(6, yields.dieselWt / 4.5));
  }
  if (from === 'cdu' && to === 'naphtha-hdt') {
    return Math.max(2.2, Math.min(6, yields.naphthaWt / 6.5));
  }
  if (from === 'cdu' && to === 'vdu') {
    return Math.max(2.2, Math.min(6.5, yields.residueWt / 8.5));
  }
  return 2.6;
}

export interface PointerDragState {
  unitId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  svgX: number;
  svgY: number;
  active: boolean;
  sourceCell: GridCell;
  hoverCell: GridCell | null;
}
