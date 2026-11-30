import { i18nByLang } from '../../data';
import type { Lang } from '../../types/data';

export function ConceptDiagramSvg({ conceptId, lang }: { conceptId: string; lang: Lang }) {
  const cs = i18nByLang[lang].ui.concept_svg;

  if (conceptId === 'flashing') {
    return (
      <svg
        viewBox="0 0 640 210"
        role="img"
        aria-label={cs.flashing_aria}
        className="h-auto w-full rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
      >
        <defs>
          <marker id="l3-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369a1" />
          </marker>
        </defs>
        <rect x="24" y="84" width="130" height="44" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="1.8" />
        <text x="89" y="103" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78350f">
          {cs.hot_feed_title}
        </text>
        <text x="89" y="119" textAnchor="middle" fontSize="9.5" fill="#92400e">
          {cs.hot_feed_sub}
        </text>

        <line x1="154" y1="106" x2="236" y2="106" stroke="#b45309" strokeWidth="2.5" markerEnd="url(#l3-arrow)" />

        <rect x="240" y="24" width="140" height="162" rx="16" fill="#f0f9ff" stroke="#0369a1" strokeWidth="2" />
        <rect x="250" y="80" width="120" height="50" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
        <text x="310" y="102" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78350f">
          {cs.flash_zone_title}
        </text>
        <text x="310" y="117" textAnchor="middle" fontSize="9" fill="#b45309">
          {cs.flash_zone_sub}
        </text>

        <line x1="310" y1="78" x2="310" y2="34" stroke="#0284c7" strokeWidth="2" markerEnd="url(#l3-arrow)" />
        <line x1="310" y1="132" x2="310" y2="176" stroke="#475569" strokeWidth="2.5" markerEnd="url(#l3-arrow)" />

        <rect x="420" y="28" width="190" height="46" rx="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
        <text x="515" y="48" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0c4a6e">
          {cs.vapor_title}
        </text>
        <text x="515" y="63" textAnchor="middle" fontSize="9" fill="#0369a1">
          {cs.vapor_sub}
        </text>

        <rect x="420" y="136" width="190" height="46" rx="6" fill="#f1f5f9" stroke="#475569" strokeWidth="1.5" />
        <text x="515" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
          {cs.liquid_title}
        </text>
        <text x="515" y="171" textAnchor="middle" fontSize="9" fill="#475569">
          {cs.liquid_sub}
        </text>

        <line x1="380" y1="51" x2="416" y2="51" stroke="#0284c7" strokeWidth="1.8" markerEnd="url(#l3-arrow)" />
        <line x1="380" y1="159" x2="416" y2="159" stroke="#475569" strokeWidth="1.8" markerEnd="url(#l3-arrow)" />
      </svg>
    );
  }

  if (conceptId === 'distillation') {
    return (
      <svg
        viewBox="0 0 640 220"
        role="img"
        aria-label={cs.dist_aria}
        className="h-auto w-full rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
      >
        <defs>
          <marker id="dist-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369a1" />
          </marker>
        </defs>
        <rect x="190" y="20" width="130" height="180" rx="18" fill="#f0f9ff" stroke="#0369a1" strokeWidth="2" />
        {[58, 92, 126, 160].map((y) => (
          <line key={y} x1="202" y1={y} x2="308" y2={y} stroke="#0284c7" strokeWidth="1.6" strokeDasharray="5 3" />
        ))}
        <text x="255" y="45" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0c4a6e">
          {cs.top_cooler}
        </text>
        <text x="255" y="185" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309">
          {cs.bottom_hotter}
        </text>

        <rect x="24" y="34" width="136" height="44" rx="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
        <text x="92" y="53" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0c4a6e">
          {cs.reflux_title}
        </text>
        <text x="92" y="68" textAnchor="middle" fontSize="9" fill="#0369a1">
          {cs.reflux_sub}
        </text>
        <line x1="160" y1="56" x2="188" y2="56" stroke="#0284c7" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />

        <rect x="360" y="32" width="250" height="40" rx="6" fill="#ffffff" stroke="#0284c7" strokeWidth="1.4" />
        <text x="485" y="56" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
          {cs.overhead_cut}
        </text>
        <line x1="320" y1="52" x2="356" y2="52" stroke="#0369a1" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />

        <rect x="360" y="92" width="250" height="40" rx="6" fill="#ffffff" stroke="#0f766e" strokeWidth="1.4" />
        <text x="485" y="116" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
          {cs.sidedraw_cut}
        </text>
        <line x1="320" y1="112" x2="356" y2="112" stroke="#0f766e" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />

        <rect x="360" y="152" width="250" height="40" rx="6" fill="#ffffff" stroke="#475569" strokeWidth="1.4" />
        <text x="485" y="176" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
          {cs.bottoms_cut}
        </text>
        <line x1="320" y1="172" x2="356" y2="172" stroke="#475569" strokeWidth="1.8" markerEnd="url(#dist-arrow)" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 640 200"
      role="img"
      aria-label={cs.hdt_aria}
      className="h-auto w-full rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
    >
      <defs>
        <marker id="hdt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
        </marker>
      </defs>
      <rect x="24" y="42" width="150" height="44" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="1.5" />
      <text x="99" y="61" textAnchor="middle" fontSize="10" fontWeight="700" fill="#78350f">
        {cs.sr_cut_title}
      </text>
      <text x="99" y="76" textAnchor="middle" fontSize="9" fill="#92400e">
        {cs.sr_cut_sub}
      </text>

      <rect x="24" y="114" width="150" height="44" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
      <text x="99" y="133" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0c4a6e">
        {cs.h2_title}
      </text>
      <text x="99" y="148" textAnchor="middle" fontSize="9" fill="#0369a1">
        {cs.h2_sub}
      </text>

      <line x1="174" y1="64" x2="236" y2="92" stroke="#0f766e" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />
      <line x1="174" y1="136" x2="236" y2="108" stroke="#0369a1" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />

      <rect x="240" y="54" width="150" height="92" rx="10" fill="#f0fdfa" stroke="#0f766e" strokeWidth="2" />
      <text x="315" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#115e59">
        {cs.reactor_title}
      </text>
      <text x="315" y="110" textAnchor="middle" fontSize="9" fill="#0f766e">
        {cs.reactor_sub}
      </text>

      <line x1="390" y1="78" x2="438" y2="58" stroke="#0f766e" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />
      <line x1="390" y1="122" x2="438" y2="142" stroke="#64748b" strokeWidth="1.8" markerEnd="url(#hdt-arrow)" />

      <rect x="442" y="34" width="174" height="46" rx="6" fill="#ecfdf5" stroke="#059669" strokeWidth="1.5" />
      <text x="529" y="54" textAnchor="middle" fontSize="10" fontWeight="700" fill="#065f46">
        {cs.clean_oil_title}
      </text>
      <text x="529" y="69" textAnchor="middle" fontSize="9" fill="#047857">
        {cs.clean_oil_sub}
      </text>

      <rect x="442" y="120" width="174" height="46" rx="6" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" />
      <text x="529" y="140" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
        {cs.h2s_title}
      </text>
      <text x="529" y="155" textAnchor="middle" fontSize="9" fill="#475569">
        {cs.h2s_sub}
      </text>
    </svg>
  );
}
