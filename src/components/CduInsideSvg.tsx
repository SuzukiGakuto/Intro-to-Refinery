import type { Lang } from '../types/data';

interface CduInsideSvgProps {
  lang: Lang;
  onNavigate: (path: string) => void;
}

export function CduInsideSvg({ lang, onNavigate }: CduInsideSvgProps) {
  const ja = lang === 'ja';

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {ja
              ? 'CDU（常圧蒸留装置）L2 内部ストリーム図 — 機器クリックで原理カード（L3）へ'
              : 'CDU (L2) Internal Stream Schematic — Click equipment to view L3 Principles'}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {ja ? '仕様 4.4 / 6.4 準拠' : 'Streams per Spec 4.4 / 6.4'}
          </span>
        </div>

        <svg
          viewBox="0 0 980 420"
          role="img"
          aria-label={ja ? 'CDU内部ストリーム図' : 'CDU internal process diagram'}
          className="h-auto w-full min-w-[740px]"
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
            {ja ? '原料供給' : 'Feed'}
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

          {/* Fired Furnace -> Flash Zone */}
          <rect x="615" y="222" width="82" height="66" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="1.8" />
          <text x="656" y="246" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
            {ja ? '加熱炉' : 'Fired Heater'}
          </text>
          <text x="656" y="262" textAnchor="middle" fontSize="8.5" fill="#92400e">
            {ja ? '主な熱源' : 'Primary heat'}
          </text>
          <line x1="697" y1="255" x2="740" y2="255" stroke="#b45309" strokeWidth="2.5" markerEnd="url(#cdu-arrow)" />

          {/* Main Distillation Column */}
          <rect x="740" y="55" width="90" height="285" rx="18" fill="#f0f9ff" stroke="#0369a1" strokeWidth="2" />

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
            <rect x="746" y="75" width="78" height="145" rx="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
            {[95, 118, 141, 164, 187, 210].map((y) => (
              <line key={y} x1="752" y1={y} x2="818" y2={y} stroke="#0369a1" strokeWidth="1.2" strokeDasharray="4 3" />
            ))}
            <text x="785" y="138" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0c4a6e">
              {ja ? '塔内トレイ' : 'Trays'}
            </text>
            <text x="785" y="153" textAnchor="middle" fontSize="8.5" fill="#0369a1">
              {ja ? '→ L3: 蒸留' : '→ L3: Distill'}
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
            <rect x="746" y="232" width="78" height="46" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
            <text x="785" y="252" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#78350f">
              {ja ? 'フラッシュゾーン' : 'Flash Zone'}
            </text>
            <text x="785" y="266" textAnchor="middle" fontSize="8.5" fill="#b45309">
              {ja ? '→ L3: フラッシュ' : '→ L3: Flashing'}
            </text>
          </a>

          {/* Stripping Steam at Bottom (NO bottom reboiler) */}
          <line x1="680" y1="315" x2="740" y2="315" stroke="#475569" strokeWidth="1.8" strokeDasharray="4 2" markerEnd="url(#cdu-arrow)" />
          <text x="676" y="310" textAnchor="end" fontSize="9" fontWeight="600" fill="#334155">
            {ja ? 'ストリッピングスチーム' : 'Stripping Steam'}
          </text>
          <text x="676" y="323" textAnchor="end" fontSize="8" fill="#64748b">
            {ja ? '（塔底リボイラーなし）' : '(No bottom reboiler)'}
          </text>

          {/* Bottoms -> Residue -> VDU */}
          <line x1="785" y1="340" x2="785" y2="380" stroke="#475569" strokeWidth="2.5" markerEnd="url(#cdu-arrow)" />
          <text x="785" y="398" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
            {ja ? '常圧残油 → VDUへ' : 'Atm. Residue → To VDU'}
          </text>

          {/* Overhead -> Condenser -> Reflux Drum -> Reflux & Naphtha */}
          <path d="M 785 55 L 785 24 L 860 24" fill="none" stroke="#0369a1" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
          <rect x="860" y="10" width="98" height="32" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
          <text x="909" y="29" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0f172a">
            {ja ? 'コンデンサー' : 'Condenser'}
          </text>

          <line x1="909" y1="42" x2="909" y2="62" stroke="#0369a1" strokeWidth="1.8" markerEnd="url(#cdu-arrow)" />
          <rect x="860" y="62" width="98" height="34" rx="6" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.5" />
          <text x="909" y="78" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0f172a">
            {ja ? '還流ドラム' : 'Reflux Drum'}
          </text>
          <text x="909" y="90" textAnchor="middle" fontSize="8" fill="#475569">
            {ja ? 'ガス・ナフサ' : 'Gas / Naphtha'}
          </text>

          {/* Reflux return line */}
          <path d="M 860 80 L 830 80" fill="none" stroke="#0284c7" strokeWidth="1.8" markerEnd="url(#cdu-arrow)" />
          <text x="845" y="73" textAnchor="middle" fontSize="8" fill="#0369a1">
            {ja ? '還流' : 'Reflux'}
          </text>

          {/* Side draws -> Side-stripper & Pumparound -> Hydrotreating L3 */}
          <line x1="830" y1="140" x2="862" y2="140" stroke="#0f766e" strokeWidth="2" markerEnd="url(#cdu-arrow)" />
          <line x1="830" y1="190" x2="862" y2="190" stroke="#0f766e" strokeWidth="2" markerEnd="url(#cdu-arrow)" />

          <a
            href="/concept/hydrotreating/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/concept/hydrotreating/');
            }}
            aria-label={ja ? 'サイドストリッパー・側流：原理「水素化精製」へ' : 'Side-Stripper & Side Draws: Open Hydrotreating Principle'}
            className="cursor-pointer"
          >
            <rect x="862" y="118" width="102" height="92" rx="6" fill="#f0fdfa" stroke="#0f766e" strokeWidth="1.5" />
            <text x="913" y="138" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#115e59">
              {ja ? 'サイドストリッパー' : 'Side-Stripper'}
            </text>
            <text x="913" y="153" textAnchor="middle" fontSize="8.5" fill="#0f766e">
              {ja ? '・ポンプアラウンド' : '& Pumparound'}
            </text>
            <text x="913" y="172" textAnchor="middle" fontSize="8.5" fill="#334155">
              {ja ? '側流：灯油・軽油' : 'Draws: Kero / Diesel'}
            </text>
            <text x="913" y="192" textAnchor="middle" fontSize="8" fontWeight="600" fill="#0369a1">
              {ja ? '→ L3: 水素化精製' : '→ L3: Hydrotreat'}
            </text>
          </a>
        </svg>
      </div>

      {/* Section 4.4 Accuracy Note */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          {ja ? '熱源の区別（仕様 4.4）:' : 'Heat Source Distinction (Spec 4.4):'}
        </strong>{' '}
        {ja
          ? '常圧蒸留塔の主熱源は「加熱炉」と塔底からの「ストリッピングスチーム」であり、塔底リボイラーは使わないことが一般的です。リボイラーは安定塔、ナフサスプリッター、一部のサイドストリッパー等で使われます。'
          : 'An atmospheric crude tower typically relies on a fired heater and bottom stripping steam rather than a tower-bottom reboiler. Reboilers are used on stabilizers, naphtha splitters, and select side-strippers.'}
      </div>
    </div>
  );
}
