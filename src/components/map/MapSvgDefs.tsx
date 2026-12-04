interface MapSvgDefsProps {
  activeStreamColor: string;
}

export function MapSvgDefs({ activeStreamColor }: MapSvgDefsProps) {
  return (
    <defs>
      <pattern id="grid-dots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="1.5" r="1" fill="#cbd5e1" opacity="0.45" />
      </pattern>
      <marker
        id="arrow-muted"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerUnits="userSpaceOnUse"
        markerWidth="9"
        markerHeight="9"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
      </marker>
      <marker
        id="arrow-backbone"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerUnits="userSpaceOnUse"
        markerWidth="9"
        markerHeight="9"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
      </marker>
      <marker
        id="arrow-selected"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerUnits="userSpaceOnUse"
        markerWidth="9"
        markerHeight="9"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
      </marker>
      <marker
        id="arrow-utility"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerUnits="userSpaceOnUse"
        markerWidth="9"
        markerHeight="9"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0e7490" />
      </marker>
      <marker
        id="arrow-active"
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerUnits="userSpaceOnUse"
        markerWidth="9"
        markerHeight="9"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" fill={activeStreamColor} />
      </marker>
    </defs>
  );
}
