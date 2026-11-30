import { m } from 'motion/react';
import { formatText, i18nByLang } from '../../data';
import type { Lang } from '../../types/data';
import type { FractionYieldResult } from '../../utils/model';
import type { CduTowerCutGeometry } from '../../utils/sankeyModel';

interface CduTowerLayerProps {
  lang: Lang;
  cutGeo: CduTowerCutGeometry;
  yields: FractionYieldResult;
  reduceMotion: boolean;
  onNavigate: (path: string) => void;
}

export function CduTowerLayer({
  lang,
  cutGeo,
  yields,
  reduceMotion,
  onNavigate,
}: CduTowerLayerProps) {
  const c = i18nByLang[lang].ui.cdu;
  const transitionCfg = reduceMotion
    ? { duration: 0 }
    : { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const };

  const sideDrawThickness = Math.max(2, Math.min(5.5, yields.keroJetWt / 4.2));
  const keroDrawPath = `M 846 ${cutGeo.keroDrawY} L 878 ${cutGeo.keroDrawY}`;
  const dieselDrawPath = `M 846 ${cutGeo.dieselDrawY} L 878 ${cutGeo.dieselDrawY}`;

  return (
    <g>
      {/* Main Distillation Column (widened to keep vapor/reflux lanes clear of tray labels) */}
      <rect x="714" y="52" width="132" height="292" rx="18" fill="#f8fafc" stroke="#0369a1" strokeWidth="2" />

      {/* Clickable Trays -> L3 Distillation */}
      <a
        href="/concept/distillation/"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('/concept/distillation/');
        }}
        aria-label={c.trays_aria}
        className="cursor-pointer"
      >
        <rect x="738" y="72" width="84" height="148" rx="6" fill="#f0f9ff" stroke="#0284c7" strokeWidth="1.4" />

        {/* Naphtha Overhead Cut Zone */}
        <rect x="740" y="74" width="80" height="36" rx="4" fill="#e0f2fe" />
        <text x="780" y="88" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0c4a6e">
          {formatText(c.naphtha_cut_tpl, { temp: cutGeo.naphthaEndC })}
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
          {formatText(c.kero_cut_tpl, { wt: yields.keroJetWt })}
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
            {formatText(c.diesel_cut_tpl, { wt: yields.dieselWt })}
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
        aria-label={c.l3_dist_aria}
        className="cursor-pointer"
      >
        <text x="780" y="66" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0369a1">
          {c.l3_dist_label}
        </text>
      </a>

      {/* Clickable Flash Zone -> L3 Flashing */}
      <a
        href="/concept/flashing/"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('/concept/flashing/');
        }}
        aria-label={c.flash_zone_aria}
        className="cursor-pointer"
      >
        <rect x="738" y="232" width="84" height="46" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
        <text x="780" y="252" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#78350f">
          {c.flash_zone}
        </text>
        <text x="780" y="266" textAnchor="middle" fontSize="8.2" fill="#b45309">
          {c.l3_flash_label}
        </text>
      </a>

      {/* Overhead -> Condenser -> Reflux Drum -> Reflux & Naphtha */}
      <path d="M 780 52 L 780 24 L 878 24" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
      <rect x="878" y="10" width="110" height="32" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
      <text x="933" y="29" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0f172a">
        {c.condenser}
      </text>

      <line x1="933" y1="42" x2="933" y2="62" stroke="#0369a1" strokeWidth="1.8" markerEnd="url(#cdu-arrow)" />
      <rect x="878" y="62" width="110" height="36" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
      <text x="933" y="78" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0f172a">
        {c.reflux_drum}
      </text>
      <text x="933" y="91" textAnchor="middle" fontSize="8" fill="#475569">
        {formatText(c.gas_naphtha_tpl, { wt: yields.naphthaWt })}
      </text>

      {/* Reflux return line */}
      <path d="M 878 80 L 846 80" fill="none" stroke="#4338ca" strokeWidth="1.8" markerEnd="url(#cdu-arrow)" />
      <text x="862" y="73" textAnchor="middle" fontSize="8" fontWeight="600" fill="#4338ca">
        {c.reflux}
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
        aria-label={c.sidedraw_aria}
        className="cursor-pointer"
      >
        <rect x="878" y="114" width="110" height="104" rx="6" fill="#f0fdfa" stroke="#0f766e" strokeWidth="1.5" />
        <text x="933" y="136" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#115e59">
          {c.side_stripper}
        </text>
        <text x="933" y="151" textAnchor="middle" fontSize="8.5" fill="#0f766e">
          {c.pumparound}
        </text>
        <text x="933" y="170" textAnchor="middle" fontSize="8.5" fill="#334155">
          {formatText(c.side_kero_tpl, { wt: yields.keroJetWt })}
        </text>
        <text x="933" y="184" textAnchor="middle" fontSize="8.5" fill="#334155">
          {formatText(c.side_diesel_tpl, { wt: yields.dieselWt })}
        </text>
        <text x="933" y="204" textAnchor="middle" fontSize="8" fontWeight="600" fill="#0369a1">
          {c.l3_hdt_label}
        </text>
      </a>
    </g>
  );
}
