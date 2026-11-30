import { formatText, i18nByLang } from '../../data';
import type { Lang } from '../../types/data';

interface CduFeedTrainLayerProps {
  lang: Lang;
  crudeName: string;
  residueWt: number;
}

export function CduFeedTrainLayer({ lang, crudeName, residueWt }: CduFeedTrainLayerProps) {
  const c = i18nByLang[lang].ui.cdu;

  return (
    <g>
      {/* Feed train lines */}
      <line x1="95" y1="255" x2="135" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
      <line x1="205" y1="255" x2="245" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
      <line x1="345" y1="255" x2="380" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
      <line x1="460" y1="255" x2="500" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
      <line x1="575" y1="255" x2="615" y2="255" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />

      {/* Crude Tank & Pump */}
      <rect x="20" y="230" width="75" height="50" rx="6" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
      <text x="57" y="252" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
        {c.crude_tank}
      </text>
      <text x="57" y="266" textAnchor="middle" fontSize="9" fill="#475569">
        {crudeName}
      </text>

      <rect x="135" y="235" width="70" height="40" rx="20" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
      <text x="170" y="259" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
        {c.pump}
      </text>

      {/* Preheat Heat Exchanger Train */}
      <rect x="245" y="225" width="100" height="60" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
      <text x="295" y="248" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
        {c.preheat_train}
      </text>
      <text x="295" y="265" textAnchor="middle" fontSize="8.5" fill="#475569">
        {c.heat_recovery}
      </text>

      {/* Desalter */}
      <rect x="380" y="230" width="80" height="50" rx="8" fill="#f0fdfa" stroke="#0f766e" strokeWidth="1.5" />
      <text x="420" y="252" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
        {c.desalter}
      </text>
      <text x="420" y="266" textAnchor="middle" fontSize="8.5" fill="#475569">
        {c.brine_out}
      </text>

      {/* Additional Preheat */}
      <rect x="500" y="230" width="75" height="50" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
      <text x="537" y="252" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
        {c.hot_preheat}
      </text>
      <text x="537" y="266" textAnchor="middle" fontSize="8.5" fill="#475569">
        {c.exchangers}
      </text>

      {/* Fired Furnace -> Flash Zone (Primary Heat Source) */}
      <rect x="606" y="218" width="80" height="72" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="2" />
      <text x="646" y="242" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
        {c.fired_heater}
      </text>
      <text x="646" y="257" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#92400e">
        {c.primary_heat}
      </text>
      <text x="646" y="272" textAnchor="middle" fontSize="8" fill="#b45309">
        {c.fired_duty}
      </text>
      <line x1="686" y1="255" x2="714" y2="255" stroke="#b45309" strokeWidth="2.8" markerEnd="url(#cdu-arrow-amber)" />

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
        {c.stripping_steam}
      </text>
      <text x="589" y="326" textAnchor="middle" fontSize="8.2" fontWeight="600" fill="#b91c1c">
        {c.no_bottom_reboiler}
      </text>

      {/* Bottoms -> Residue -> VDU */}
      <line x1="780" y1="344" x2="780" y2="384" stroke="#475569" strokeWidth="2.6" markerEnd="url(#cdu-arrow)" />
      <text x="780" y="403" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
        {formatText(c.atm_residue_tpl, { wt: residueWt })}
      </text>
    </g>
  );
}
