import { m } from 'motion/react';
import { i18nByLang, knobs, pickText, rules } from '../data';
import type { CrudeItem, Lang } from '../types/data';
import { evaluateSpecFlags, type FractionYieldResult } from '../utils/model';
import { buildCduTowerCutGeometry } from '../utils/sankeyModel';
import { SourceButton, SpecStatusBadge, TierBadge, UnverifiedSourceBadge } from './MetaBadges';

interface CduInsideSvgProps {
  lang: Lang;
  selectedCrude: CrudeItem;
  keroEndPoint: number;
  onChangeKeroEndPoint: (val: number) => void;
  yields: FractionYieldResult;
  reduceMotion: boolean;
  onNavigate: (path: string) => void;
}

export function CduInsideSvg({
  lang,
  selectedCrude,
  keroEndPoint,
  onChangeKeroEndPoint,
  yields,
  reduceMotion,
  onNavigate,
}: CduInsideSvgProps) {
  const ja = lang === 'ja';
  const t = i18nByLang[lang];
  const knob = knobs[0];
  const cutGeo = buildCduTowerCutGeometry(keroEndPoint, knob);
  const specFlags = evaluateSpecFlags(keroEndPoint, selectedCrude, rules);

  const transitionCfg = reduceMotion
    ? { duration: 0 }
    : { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const };

  const sideDrawThickness = Math.max(2, Math.min(5.5, yields.keroJetWt / 4.2));
  const keroDrawPath = `M 846 ${cutGeo.keroDrawY} L 878 ${cutGeo.keroDrawY}`;
  const dieselDrawPath = `M 846 ${cutGeo.dieselDrawY} L 878 ${cutGeo.dieselDrawY}`;
  const residueCutC = selectedCrude.provenance?.residue_cut_c ?? knob.atm_end_c;

  return (
    <div className="space-y-4">
      {/* Synchronized L2 Kerosene Cut Slider & Educational Rule Feedback */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="cdu-inside-kero-slider"
              className="text-xs font-bold text-slate-900 dark:text-slate-100"
            >
              {pickText(knob.label, lang)}
            </label>
            <TierBadge tier={selectedCrude.tier} lang={lang} />
            {!selectedCrude.provenance?.source_verified && <UnverifiedSourceBadge lang={lang} />}
            <span
              title={t.educational_rule_tooltip}
              className="border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {t.educational_rule_badge}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
              {selectedCrude.name} ({ja ? `残油 >${residueCutC}℃ · wt%` : `Residue >${residueCutC}°C · wt%`})
            </span>
            <span className="font-mono text-sm font-bold text-teal-700 tabular-nums dark:text-teal-400">
              {keroEndPoint} °{knob.range.unit}
            </span>
            <SourceButton sourceId={knob.source} checked={knob.checked} lang={lang} />
          </div>
        </div>

        <div className="mt-2.5 grid gap-3 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <input
              id="cdu-inside-kero-slider"
              type="range"
              min={knob.range.min}
              max={knob.range.max}
              step={knob.range.step}
              value={keroEndPoint}
              onChange={(e) => onChangeKeroEndPoint(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-teal-700"
            />
            <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              <span>{knob.range.min}°C ({ja ? '軽め・引火点注意' : 'Lighter cut'})</span>
              <span>{knob.range.default}°C</span>
              <span>{knob.range.max}°C ({ja ? '重め・氷点注意' : 'Heavier cut'})</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs lg:col-span-5 lg:justify-end">
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {ja ? '灯油・Jet:' : 'Kero/Jet:'} <strong>{yields.keroJetWt} wt%</strong>
            </span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {ja ? '軽油:' : 'Diesel:'} <strong>{yields.dieselWt} wt%</strong>
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              {ja ? '氷点:' : 'Freeze:'}{' '}
              <SpecStatusBadge status={specFlags['jet-freeze'].status} lang={lang} isHeuristicRule />
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              {ja ? '引火点:' : 'Flash:'}{' '}
              <SpecStatusBadge status={specFlags['jet-flash'].status} lang={lang} isHeuristicRule />
            </span>
          </div>
        </div>

        {knob.cut_note && (
          <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            {pickText(knob.cut_note, lang)}
          </p>
        )}
      </div>

      {/* Main L2 CDU Internal Tower Schematic with Animated Vapor / Liquid / Side-Draw */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ja
              ? 'CDU（常圧蒸留装置）L2 内部ストリーム図 — 蒸気上昇・還流液下降・灯油側留抜き出し'
              : 'CDU (L2) Internal Tower Animation — Vapor Rise, Reflux Descent & Kerosene Side-Draw'}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-sky-500" aria-hidden="true" />
              {ja ? '↑ 蒸気の上昇' : '↑ Vapor rise'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-indigo-600" aria-hidden="true" />
              {ja ? '↓ 液（還流）の下降' : '↓ Liquid reflux'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-sm bg-teal-600" aria-hidden="true" />
              {ja ? '→ 灯油側留カット帯' : '→ Kero side-draw'}
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 1010 420"
          role="img"
          aria-label={ja ? 'CDU内部ストリーム図' : 'CDU internal process diagram'}
          data-testid="cdu-inside-svg"
          className="mx-auto h-auto w-full min-w-[740px] max-w-[1060px]"
        >
          <defs>
            <marker
              id="cdu-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369a1" />
            </marker>
            <marker
              id="cdu-arrow-teal"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
            </marker>
            <marker
              id="cdu-arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309" />
            </marker>
          </defs>

          {/* Feed train lines */}
          <line x1="95" y1="255" x2="135" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
          <line x1="205" y1="255" x2="245" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
          <line x1="345" y1="255" x2="380" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
          <line x1="460" y1="255" x2="500" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
          <line x1="575" y1="255" x2="615" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />

          {/* Crude Tank & Pump */}
          <rect x="20" y="230" width="75" height="50" rx="6" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
          <text x="57" y="252" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
            {ja ? '原油タンク' : 'Crude Tank'}
          </text>
          <text x="57" y="266" textAnchor="middle" fontSize="9" fill="#475569">
            {selectedCrude.name}
          </text>

          <rect x="135" y="235" width="70" height="40" rx="20" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
          <text x="170" y="259" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
            {ja ? '原油ポンプ' : 'Pump'}
          </text>

          {/* Preheat Heat Exchanger Train */}
          <rect x="245" y="225" width="100" height="60" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
          <text x="295" y="248" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
            {ja ? '予熱熱交換器列' : 'Preheat Train'}
          </text>
          <text x="295" y="265" textAnchor="middle" fontSize="8.5" fill="#475569">
            {ja ? '製品との熱回収' : 'Heat recovery'}
          </text>

          {/* Desalter */}
          <rect x="380" y="230" width="80" height="50" rx="8" fill="#f0fdfa" stroke="#0f766e" strokeWidth="1.5" />
          <text x="420" y="252" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
            {ja ? '脱塩装置' : 'Desalter'}
          </text>
          <text x="420" y="266" textAnchor="middle" fontSize="8.5" fill="#475569">
            {ja ? '塩水排出' : 'Brine out'}
          </text>

          {/* Additional Preheat */}
          <rect x="500" y="230" width="75" height="50" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
          <text x="537" y="252" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
            {ja ? '追加予熱' : 'Hot Preheat'}
          </text>
          <text x="537" y="266" textAnchor="middle" fontSize="8.5" fill="#475569">
            {ja ? '熱交換器' : 'Exchangers'}
          </text>

          {/* Fired Furnace -> Flash Zone (Primary Heat Source) */}
          <rect x="606" y="218" width="80" height="72" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="2" />
          <text x="646" y="242" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
            {ja ? '加熱炉' : 'Fired Heater'}
          </text>
          <text x="646" y="257" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#92400e">
            {ja ? '主熱源' : 'Primary heat'}
          </text>
          <text x="646" y="272" textAnchor="middle" fontSize="8" fill="#b45309">
            {ja ? '燃料燃焼で昇温' : 'Fired duty'}
          </text>
          <line x1="686" y1="255" x2="714" y2="255" stroke="#b45309" strokeWidth="2.8" markerEnd="url(#cdu-arrow-amber)" />

          {/* Main Distillation Column (widened to keep vapor/reflux lanes clear of tray labels) */}
          <rect x="714" y="52" width="132" height="292" rx="18" fill="#f8fafc" stroke="#0369a1" strokeWidth="2" />

          {/* Clickable Trays -> L3 Distillation */}
          <a
            href="/concept/distillation/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/concept/distillation/');
            }}
            aria-label={ja ? '塔内トレイ：原理「蒸留」へ' : 'Tower Trays: Open Distillation Principle'}
            className="cursor-pointer"
          >
            <rect x="738" y="72" width="84" height="148" rx="6" fill="#f0f9ff" stroke="#0284c7" strokeWidth="1.4" />

            {/* Naphtha Overhead Cut Zone */}
            <rect x="740" y="74" width="80" height="36" rx="4" fill="#e0f2fe" />
            <text x="780" y="88" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0c4a6e">
              {ja ? `ナフサ <${cutGeo.naphthaEndC}°C` : `Naphtha <${cutGeo.naphthaEndC}°C`}
            </text>
            <text x="780" y="100" textAnchor="middle" fontSize="7.5" fill="#0369a1">
              {yields.naphthaWt}%
            </text>

            {/* Dynamic Kerosene / Jet Cut Zone (synced to slider) */}
            <m.rect
              x={740}
              width={80}
              rx={4}
              fill="#ccfbf1"
              stroke="#0f766e"
              strokeWidth={1.6}
              initial={false}
              animate={{
                y: cutGeo.keroBandTopY,
                height: cutGeo.keroBandHeight,
              }}
              transition={transitionCfg}
            />
            <text
              x="780"
              y={cutGeo.keroDrawY - 2}
              textAnchor="middle"
              fontSize="8.2"
              fontWeight="700"
              fill="#115e59"
            >
              {ja ? `灯油・Jet (${yields.keroJetWt}%)` : `Kero/Jet (${yields.keroJetWt}%)`}
            </text>
            <text
              x="780"
              y={cutGeo.keroDrawY + 9}
              textAnchor="middle"
              fontSize="7.5"
              fontFamily="monospace"
              fill="#0f766e"
            >
              {`${cutGeo.naphthaEndC}–${cutGeo.keroEndC}°C`}
            </text>

            {/* Dynamic Diesel Cut Zone (contracts/expands inversely to Kero) */}
            <m.rect
              x={740}
              width={80}
              rx={4}
              fill="#fef3c7"
              stroke="#d97706"
              strokeWidth={1}
              initial={false}
              animate={{
                y: cutGeo.dieselBandTopY,
                height: cutGeo.dieselBandHeight,
              }}
              transition={transitionCfg}
            />
            {cutGeo.dieselBandHeight >= 22 && (
              <text
                x="780"
                y={cutGeo.dieselDrawY + 3}
                textAnchor="middle"
                fontSize="7.8"
                fontWeight="700"
                fill="#92400e"
              >
                {ja ? `軽油 ${yields.dieselWt}%` : `Diesel ${yields.dieselWt}%`}
              </text>
            )}

            {/* Tray Perforation Lines */}
            {[95, 118, 141, 164, 187, 210].map((y) => (
              <line key={y} x1="743" y1={y} x2="817" y2={y} stroke="#0369a1" strokeWidth="1" strokeDasharray="4 3" strokeOpacity="0.55" />
            ))}
          </a>

          {/* Ascending Vapor Stream (Dedicated Left Channel inside column, clear of tray labels) */}
          <path
            id="cdu-vapor-path"
            d="M 726 238 L 726 76"
            fill="none"
            stroke="#0284c7"
            strokeWidth="1.8"
            strokeDasharray="5 4"
            className={!reduceMotion ? 'animate-stream-flow' : undefined}
          />
          {reduceMotion ? (
            <text x="726" y="160" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0284c7">
              ↑
            </text>
          ) : (
            <g data-testid="cdu-vapor-motion">
              {[0, 0.7, 1.4].map((delay) => (
                <circle key={delay} r="3.2" fill="#0284c7" stroke="#ffffff" strokeWidth="0.9">
                  <animateMotion dur="2.1s" begin={`${delay}s`} repeatCount="indefinite" path="M 726 238 L 726 76" />
                </circle>
              ))}
            </g>
          )}

          {/* Descending Reflux Liquid Stream (Dedicated Right Channel inside column, clear of tray labels) */}
          <path
            id="cdu-reflux-path"
            d="M 834 82 L 834 226"
            fill="none"
            stroke="#4338ca"
            strokeWidth="1.6"
            strokeDasharray="4 4"
            className={!reduceMotion ? 'animate-stream-flow' : undefined}
          />
          {reduceMotion ? (
            <text x="834" y="160" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4338ca">
              ↓
            </text>
          ) : (
            <g data-testid="cdu-reflux-motion">
              {[0, 0.8].map((delay) => (
                <circle key={delay} r="2.8" fill="#4338ca" stroke="#ffffff" strokeWidth="0.8">
                  <animateMotion dur="2.2s" begin={`${delay}s`} repeatCount="indefinite" path="M 834 82 L 834 226" />
                </circle>
              ))}
            </g>
          )}

          {/* L3 Principle Link Callout */}
          <a
            href="/concept/distillation/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/concept/distillation/');
            }}
            aria-label={ja ? '原理「蒸留」カードを開く' : 'Open Distillation L3 Principle'}
            className="cursor-pointer"
          >
            <text x="780" y="66" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0369a1">
              {ja ? '→ L3: 蒸留の原理' : '→ L3: Distillation'}
            </text>
          </a>

          {/* Clickable Flash Zone -> L3 Flashing */}
          <a
            href="/concept/flashing/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/concept/flashing/');
            }}
            aria-label={ja ? 'フラッシュゾーン：原理「フラッシュ」へ' : 'Flash Zone: Open Flashing Principle'}
            className="cursor-pointer"
          >
            <rect x="738" y="232" width="84" height="46" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
            <text x="780" y="252" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#78350f">
              {ja ? 'フラッシュゾーン' : 'Flash Zone'}
            </text>
            <text x="780" y="266" textAnchor="middle" fontSize="8.2" fill="#b45309">
              {ja ? '→ L3: フラッシュ' : '→ L3: Flashing'}
            </text>
          </a>

          {/* Stripping Steam at Bottom (NO bottom reboiler) */}
          <line
            x1="664"
            y1="316"
            x2="714"
            y2="316"
            stroke="#475569"
            strokeWidth="2"
            strokeDasharray="4 2"
            markerEnd="url(#cdu-arrow)"
          />
          <rect x="514" y="297" width="150" height="38" rx="6" fill="#f8fafc" stroke="#64748b" strokeWidth="1.4" />
          <text x="589" y="313" textAnchor="middle" fontSize="9" fontWeight="700" fill="#1e293b">
            {ja ? 'ストリッピングスチーム' : 'Stripping Steam'}
          </text>
          <text x="589" y="326" textAnchor="middle" fontSize="8.2" fontWeight="600" fill="#b91c1c">
            {ja ? '（塔底リボイラーなし）' : '(No bottom reboiler)'}
          </text>

          {/* Bottoms -> Residue -> VDU */}
          <line x1="780" y1="344" x2="780" y2="384" stroke="#475569" strokeWidth="2.6" markerEnd="url(#cdu-arrow)" />
          <text x="780" y="403" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
            {ja
              ? `常圧残油 (${yields.residueWt}%) → VDUへ`
              : `Atm. Residue (${yields.residueWt}%) → To VDU`}
          </text>

          {/* Overhead -> Condenser -> Reflux Drum -> Reflux & Naphtha */}
          <path d="M 780 52 L 780 24 L 878 24" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
          <rect x="878" y="10" width="110" height="32" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
          <text x="933" y="29" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0f172a">
            {ja ? 'コンデンサー' : 'Condenser'}
          </text>

          <line x1="933" y1="42" x2="933" y2="62" stroke="#0369a1" strokeWidth="1.8" markerEnd="url(#cdu-arrow)" />
          <rect x="878" y="62" width="110" height="36" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
          <text x="933" y="78" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0f172a">
            {ja ? '還流ドラム' : 'Reflux Drum'}
          </text>
          <text x="933" y="91" textAnchor="middle" fontSize="8" fill="#475569">
            {ja ? `ガス・ナフサ (${yields.naphthaWt}%)` : `Gas / Naphtha (${yields.naphthaWt}%)`}
          </text>

          {/* Reflux return line */}
          <path d="M 878 80 L 846 80" fill="none" stroke="#4338ca" strokeWidth="1.8" markerEnd="url(#cdu-arrow)" />
          <text x="862" y="73" textAnchor="middle" fontSize="8" fontWeight="600" fill="#4338ca">
            {ja ? '還流' : 'Reflux'}
          </text>

          {/* Dynamic Kerosene Side-Draw Stream -> Side-Stripper */}
          <m.path
            d={keroDrawPath}
            fill="none"
            stroke="#0f766e"
            strokeWidth={sideDrawThickness}
            markerEnd="url(#cdu-arrow-teal)"
            initial={false}
            animate={{ d: keroDrawPath }}
            transition={transitionCfg}
          />
          {!reduceMotion && (
            <circle r="3" fill="#0d9488" stroke="#ffffff" strokeWidth="0.9" data-testid="cdu-sidedraw-motion">
              <animateMotion dur="1.4s" repeatCount="indefinite" path={keroDrawPath} />
            </circle>
          )}

          {/* Diesel Side-Draw Stream */}
          <m.path
            d={dieselDrawPath}
            fill="none"
            stroke="#d97706"
            strokeWidth={1.8}
            markerEnd="url(#cdu-arrow-amber)"
            initial={false}
            animate={{ d: dieselDrawPath }}
            transition={transitionCfg}
          />

          <a
            href="/concept/hydrotreating/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/concept/hydrotreating/');
            }}
            aria-label={ja ? 'サイドストリッパー・側流：原理「水素化精製」へ' : 'Side-Stripper & Side Draws: Open Hydrotreating Principle'}
            className="cursor-pointer"
          >
            <rect x="878" y="114" width="110" height="104" rx="6" fill="#f0fdfa" stroke="#0f766e" strokeWidth="1.5" />
            <text x="933" y="136" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#115e59">
              {ja ? 'サイドストリッパー' : 'Side-Stripper'}
            </text>
            <text x="933" y="151" textAnchor="middle" fontSize="8.5" fill="#0f766e">
              {ja ? '・ポンプアラウンド' : '& Pumparound'}
            </text>
            <text x="933" y="170" textAnchor="middle" fontSize="8.5" fill="#334155">
              {ja ? `灯油: ${yields.keroJetWt}%` : `Kero: ${yields.keroJetWt}%`}
            </text>
            <text x="933" y="184" textAnchor="middle" fontSize="8.5" fill="#334155">
              {ja ? `軽油: ${yields.dieselWt}%` : `Diesel: ${yields.dieselWt}%`}
            </text>
            <text x="933" y="204" textAnchor="middle" fontSize="8" fontWeight="600" fill="#0369a1">
              {ja ? '→ L3: 水素化精製' : '→ L3: Hydrotreat'}
            </text>
          </a>
        </svg>
      </div>

      {/* Section 4.4 / C2 Heat Source Distinction */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          {ja ? '熱源の区別（塔底リボイラーを使わない理由）:' : 'Heat Source Distinction (No Bottom Reboiler):'}
        </strong>{' '}
        {ja
          ? '常圧蒸留塔（CDU）の熱源は「加熱炉」と塔底からの「ストリッピングスチーム」であり、塔底リボイラーは一般に使われません（塔底温度を過度に上げると熱分解・コーキングを招くため）。リボイラーは安定塔、ナフサスプリッター、一部のサイドストリッパー等で用いられます。'
          : 'An atmospheric crude tower uses a fired heater plus bottom stripping steam rather than a tower-bottom reboiler (avoiding excessive bottom temperatures and coking). Reboilers are instead used on stabilizers, naphtha splitters, and select side-strippers.'}
      </div>
    </div>
  );
}
