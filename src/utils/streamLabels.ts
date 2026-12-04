import type { Lang } from '../types/data';

export const STREAM_LABELS: Record<string, { ja: string; en: string }> = {
  'crude-oil': { ja: '原油', en: 'Crude oil' },
  'natural-gas': { ja: '天然ガス', en: 'Natural gas' },
  'refined-products': { ja: '石油製品', en: 'Refined products' },
  'lng': { ja: 'LNG', en: 'LNG' },
  'jet': { ja: 'ジェット燃料', en: 'Jet fuel' },
  'kero': { ja: '灯油', en: 'Kerosene' },
  'gasoline': { ja: 'ガソリン', en: 'Gasoline' },
  'diesel': { ja: '軽油', en: 'Diesel' },
  'asphalt': { ja: 'アスファルト', en: 'Asphalt' },
  'lube': { ja: '潤滑油', en: 'Lubricants' },
  'naphtha-petchem': { ja: '石油化学用ナフサ', en: 'Petrochemical naphtha' },
  'petrochemicals': { ja: '基礎化学品', en: 'Petrochemicals' },
  'delivered-products': { ja: '出荷製品', en: 'Delivered products' },
  '原油': { ja: '原油', en: 'Crude oil' },
  '洗浄水': { ja: '洗浄水', en: 'Wash water' },
  '脱塩原油': { ja: '脱塩原油', en: 'Desalted crude' },
  '塩水': { ja: '塩水', en: 'Brine water' },
  'gas-lpg': { ja: 'ガス・LPG', en: 'Gas / LPG' },
  'ガス・LPG': { ja: 'ガス・LPG', en: 'Gas / LPG' },
  'naphtha': { ja: 'ナフサ', en: 'Naphtha' },
  'kerosene': { ja: '灯油・ジェット留分', en: 'Kerosene / Jet cut' },
  'gas-oil': { ja: '軽油留分', en: 'Gas oil (Diesel) cut' },
  'atm-residue': { ja: '常圧残油', en: 'Atm. residue' },
  '常圧残油': { ja: '常圧残油', en: 'Atm. residue' },
  '減圧軽油（VGO）': { ja: '減圧軽油（VGO）', en: 'Vacuum gas oil (VGO)' },
  'VGO': { ja: 'VGO（減圧軽油）', en: 'Vacuum gas oil (VGO)' },
  '減圧残油': { ja: '減圧残油', en: 'Vacuum residue' },
  'ナフサ': { ja: 'ナフサ', en: 'Naphtha' },
  '水素': { ja: '水素', en: 'Hydrogen' },
  '脱硫ナフサ': { ja: '脱硫ナフサ', en: 'Desulfurized naphtha' },
  '灯油留分': { ja: '灯油留分', en: 'Kerosene cut' },
  '精製灯油': { ja: '精製灯油', en: 'Hydrotreated kerosene' },
  '灯油': { ja: '灯油', en: 'Kerosene' },
  '乾燥ジェット留分': { ja: '乾燥ジェット留分', en: 'Dried jet cut' },
  'ジェット燃料': { ja: 'ジェット燃料', en: 'Jet fuel' },
  '軽油留分': { ja: '軽油留分', en: 'Diesel cut' },
  '低硫黄軽油': { ja: '低硫黄軽油', en: 'Ultra-low sulfur diesel' },
  '重質ナフサ': { ja: '重質ナフサ', en: 'Heavy naphtha' },
  '高オクタン基材': { ja: '高オクタン基材', en: 'High-octane reformate' },
  '芳香族': { ja: '芳香族', en: 'Aromatics' },
  'VGO等': { ja: 'VGO等', en: 'VGO / heavy feeds' },
  '分解ガソリン': { ja: '分解ガソリン', en: 'Cracked gasoline' },
  '分解ガソリン等': { ja: '分解ガソリン等', en: 'FCC gasoline & blendstocks' },
  'LPG': { ja: 'LPG', en: 'LPG' },
  '分解軽油': { ja: '分解軽油', en: 'Light cycle oil' },
  '軽質製品': { ja: '軽質製品', en: 'Light products' },
  '残油': { ja: '残油', en: 'Residue' },
  '軽質分': { ja: '軽質分', en: 'Light fractions' },
  '重質基材': { ja: '重質基材', en: 'Heavy blendstock' },
  'アスファルト': { ja: 'アスファルト', en: 'Asphalt' },
  '減圧留分': { ja: '減圧留分', en: 'Vacuum distillates' },
  '潤滑油基油': { ja: '潤滑油基油', en: 'Lube base oil' },
  '基油': { ja: '基油', en: 'Lube base oil' },
  '乾いたジェット/灯油': { ja: '乾いたジェット/灯油', en: 'Dry jet / kerosene' },
  'ジェット': { ja: 'ジェット燃料', en: 'Jet fuel' },
  '規格適合ジェット': { ja: '規格適合ジェット', en: 'On-spec jet fuel' },
  '軽質ガス': { ja: '軽質ガス', en: 'Light gas' },
  '燃料ガス': { ja: '燃料ガス', en: 'Fuel gas' },
  '硫化水素': { ja: '硫化水素（H2S）', en: 'Hydrogen sulfide (H2S)' },
  '硫黄': { ja: '硫黄', en: 'Elemental sulfur' },
  '天然ガス等': { ja: '天然ガス等', en: 'Natural gas / light ends' },
  '各基材': { ja: '各調合基材', en: 'Blendstocks' },
  '規格製品': { ja: '規格適合製品', en: 'Finished spec products' },
  '出荷前製品': { ja: '出荷前製品（検査）', en: 'Pre-release batch (QC)' },
  '製品出荷': { ja: '製品出荷', en: 'Product dispatch' },
  '製品サンプル': { ja: '製品サンプル', en: 'Product sample' },
  '出荷許可製品': { ja: '出荷許可製品', en: 'Released product' },
  '製品': { ja: '製品', en: 'Finished product' },
  '船': { ja: 'タンカー（船）', en: 'Marine tanker' },
  'ローリー': { ja: 'タンクローリー', en: 'Tank truck' },
  '配管': { ja: 'パイプライン', en: 'Pipeline' },
};

const STREAM_SEPARATORS: Record<Lang, string> = {
  ja: '、',
  en: ', ',
};

export function translateStreamLabel(stream: string | undefined, lang: Lang): string {
  if (!stream) return '';
  return STREAM_LABELS[stream]?.[lang] ?? stream;
}

export function formatStreamList(items: string[], lang: Lang): string {
  return items
    .map((item) => translateStreamLabel(item, lang))
    .join(STREAM_SEPARATORS[lang]);
}
