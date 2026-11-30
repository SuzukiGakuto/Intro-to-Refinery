import type { CrudeItem, KnobItem, LocalizedText } from '../types/data';
import type { FractionYieldResult } from './model';

export type SankeyFractionId = 'gas-lpg' | 'naphtha' | 'kero-jet' | 'diesel' | 'residue';

export interface SankeyBand {
  id: SankeyFractionId;
  label: LocalizedText;
  downstreamUnitId: string;
  downstreamLabel: LocalizedText;
  href: string;
  cutRangeLabel: string;
  weightWt: number;
  shareRatio: number;
  leftY0: number;
  leftY1: number;
  rightY0: number;
  rightY1: number;
  midYLeft: number;
  midYRight: number;
  pathD: string;
  fill: string;
  stroke: string;
  textColor: string;
}

export interface SankeyLayout {
  viewBoxWidth: number;
  viewBoxHeight: number;
  sourceX: number;
  sourceWidth: number;
  sourceTopY: number;
  sourceBottomY: number;
  targetX: number;
  targetWidth: number;
  totalWt: number;
  bands: SankeyBand[];
}

export interface CduTowerCutGeometry {
  keroRatio: number; // 0..1 across knob range
  keroBandTopY: number;
  keroBandHeight: number;
  keroDrawY: number;
  dieselBandTopY: number;
  dieselBandHeight: number;
  dieselDrawY: number;
  naphthaEndC: number;
  keroEndC: number;
  atmEndC: number;
}

const FRACTION_STYLES: Record<
  SankeyFractionId,
  {
    label: LocalizedText;
    downstreamUnitId: string;
    downstreamLabel: LocalizedText;
    fill: string;
    stroke: string;
    textColor: string;
  }
> = {
  'gas-lpg': {
    label: { ja: 'ガス・LPG', en: 'Gas / LPG' },
    downstreamUnitId: 'gas-plant',
    downstreamLabel: { ja: 'ガス回収', en: 'Gas Plant' },
    fill: '#64748b',
    stroke: '#475569',
    textColor: '#0f172a',
  },
  naphtha: {
    label: { ja: 'ナフサ', en: 'Naphtha' },
    downstreamUnitId: 'naphtha-hdt',
    downstreamLabel: { ja: 'ナフサHDT・改質', en: 'Naphtha HDT' },
    fill: '#0284c7',
    stroke: '#0369a1',
    textColor: '#0c4a6e',
  },
  'kero-jet': {
    label: { ja: '灯油・ジェット', en: 'Kero / Jet' },
    downstreamUnitId: 'kero-hdt',
    downstreamLabel: { ja: '灯油HDT（Jet/灯油）', en: 'Kero HDT' },
    fill: '#0d9488',
    stroke: '#0f766e',
    textColor: '#115e59',
  },
  diesel: {
    label: { ja: '軽油', en: 'Diesel' },
    downstreamUnitId: 'diesel-hdt',
    downstreamLabel: { ja: '軽油HDT', en: 'Diesel HDT' },
    fill: '#d97706',
    stroke: '#b45309',
    textColor: '#78350f',
  },
  residue: {
    label: { ja: '常圧残油', en: 'Atm. Residue' },
    downstreamUnitId: 'vdu',
    downstreamLabel: { ja: '減圧蒸留（VDU）', en: 'Vacuum Unit (VDU)' },
    fill: '#4338ca',
    stroke: '#3730a3',
    textColor: '#312e81',
  },
};

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

export function buildSankeyRibbonPath(
  x0: number,
  x1: number,
  leftY0: number,
  leftY1: number,
  rightY0: number,
  rightY1: number
): string {
  const cx = (x0 + x1) / 2;
  return [
    `M ${fmt(x0)} ${fmt(leftY0)}`,
    `C ${fmt(cx)} ${fmt(leftY0)}, ${fmt(cx)} ${fmt(rightY0)}, ${fmt(x1)} ${fmt(rightY0)}`,
    `L ${fmt(x1)} ${fmt(rightY1)}`,
    `C ${fmt(cx)} ${fmt(rightY1)}, ${fmt(cx)} ${fmt(leftY1)}, ${fmt(x0)} ${fmt(leftY1)}`,
    'Z',
  ].join(' ');
}

export function buildYieldSankeyLayout(
  crude: CrudeItem,
  yields: FractionYieldResult,
  keroEndPointC: number,
  knob: KnobItem
): SankeyLayout {
  const viewBoxWidth = 940;
  const viewBoxHeight = 270;
  const sourceX = 195;
  const sourceWidth = 22;
  const targetX = 635;
  const targetWidth = 22;
  const topMargin = 18;
  const bottomMargin = 18;
  const gapPx = 10;

  const clampedKeroEnd = Math.round(
    Math.max(knob.range.min, Math.min(knob.range.max, keroEndPointC))
  );
  const residueCutC = crude.provenance?.residue_cut_c ?? knob.atm_end_c;

  const rawEntries: Array<{ id: SankeyFractionId; weightWt: number; cutRangeLabel: string }> = [
    {
      id: 'gas-lpg',
      weightWt: yields.gasLpgWt,
      cutRangeLabel: `<${knob.gas_end_c}°C`,
    },
    {
      id: 'naphtha',
      weightWt: yields.naphthaWt,
      cutRangeLabel: `${knob.gas_end_c}–${knob.naphtha_end_c}°C`,
    },
    {
      id: 'kero-jet',
      weightWt: yields.keroJetWt,
      cutRangeLabel: `${knob.naphtha_end_c}–${clampedKeroEnd}°C`,
    },
    {
      id: 'diesel',
      weightWt: yields.dieselWt,
      cutRangeLabel: `${clampedKeroEnd}–${residueCutC}°C`,
    },
    {
      id: 'residue',
      weightWt: yields.residueWt,
      cutRangeLabel: `>${residueCutC}°C`,
    },
  ];

  const sumWt = rawEntries.reduce((acc, item) => acc + Math.max(0, item.weightWt), 0);
  const safeTotal = sumWt > 0 ? sumWt : 100;

  const sourceHeight = viewBoxHeight - topMargin - bottomMargin;
  const totalGaps = gapPx * (rawEntries.length - 1);
  const targetTotalBandHeight = Math.max(80, sourceHeight - totalGaps);

  const bands: SankeyBand[] = [];
  let leftCursor = topMargin;
  let rightCursor = topMargin;

  for (const entry of rawEntries) {
    const shareRatio = Math.max(0, entry.weightWt) / safeTotal;
    const leftBandH = shareRatio * sourceHeight;
    // Keep thin streams visible while strictly preserving proportional allocation
    const rightBandH = Math.max(6, shareRatio * targetTotalBandHeight);

    const leftY0 = leftCursor;
    const leftY1 = leftCursor + leftBandH;
    const rightY0 = rightCursor;
    const rightY1 = rightCursor + rightBandH;

    const style = FRACTION_STYLES[entry.id];
    const ribbonStartX = sourceX + sourceWidth;
    const pathD = buildSankeyRibbonPath(
      ribbonStartX,
      targetX,
      leftY0,
      leftY1,
      rightY0,
      rightY1
    );

    bands.push({
      id: entry.id,
      label: style.label,
      downstreamUnitId: style.downstreamUnitId,
      downstreamLabel: style.downstreamLabel,
      href: `/unit/${style.downstreamUnitId}/`,
      cutRangeLabel: entry.cutRangeLabel,
      weightWt: entry.weightWt,
      shareRatio,
      leftY0,
      leftY1,
      rightY0,
      rightY1,
      midYLeft: (leftY0 + leftY1) / 2,
      midYRight: (rightY0 + rightY1) / 2,
      pathD,
      fill: style.fill,
      stroke: style.stroke,
      textColor: style.textColor,
    });

    leftCursor = leftY1;
    rightCursor = rightY1 + gapPx;
  }

  return {
    viewBoxWidth,
    viewBoxHeight,
    sourceX,
    sourceWidth,
    sourceTopY: topMargin,
    sourceBottomY: topMargin + sourceHeight,
    targetX,
    targetWidth,
    totalWt: Math.round(sumWt * 10) / 10,
    bands,
  };
}

/**
 * Computes tray cut highlight zone geometry inside CduInsideSvg (tower trays box: y=75..220).
 * Driven directly by knob bounds and current keroEndPointC so changing data updates SVG cleanly.
 */
export function buildCduTowerCutGeometry(
  keroEndPointC: number,
  knob: KnobItem
): CduTowerCutGeometry {
  const { min, max } = knob.range;
  const clamped = Math.max(min, Math.min(max, keroEndPointC));
  const span = max - min || 1;
  const keroRatio = (clamped - min) / span;

  // Inside CduInsideSvg tray section (y=75..220):
  // Top y=75..112 is Naphtha overhead zone; y=112..218 splits Kero/Jet (upper) and Diesel (lower)
  const keroBandTopY = 112;
  const maxZoneBottomY = 216;
  const minKeroHeight = 28;
  const maxKeroHeight = 68;
  const keroBandHeight = Math.round(minKeroHeight + keroRatio * (maxKeroHeight - minKeroHeight));
  const keroDrawY = Math.round(keroBandTopY + keroBandHeight * 0.52);

  const dieselBandTopY = keroBandTopY + keroBandHeight + 2;
  const dieselBandHeight = Math.max(20, maxZoneBottomY - dieselBandTopY);
  const dieselDrawY = Math.round(dieselBandTopY + dieselBandHeight * 0.55);

  return {
    keroRatio,
    keroBandTopY,
    keroBandHeight,
    keroDrawY,
    dieselBandTopY,
    dieselBandHeight,
    dieselDrawY,
    naphthaEndC: knob.naphtha_end_c,
    keroEndC: Math.round(clamped),
    atmEndC: knob.atm_end_c,
  };
}
