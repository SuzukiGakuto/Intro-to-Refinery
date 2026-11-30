/**
 * Line-count exception (~520 lines): kept unsplit because all refinery unit SVG glyphs share
 * a unified ROLE_PALETTE and single switch(resolvedSymbol) catalog, making one cohesive icon module easier to maintain.
 */
import type { RoleId } from '../types/data';

interface UnitSymbolProps {
  unitId: string;
  symbolId?: string;
  role: RoleId;
  /** Center X, Top Y inside an SVG canvas (symbol box is 48x32 centered at cx, y) */
  cx: number;
  y: number;
  /** Optional normalized 0..1 fill/cut indicator for dynamic tank/CDU visuals */
  dynamicRatio?: number;
}

const ROLE_PALETTE: Record<RoleId, { stroke: string; fill: string; accent: string }> = {
  separate: { stroke: '#0369a1', fill: '#e0f2fe', accent: '#0284c7' },
  treat: { stroke: '#0f766e', fill: '#ccfbf1', accent: '#0d9488' },
  convert: { stroke: '#b45309', fill: '#fef3c7', accent: '#d97706' },
  blend: { stroke: '#4338ca', fill: '#e0e7ff', accent: '#4f46e5' },
  logistics: { stroke: '#334155', fill: '#e2e8f0', accent: '#475569' },
  utility: { stroke: '#475569', fill: '#f1f5f9', accent: '#64748b' },
};

/**
 * Renders an authentic miniature process-engineering symbol for each refinery/value-chain unit.
 * Symbol footprint: 48w x 32h centered around (cx, y + 16).
 */
export function UnitSymbolGroup({ unitId, symbolId, role, cx, y, dynamicRatio }: UnitSymbolProps) {
  const c = ROLE_PALETTE[role];
  const left = cx - 24;
  const resolvedSymbol = symbolId || unitId;

  switch (resolvedSymbol) {
    // 1. Storage tanks (floating-roof tank cylinder with internal fluid level)
    case 'crude-tank':
    case 'product-tank':
    case 'mid-storage': {
      const levelH = Math.max(4, Math.min(18, Math.round((dynamicRatio ?? 0.62) * 18)));
      return (
        <g>
          {/* Floating roof dome */}
          <path
            d={`M ${left + 10} ${y + 9} Q ${cx} ${y + 3} ${left + 38} ${y + 9}`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          {/* Tank body */}
          <rect
            x={left + 10}
            y={y + 9}
            width={28}
            height={20}
            rx={1.5}
            fill="#ffffff"
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          {/* Fluid level inside */}
          <rect
            x={left + 11.5}
            y={y + 28 - levelH}
            width={25}
            height={levelH}
            fill={unitId === 'crude-tank' ? '#78350f' : '#0284c7'}
            opacity={0.28}
          />
          {/* Tank shell weld seams */}
          <line x1={left + 10} y1={y + 16} x2={left + 38} y2={y + 16} stroke={c.stroke} strokeWidth={0.8} opacity={0.45} />
          <line x1={left + 10} y1={y + 22} x2={left + 38} y2={y + 22} stroke={c.stroke} strokeWidth={0.8} opacity={0.45} />
          {/* Base pad */}
          <line x1={left + 7} y1={y + 29} x2={left + 41} y2={y + 29} stroke={c.stroke} strokeWidth={1.8} />
        </g>
      );
    }

    // 2. Desalter (horizontal electrostatic drum with electrode grids & brine boot)
    case 'desalter':
      return (
        <g>
          <rect
            x={left + 6}
            y={y + 8}
            width={36}
            height={16}
            rx={8}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          {/* Electrostatic grid plates */}
          <line x1={left + 16} y1={y + 12} x2={left + 32} y2={y + 12} stroke={c.stroke} strokeWidth={1.2} strokeDasharray="2 2" />
          <line x1={left + 16} y1={y + 18} x2={left + 32} y2={y + 18} stroke={c.stroke} strokeWidth={1.2} strokeDasharray="2 2" />
          {/* Brine drain boot */}
          <rect x={cx - 4} y={y + 24} width={8} height={5} fill="#ffffff" stroke={c.stroke} strokeWidth={1.3} />
          <line x1={left + 13} y1={y + 24} x2={left + 13} y2={y + 29} stroke={c.stroke} strokeWidth={1.4} />
          <line x1={left + 35} y1={y + 24} x2={left + 35} y2={y + 29} stroke={c.stroke} strokeWidth={1.4} />
        </g>
      );

    // 3. CDU (Tall multi-tray atmospheric distillation column + side draws + cut band)
    case 'cdu': {
      const cutPct = Math.max(0.2, Math.min(0.85, dynamicRatio ?? 0.5));
      const cutY = y + 6 + Math.round(cutPct * 16);
      return (
        <g>
          {/* Overhead vapor pipe */}
          <path d={`M ${cx} ${y + 3} L ${cx} ${y + 1} L ${left + 35} ${y + 1} L ${left + 35} ${y + 6}`} fill="none" stroke={c.stroke} strokeWidth={1.2} />
          {/* Tall column silhouette */}
          <rect
            x={cx - 7}
            y={y + 3}
            width={14}
            height={27}
            rx={6}
            fill="#ffffff"
            stroke={c.stroke}
            strokeWidth={1.6}
          />
          {/* Dynamic cut zone band */}
          <rect
            x={cx - 5.5}
            y={cutY - 2}
            width={11}
            height={5}
            fill={c.accent}
            opacity={0.32}
          />
          {/* Internal horizontal trays */}
          {[9, 13, 17, 21, 25].map((dy) => (
            <line key={dy} x1={cx - 5} y1={y + dy} x2={cx + 5} y2={y + dy} stroke={c.stroke} strokeWidth={1} strokeDasharray="2 1.5" />
          ))}
          {/* Side draw nozzles */}
          <line x1={cx + 7} y1={y + 12} x2={cx + 15} y2={y + 12} stroke={c.stroke} strokeWidth={1.3} />
          <line x1={cx + 7} y1={y + 19} x2={cx + 15} y2={y + 19} stroke={c.stroke} strokeWidth={1.3} />
          {/* Fired heater box on left */}
          <polygon
            points={`${left + 6},${y + 29} ${left + 6},${y + 19} ${left + 11},${y + 14} ${left + 16},${y + 19} ${left + 16},${y + 29}`}
            fill="#fef3c7"
            stroke="#b45309"
            strokeWidth={1.3}
          />
          <line x1={left + 16} y1={y + 24} x2={cx - 7} y2={y + 24} stroke="#b45309" strokeWidth={1.3} />
        </g>
      );
    }

    // 4. VDU (Wide-bellied vacuum distillation column with flared middle & top ejector)
    case 'vdu':
      return (
        <g>
          {/* Wide-belly vacuum column */}
          <path
            d={`M ${cx - 5} ${y + 4} Q ${cx} ${y + 1} ${cx + 5} ${y + 4} L ${cx + 5} ${y + 10} L ${cx + 10} ${y + 13} L ${cx + 10} ${y + 23} L ${cx + 6} ${y + 26} L ${cx + 6} ${y + 30} L ${cx - 6} ${y + 30} L ${cx - 6} ${y + 26} L ${cx - 10} ${y + 23} L ${cx - 10} ${y + 13} L ${cx - 5} ${y + 10} Z`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          {/* Structured packing X-grid */}
          <line x1={cx - 7} y1={y + 14} x2={cx + 7} y2={y + 22} stroke={c.stroke} strokeWidth={1} opacity={0.7} />
          <line x1={cx + 7} y1={y + 14} x2={cx - 7} y2={y + 22} stroke={c.stroke} strokeWidth={1} opacity={0.7} />
          {/* Vacuum ejector horn */}
          <path d={`M ${cx + 5} ${y + 5} L ${cx + 15} ${y + 5} L ${cx + 18} ${y + 3} L ${cx + 18} ${y + 7} Z`} fill="#ffffff" stroke={c.stroke} strokeWidth={1.1} />
        </g>
      );

    // 5. Gas plant (slim packed absorber column + condenser circle)
    case 'gas-plant':
      return (
        <g>
          <rect x={left + 12} y={y + 4} width={11} height={25} rx={5} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 14} y1={y + 11} x2={left + 21} y2={y + 17} stroke={c.stroke} strokeWidth={1} />
          <line x1={left + 21} y1={y + 11} x2={left + 14} y2={y + 17} stroke={c.stroke} strokeWidth={1} />
          <circle cx={left + 33} cy={y + 12} r={5.5} fill="#ffffff" stroke={c.stroke} strokeWidth={1.4} />
          <path d={`M ${left + 17.5} ${y + 4} L ${left + 17.5} ${y + 2} L ${left + 33} ${y + 2} L ${left + 33} ${y + 6.5}`} fill="none" stroke={c.stroke} strokeWidth={1.2} />
          <line x1={left + 9} y1={y + 29} x2={left + 26} y2={y + 29} stroke={c.stroke} strokeWidth={1.4} />
        </g>
      );

    // 6. Sulfur Recovery Unit (Claus thermal chamber + sulfur crystal/hexagon)
    case 'sru':
      return (
        <g>
          <rect x={left + 6} y={y + 11} width={20} height={13} rx={3} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <polygon
            points={`${left + 34},${y + 7} ${left + 40},${y + 11} ${left + 40},${y + 19} ${left + 34},${y + 23} ${left + 28},${y + 19} ${left + 28},${y + 11}`}
            fill="#fef08a"
            stroke="#a16207"
            strokeWidth={1.4}
          />
          <text x={left + 34} y={y + 18} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#713f12">S</text>
          <line x1={left + 26} y1={y + 17} x2={left + 28} y2={y + 17} stroke={c.stroke} strokeWidth={1.4} />
          <line x1={left + 11} y1={y + 15} x2={left + 21} y2={y + 15} stroke={c.stroke} strokeWidth={1.1} />
          <line x1={left + 11} y1={y + 19} x2={left + 21} y2={y + 19} stroke={c.stroke} strokeWidth={1.1} />
        </g>
      );

    // 7. Hydrotreaters (Fixed-bed catalytic reactor vessels with catalyst beds)
    case 'naphtha-hdt':
    case 'kero-hdt':
    case 'diesel-hdt':
      return (
        <g>
          {/* Main catalytic reactor drum */}
          <rect x={cx - 9} y={y + 4} width={18} height={25} rx={7} fill="#ffffff" stroke={c.stroke} strokeWidth={1.6} />
          {/* Two shaded catalyst beds */}
          <rect x={cx - 7.5} y={y + 9} width={15} height={6} rx={1} fill={c.fill} stroke={c.stroke} strokeWidth={1} />
          <rect x={cx - 7.5} y={y + 18} width={15} height={6} rx={1} fill={c.fill} stroke={c.stroke} strokeWidth={1} />
          {/* Catalyst dots */}
          <circle cx={cx - 3} cy={y + 12} r={1} fill={c.stroke} />
          <circle cx={cx + 3} cy={y + 12} r={1} fill={c.stroke} />
          <circle cx={cx - 3} cy={y + 21} r={1} fill={c.stroke} />
          <circle cx={cx + 3} cy={y + 21} r={1} fill={c.stroke} />
          {/* H2 feed arrow from left */}
          <line x1={left + 6} y1={y + 12} x2={cx - 9} y2={y + 12} stroke={c.stroke} strokeWidth={1.3} />
          <text x={left + 7} y={y + 9} fontSize="7" fontWeight="700" fill={c.stroke}>H₂</text>
        </g>
      );

    // 8. Catalytic Reformer (3 sequential catalyst reactors + furnace stack)
    case 'reformer':
      return (
        <g>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={left + 8 + i * 11}
                y={y + 7}
                width={8}
                height={20}
                rx={4}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={1.4}
              />
              <line x1={left + 9.5 + i * 11} y1={y + 15} x2={left + 14.5 + i * 11} y2={y + 15} stroke={c.stroke} strokeWidth={1} />
            </g>
          ))}
          <line x1={left + 16} y1={y + 12} x2={left + 19} y2={y + 12} stroke={c.stroke} strokeWidth={1.2} />
          <line x1={left + 27} y1={y + 12} x2={left + 30} y2={y + 12} stroke={c.stroke} strokeWidth={1.2} />
        </g>
      );

    // 9. FCC (Dual Reactor + Regenerator vessel with transfer riser)
    case 'fcc':
      return (
        <g>
          {/* Riser + Reactor on left */}
          <rect x={left + 9} y={y + 5} width={11} height={17} rx={4} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 14.5} y1={y + 22} x2={left + 14.5} y2={y + 29} stroke={c.stroke} strokeWidth={1.6} />
          {/* Larger Regenerator on right */}
          <rect x={left + 26} y={y + 8} width={14} height={19} rx={5} fill="#fed7aa" stroke={c.stroke} strokeWidth={1.5} />
          {/* Transfer pipe between reactor and regenerator */}
          <path d={`M ${left + 20} ${y + 18} L ${left + 26} ${y + 18}`} stroke={c.stroke} strokeWidth={1.6} />
          <path d={`M ${left + 26} ${y + 24} L ${left + 15} ${y + 24}`} stroke={c.stroke} strokeWidth={1.4} strokeDasharray="2 1.5" />
          {/* Stack top */}
          <line x1={left + 33} y1={y + 3} x2={left + 33} y2={y + 8} stroke={c.stroke} strokeWidth={1.5} />
        </g>
      );

    // 10. Hydrocracker (Twin thick-walled high-pressure reactors)
    case 'hydrocracker':
      return (
        <g>
          <rect x={left + 10} y={y + 5} width={11} height={24} rx={5.5} fill={c.fill} stroke={c.stroke} strokeWidth={2} />
          <rect x={left + 27} y={y + 5} width={11} height={24} rx={5.5} fill={c.fill} stroke={c.stroke} strokeWidth={2} />
          <line x1={left + 12} y1={y + 13} x2={left + 19} y2={y + 13} stroke={c.stroke} strokeWidth={1.2} />
          <line x1={left + 12} y1={y + 20} x2={left + 19} y2={y + 20} stroke={c.stroke} strokeWidth={1.2} />
          <line x1={left + 29} y1={y + 13} x2={left + 36} y2={y + 13} stroke={c.stroke} strokeWidth={1.2} />
          <line x1={left + 29} y1={y + 20} x2={left + 36} y2={y + 20} stroke={c.stroke} strokeWidth={1.2} />
          <path d={`M ${left + 21} ${y + 10} L ${left + 27} ${y + 10}`} stroke={c.stroke} strokeWidth={1.4} />
        </g>
      );

    // 11. Residue conversion / Coker (Twin tall derrick-topped coke drums)
    case 'residue-conv':
      return (
        <g>
          <rect x={left + 11} y={y + 9} width={10} height={20} rx={3} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <rect x={left + 27} y={y + 9} width={10} height={20} rx={3} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          {/* Derrick lattice frames */}
          <line x1={left + 16} y1={y + 3} x2={left + 16} y2={y + 9} stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 32} y1={y + 3} x2={left + 32} y2={y + 9} stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 12} y1={y + 5} x2={left + 36} y2={y + 5} stroke={c.stroke} strokeWidth={1.3} />
          <rect x={left + 13} y={y + 18} width={6} height={9} fill={c.stroke} opacity={0.25} />
          <rect x={left + 29} y={y + 18} width={6} height={9} fill={c.stroke} opacity={0.25} />
        </g>
      );

    // 12. Asphalt unit (heavy bitumen blowing drum)
    case 'asphalt-unit':
      return (
        <g>
          <rect x={left + 10} y={y + 7} width={28} height={20} rx={4} fill="#334155" stroke={c.stroke} strokeWidth={1.5} />
          <rect x={left + 12} y={y + 15} width={24} height={10} rx={2} fill="#0f172a" />
          <path d={`M ${left + 15} ${y + 20} Q ${cx} ${y + 17} ${left + 33} ${y + 20}`} fill="none" stroke="#f59e0b" strokeWidth={1.2} />
          <line x1={cx} y1={y + 3} x2={cx} y2={y + 7} stroke={c.stroke} strokeWidth={1.4} />
        </g>
      );

    // 13. Lube base unit (extraction tower + dewax drum)
    case 'lube-base':
      return (
        <g>
          <rect x={left + 10} y={y + 5} width={11} height={24} rx={5} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <circle cx={left + 32} cy={y + 17} r={8} fill="#ffffff" stroke={c.stroke} strokeWidth={1.5} />
          <circle cx={left + 32} cy={y + 17} r={3} fill={c.accent} opacity={0.4} />
          <line x1={left + 21} y1={y + 17} x2={left + 24} y2={y + 17} stroke={c.stroke} strokeWidth={1.4} />
        </g>
      );

    // 14. Dryer / Coalescer (horizontal dual-cartridge filter vessel)
    case 'dryer':
      return (
        <g>
          <rect x={left + 7} y={y + 8} width={34} height={16} rx={7} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <rect x={left + 13} y={y + 12} width={8} height={8} rx={1.5} fill="#ffffff" stroke={c.stroke} strokeWidth={1.2} />
          <rect x={left + 26} y={y + 12} width={8} height={8} rx={1.5} fill="#ffffff" stroke={c.stroke} strokeWidth={1.2} />
          <line x1={left + 17} y1={y + 14} x2={left + 17} y2={y + 18} stroke={c.stroke} strokeWidth={1} />
          <line x1={left + 30} y1={y + 14} x2={left + 30} y2={y + 18} stroke={c.stroke} strokeWidth={1} />
        </g>
      );

    // 15. Additive injection (dosing tank + inline pipe mixer)
    case 'additive':
      return (
        <g>
          {/* Main pipe line */}
          <line x1={left + 6} y1={y + 23} x2={left + 42} y2={y + 23} stroke={c.stroke} strokeWidth={2.4} />
          {/* Dosing vessel above */}
          <rect x={cx - 7} y={y + 4} width={14} height={12} rx={2} fill={c.fill} stroke={c.stroke} strokeWidth={1.4} />
          <line x1={cx} y1={y + 16} x2={cx} y2={y + 23} stroke={c.stroke} strokeWidth={1.5} />
          <circle cx={cx} cy={y + 23} r={3} fill="#ffffff" stroke={c.stroke} strokeWidth={1.4} />
        </g>
      );

    // 16. Blender (multi-header manifold + mixing impeller)
    case 'blender':
      return (
        <g>
          <line x1={left + 6} y1={y + 10} x2={left + 18} y2={y + 16} stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 6} y1={y + 16} x2={left + 18} y2={y + 16} stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 6} y1={y + 22} x2={left + 18} y2={y + 16} stroke={c.stroke} strokeWidth={1.5} />
          <circle cx={cx + 2} cy={y + 16} r={8.5} fill={c.fill} stroke={c.stroke} strokeWidth={1.6} />
          <line x1={cx - 3} y1={y + 12} x2={cx + 7} y2={y + 20} stroke={c.stroke} strokeWidth={1.4} />
          <line x1={cx + 7} y1={y + 12} x2={cx - 3} y2={y + 20} stroke={c.stroke} strokeWidth={1.4} />
          <line x1={cx + 10.5} y1={y + 16} x2={left + 42} y2={y + 16} stroke={c.stroke} strokeWidth={2} />
        </g>
      );

    // 17. H2 Plant (Steam Methane Reformer box with radiant tubes)
    case 'h2-plant':
      return (
        <g>
          <rect x={left + 8} y={y + 6} width={32} height={21} rx={3} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          {[14, 20, 26, 32].map((dx) => (
            <line key={dx} x1={left + dx} y1={y + 9} x2={left + dx} y2={y + 24} stroke={c.stroke} strokeWidth={1.3} />
          ))}
          <rect x={left + 17} y={y + 11} width={14} height={11} rx={2} fill="#ffffff" opacity={0.9} />
          <text x={cx} y={y + 19.5} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={c.stroke}>H₂</text>
        </g>
      );

    // 18. Utilities (Cooling tower hyperbolic silhouette + flare stack)
    case 'utilities':
      return (
        <g>
          {/* Hyperbolic cooling tower */}
          <path
            d={`M ${left + 10} ${y + 28} Q ${left + 14} ${y + 17} ${left + 12} ${y + 8} L ${left + 24} ${y + 8} Q ${left + 22} ${y + 17} ${left + 26} ${y + 28} Z`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          {/* Flare stack + flame */}
          <line x1={left + 35} y1={y + 28} x2={left + 35} y2={y + 11} stroke={c.stroke} strokeWidth={1.8} />
          <path
            d={`M ${left + 35} ${y + 4} Q ${left + 39} ${y + 7} ${left + 35} ${y + 11} Q ${left + 31} ${y + 7} ${left + 35} ${y + 4}`}
            fill="#f59e0b"
            stroke="#b45309"
            strokeWidth={1}
          />
        </g>
      );

    // 19. QC Release (Analytical lab Erlenmeyer flask + checkmark)
    case 'qc-release':
      return (
        <g>
          <path
            d={`M ${cx - 3} ${y + 5} L ${cx + 3} ${y + 5} L ${cx + 3} ${y + 11} L ${cx + 11} ${y + 25} Q ${cx + 12} ${y + 28} ${cx + 8} ${y + 28} L ${cx - 8} ${y + 28} Q ${cx - 12} ${y + 28} ${cx - 11} ${y + 25} L ${cx - 3} ${y + 11} Z`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          <polyline
            points={`${cx - 4},${y + 20} ${cx - 1},${y + 23} ${cx + 5},${y + 16}`}
            fill="none"
            stroke="#059669"
            strokeWidth={1.8}
          />
        </g>
      );

    // 20. Loading / Shipping (Marine jetty / loading gantry + tanker hull)
    case 'loading':
      return (
        <g>
          {/* Loading gantry pipe */}
          <path d={`M ${left + 8} ${y + 16} L ${left + 16} ${y + 7} L ${left + 27} ${y + 15}`} fill="none" stroke={c.stroke} strokeWidth={1.6} />
          {/* Tanker hull */}
          <path
            d={`M ${left + 14} ${y + 21} L ${left + 40} ${y + 21} L ${left + 36} ${y + 28} L ${left + 17} ${y + 28} Z`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          <rect x={left + 31} y={y + 16} width={6} height={5} fill="#ffffff" stroke={c.stroke} strokeWidth={1.2} />
        </g>
      );

    // L0 Value-Chain Extras
    case 'up-explore':
    case 'up-produce':
      return (
        <g>
          <polygon
            points={`${cx - 8},${y + 28} ${cx},${y + 4} ${cx + 8},${y + 28}`}
            fill="none"
            stroke={c.stroke}
            strokeWidth={1.6}
          />
          <line x1={cx - 5} y1={y + 18} x2={cx + 5} y2={y + 18} stroke={c.stroke} strokeWidth={1.2} />
          <line x1={cx - 7} y1={y + 24} x2={cx + 7} y2={y + 24} stroke={c.stroke} strokeWidth={1.2} />
          <line x1={left + 8} y1={y + 28} x2={left + 40} y2={y + 28} stroke={c.stroke} strokeWidth={1.6} />
        </g>
      );

    case 'mid-pipeline':
      return (
        <g>
          <rect x={left + 6} y={y + 12} width={36} height={8} rx={2} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 16} y1={y + 10} x2={left + 16} y2={y + 22} stroke={c.stroke} strokeWidth={1.6} />
          <line x1={left + 32} y1={y + 10} x2={left + 32} y2={y + 22} stroke={c.stroke} strokeWidth={1.6} />
        </g>
      );

    case 'mid-tanker':
      return (
        <g>
          <path
            d={`M ${left + 7} ${y + 16} L ${left + 41} ${y + 16} L ${left + 36} ${y + 26} L ${left + 11} ${y + 26} Z`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          <rect x={left + 29} y={y + 9} width={7} height={7} fill="#ffffff" stroke={c.stroke} strokeWidth={1.3} />
          <line x1={left + 13} y1={y + 12} x2={left + 25} y2={y + 12} stroke={c.stroke} strokeWidth={1.5} />
        </g>
      );

    case 'down-refinery':
      return (
        <g>
          <rect x={left + 11} y={y + 5} width={9} height={23} rx={4} fill={c.fill} stroke={c.stroke} strokeWidth={1.6} />
          <rect x={left + 24} y={y + 11} width={13} height={17} rx={2} fill="#ffffff" stroke={c.stroke} strokeWidth={1.5} />
          <line x1={left + 13} y1={y + 12} x2={left + 18} y2={y + 12} stroke={c.stroke} strokeWidth={1} />
          <line x1={left + 13} y1={y + 17} x2={left + 18} y2={y + 17} stroke={c.stroke} strokeWidth={1} />
          <line x1={left + 7} y1={y + 28} x2={left + 41} y2={y + 28} stroke={c.stroke} strokeWidth={1.8} />
        </g>
      );

    case 'down-petchem':
      return (
        <g>
          <polygon
            points={`${cx},${y + 6} ${cx + 9},${y + 11} ${cx + 9},${y + 21} ${cx},${y + 26} ${cx - 9},${y + 21} ${cx - 9},${y + 11}`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={1.5}
          />
          <circle cx={cx} cy={y + 16} r={4} fill="none" stroke={c.stroke} strokeWidth={1.2} />
        </g>
      );

    case 'down-distribution':
    case 'down-demand':
    default:
      return (
        <g>
          <rect x={left + 8} y={y + 9} width={22} height={15} rx={3} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
          <rect x={left + 30} y={y + 14} width={9} height={10} rx={2} fill="#ffffff" stroke={c.stroke} strokeWidth={1.5} />
          <circle cx={left + 15} cy={y + 26} r={3} fill={c.stroke} />
          <circle cx={left + 33} cy={y + 26} r={3} fill={c.stroke} />
        </g>
      );
  }
}

/**
 * Standalone inline icon badge for step strips, headers, and cards.
 */
export function UnitIcon({
  unitId,
  symbolId,
  role,
  className = 'h-8 w-11 shrink-0',
}: {
  unitId: string;
  symbolId?: string;
  role: RoleId;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 32" aria-hidden="true" className={className}>
      <UnitSymbolGroup unitId={unitId} symbolId={symbolId} role={role} cx={24} y={0} />
    </svg>
  );
}
